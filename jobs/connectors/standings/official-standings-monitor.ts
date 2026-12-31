import { prisma } from "@/lib/prisma";
import { createStableChecksum } from "@/jobs/connectors/fim-calendar/persistence/checksum";

export const standingsUrl = "https://fim-hardenduro.com/standings";

function plain(html: string) {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;|&#39;/g, "'")
    .trim()
    .replace(/\s+/g, " ");
}

export function parseStandingEvidence(html: string) {
  if (!/FIM Hard Enduro World Championship/i.test(html))
    throw new Error("Unexpected standings source.");
  const seasonMatch = /(?:Final|Current)\s+(20\d{2})\s+standings/i.exec(plain(html));
  if (!seasonMatch) throw new Error("Standings season not verified.");
  const season = Number(seasonMatch[1]);
  const table = html.match(/<table\b[^>]*>[\s\S]*?<\/table>/i)?.[0];
  const head = table?.match(/<thead\b[^>]*>[\s\S]*?<\/thead>/i)?.[0];
  const body = table?.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i)?.[1];
  if (!head || !body) throw new Error("Standings table missing.");
  const headings = [...head.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((r) =>
    [...r[1].matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)].map((c) => plain(c[1])),
  );
  if (
    JSON.stringify(headings[0]?.slice(0, 5)) !==
    JSON.stringify(["Pos", "#", "Rider", "Nation", "Total"])
  )
    throw new Error("Standings columns changed.");
  const rounds = headings[0].slice(5);
  if (!rounds.length || rounds.length > 40 || new Set(rounds).size !== rounds.length)
    throw new Error("Invalid standings rounds.");
  const seen = new Set<string>();
  const rows = [...body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((r) => {
    const cells = [...r[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((c) =>
      plain(c[1]),
    );
    const [position, bib, rider, country, total] = cells;
    if (
      cells.length !== 5 + rounds.length * 4 ||
      !/^\d+$/.test(position) ||
      !/^\d+$/.test(bib) ||
      !rider ||
      !/^[A-Z]{3}$/.test(country) ||
      !/^\d+$/.test(total) ||
      seen.has(bib)
    )
      throw new Error("Invalid standings row.");
    seen.add(bib);
    return {
      position: Number(position),
      bib,
      rider,
      country,
      total: Number(total),
      roundCells: cells.slice(5),
    };
  });
  if (!rows.length) throw new Error("No official standings evidence.");
  return { season, rounds, rows };
}

export async function monitorOfficialStandings(startedAt: Date) {
  const response = await fetch(standingsUrl, {
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok || new URL(response.url).origin !== new URL(standingsUrl).origin)
    throw new Error("Official standings fetch failed.");
  const raw = await response.text();
  if (Buffer.byteLength(raw) > 3_000_000)
    throw new Error("Oversized standings response.");
  const evidence = parseStandingEvidence(raw);
  const checksum = createStableChecksum(evidence);
  return prisma.$transaction(async (tx) => {
    const existingSource = await tx.dataSource.findFirst({
      where: { baseUrl: standingsUrl, reliability: "OFFICIAL" },
    });
    const source =
      existingSource ??
      (await tx.dataSource.create({
        data: {
          name: "Official championship standings monitor",
          type: "OFFICIAL_WEBSITE",
          baseUrl: standingsUrl,
        },
      }));
    const existing = await tx.sourceSnapshot.findFirst({
      where: { dataSourceId: source.id, contentHash: checksum },
    });
    if (existing)
      return { source: "standings", status: "already-staged", snapshotId: existing.id };
    const snap = await tx.sourceSnapshot.create({
      data: {
        dataSourceId: source.id,
        url: standingsUrl,
        contentHash: checksum,
        rawContent: raw,
        statusCode: response.status,
      },
    });
    const run = await tx.importRun.create({
      data: {
        sourceSnapshotId: snap.id,
        jobName: "scheduled:standings",
        status: "NEEDS_REVIEW",
        startedAt,
        finishedAt: new Date(),
        recordsFound: evidence.rows.length,
        metadata: {
          reviewOnly: true,
          evidence,
          reason:
            "Official source evidence only; verify complete round coverage and scoring regulations before publishing.",
        },
      },
    });
    return {
      source: "standings",
      status: "review-only",
      snapshotId: snap.id,
      importRunId: run.id,
      rows: evidence.rows.length,
      visibleRounds: evidence.rounds.length,
    };
  });
}
