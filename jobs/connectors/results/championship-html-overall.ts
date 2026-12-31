import type { ResultStatus } from "@prisma/client";
import type {
  NormalizedOverallResultProposal,
  OverallResultsSourceConfig,
} from "./overall-types";

type ChampionshipHtmlTarget = {
  list: string;
  eventSlug: string;
  eventName: string;
  seasonYear: number;
  sourceLabel: string;
  heading: string;
  className: "Gold" | null;
  columns: string[];
};

export const championshipHtmlTargets: ChampionshipHtmlTarget[] = [
  {
    list: "abestone-main",
    eventSlug: "abestone-hard-enduro-2026",
    eventName: "Abestone Hard Enduro",
    seasonYear: 2026,
    sourceLabel: "Abestone 2026",
    heading: "Main Race — Official",
    className: "Gold",
    columns: ["Pos.", "Bib", "Name", "Bike", "Team", "Time", "Gap"],
  },
  {
    list: "roof-of-africa-overall",
    eventSlug: "roof-of-africa-2026",
    eventName: "Roof of Africa",
    seasonYear: 2026,
    sourceLabel: "Roof of Africa 2026",
    heading: "Day 3 Overall — Official",
    className: "Gold",
    columns: ["Pos.", "Bib", "Name", "Total CP", "Total Time", "Gap P1"],
  },
  {
    list: "sea-to-sky-mountain",
    eventSlug: "sea-to-sky-2026",
    eventName: "Sea to Sky",
    seasonYear: 2026,
    sourceLabel: "Sea to Sky 2026",
    heading: "Mountain Race — Official",
    className: null,
    columns: ["Pos.", "Bib", "Name", "Last CP", "Race Time", "Gap P1"],
  },
];

function plain(html: string) {
  const entities: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
  };
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (_, entity: string) => {
      if (entity.startsWith("#")) {
        const number = entity.startsWith("#x")
          ? parseInt(entity.slice(2), 16)
          : parseInt(entity.slice(1), 10);
        return Number.isInteger(number) && number > 0 && number <= 0x10ffff
          ? String.fromCodePoint(number)
          : "";
      }
      return entities[entity] ?? "&" + entity + ";";
    })
    .trim()
    .replace(/\s+/g, " ");
}

export function parseChampionshipHtml(html: string, target: ChampionshipHtmlTarget) {
  const headers = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map((match) =>
    plain(match[1]),
  );
  if (
    !headers.includes(target.heading) ||
    !plain(html.slice(0, html.indexOf("<table"))).includes(target.sourceLabel)
  )
    throw new Error("Unexpected championship event or race type.");
  const tables = [...html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/gi)];
  if (!tables.length) throw new Error("No official result table.");
  // On these verified pages Gold is the first class. Fail closed if the
  // source reorders classes instead of accidentally mixing class positions.
  const match = tables[0];
  if (
    target.className &&
    !/>\s*Gold\s*<\/div>\s*<div\b[^>]*>\s*$/i.test(
      html.slice(Math.max(0, match.index! - 600), match.index),
    )
  )
    throw new Error("Gold classification missing or moved.");
  if (!target.className && tables.length !== 1)
    throw new Error("Unexpected class-separated classification.");
  const table = match[0];
  const headings = [...table.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)].map((item) =>
    plain(item[1]),
  );
  if (JSON.stringify(headings) !== JSON.stringify(target.columns))
    throw new Error("Official columns changed.");
  const body = table.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i)?.[1];
  if (!body) throw new Error("Official table has no body.");
  const sourceId = "official-championship-html-" + target.list;
  const url = "https://fim-hardenduro.com/results?list=" + target.list;
  const seen = new Set<string>();
  const rows = [...body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((item) => {
    const cells = [...item[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((cell) =>
      plain(cell[1]),
    );
    if (cells.length !== headings.length)
      throw new Error("Unexpected official row width.");
    const row = Object.fromEntries(headings.map((name, index) => [name, cells[index]]));
    const bib = row.Bib;
    if (!/^\d+$/.test(bib) || !row.Name || seen.has(bib))
      throw new Error("Missing or duplicate official row identity.");
    seen.add(bib);
    const position = /^\d+\.?$/.test(row["Pos."]) ? parseInt(row["Pos."], 10) : null;
    const rawTime = row.Time ?? row["Total Time"] ?? row["Race Time"] ?? "";
    const explicitStatus = rawTime.toUpperCase();
    const gap = row.Gap ?? row["Gap P1"] ?? "";
    const status: ResultStatus =
      explicitStatus === "DNS" || explicitStatus === "DNF" || explicitStatus === "DSQ"
        ? explicitStatus
        : row["Last CP"]?.toLowerCase() === "finish"
          ? "FINISHED"
          : "UNKNOWN";
    // No inferred finish status based on a classified position, lap gap or time.
    let riderName = row.Name;
    if (target.list === "sea-to-sky-mountain" && riderName.includes(",")) {
      const [last, first] = riderName.split(",", 2).map((part) => part.trim());
      if (first && last) riderName = first + " " + last;
    }
    return {
      sourceRowId: sourceId + ":" + bib,
      sourceId,
      eventSlug: target.eventSlug,
      eventName: target.eventName,
      seasonYear: target.seasonYear,
      riderSlug: null,
      riderName,
      countryCode: null,
      position,
      status,
      manufacturer: row.Bike || null,
      motorcycle: null,
      team: row.Team || null,
      totalTimeText: /^\d{1,3}:\d{2}(?::\d{2})?(?:[.,]\d+)?$/.test(rawTime)
        ? rawTime.replace(",", ".")
        : null,
      gapToLeaderText: gap && gap !== "-" ? gap : null,
      gapToPreviousText: null,
      className: target.className,
      officialSourceUrl: url,
      officialRawRow: {
        ...row,
        classification: target.heading,
        scope: target.className ?? "source overall",
        coverage: target.className ? "Gold only" : "source table",
      },
    } satisfies NormalizedOverallResultProposal;
  });
  if (!rows.length || rows[0].position !== 1)
    throw new Error("Official classification has no leader.");
  return { rows, table, url, sourceId };
}

export async function fetchChampionshipHtmlResults(target: ChampionshipHtmlTarget) {
  const url = "https://fim-hardenduro.com/results?list=" + target.list;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(12000),
    cache: "no-store",
    redirect: "error",
    headers: { "user-agent": "HardEnduroWorld/official-championship-results" },
  });
  if (!response.ok || !response.headers.get("content-type")?.includes("text/html"))
    throw new Error("Official championship results unavailable.");
  const html = await response.text();
  const parsed = parseChampionshipHtml(html, target);
  return {
    config: {
      sourceId: parsed.sourceId,
      sourceName: "Official championship classification – " + target.eventName,
      sourceUrl: url,
      eventSlug: target.eventSlug,
      seasonYear: target.seasonYear,
      inputType: "official-fetch",
    } satisfies OverallResultsSourceConfig,
    rows: parsed.rows,
    rawContent: parsed.table,
    contentType: "text/html",
    statusCode: response.status,
    finalUrl: response.url,
    fetchedAt: new Date(),
  };
}
