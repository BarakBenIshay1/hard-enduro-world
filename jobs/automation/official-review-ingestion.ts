import { monitorOfficialStandings } from "@/jobs/connectors/standings/official-standings-monitor";
import { prisma } from "@/lib/prisma";
import { getFimCalendarCurrentEvents } from "@/db/fim-calendar";
import {
  fetchFimCalendarOfficialSource,
  getFimCalendarConfig,
  normalizeFimCalendarItems,
  parseFimCalendarItems,
  runFimCalendarDryRun,
} from "@/jobs/connectors/fim-calendar";
import {
  createPrismaFimCalendarPersistenceRepository,
  persistFimCalendarReviewRun,
} from "@/jobs/connectors/fim-calendar/persistence";
import {
  championshipCalendarSourceId,
  championshipCalendarUrl,
  parseChampionshipCalendar,
} from "@/jobs/connectors/fim-calendar/championship-calendar";
import { getHistoricalResultInputs } from "@/jobs/connectors/results/fim-historical-overall";
import {
  fetchOfficialTimingOverallResults,
  officialTimingTargets,
} from "@/jobs/connectors/results/official-raceresult-overall";
import {
  championshipHtmlTargets,
  fetchChampionshipHtmlResults,
} from "@/jobs/connectors/results/championship-html-overall";
import { matchOverallResultProposals } from "@/jobs/connectors/results/overall-matching";
import { persistOverallResultsReviewRun } from "@/jobs/connectors/results/overall-persistence";

export const officialReviewTargets = [
  "fim-calendar",
  "standings",
  ...officialTimingTargets.map(
    (target) => "timing-" + (target.scheduleKey ?? target.eventSlug),
  ),
  ...championshipHtmlTargets.map((target) => "championship-" + target.eventSlug),
  // Hixpania 2023/2024 immutable evidence is already staged; reserve Hobby cron
  // slots for the current official timing sources. Manual archival import remains available.
  ...getHistoricalResultInputs()
    .filter(
      ({ config }) =>
        !["hixpania-hard-enduro-2024", "hixpania-hard-enduro-2023"].includes(
          config.eventSlug,
        ),
    )
    .map(({ config }) => "history-" + config.eventSlug),
];

export async function runOfficialReviewTarget(source: string) {
  if (!officialReviewTargets.includes(source))
    throw new Error("Unknown ingestion source.");
  const startedAt = new Date();
  try {
    if (source === "standings") return await monitorOfficialStandings(startedAt);
    if (source === "fim-calendar") return await calendar(startedAt);
    const historical = getHistoricalResultInputs().find(
      ({ config }) => source === "history-" + config.eventSlug,
    );
    if (historical) {
      // Archival excerpts are immutable evidence. Do not produce duplicate daily
      // snapshots; changes or rematching require an explicitly reviewed import.
      const existing = await prisma.connectorSnapshot.findFirst({
        where: {
          sourceKey: historical.config.sourceId,
          season: historical.config.seasonYear,
        },
        select: { id: true },
      });
      if (existing) return { source, status: "already-staged", snapshotId: existing.id };
    }
    const target = officialTimingTargets.find(
      (item) => source === "timing-" + (item.scheduleKey ?? item.eventSlug),
    );
    const championship = championshipHtmlTargets.find(
      (item) => source === "championship-" + item.eventSlug,
    );
    const input =
      historical ??
      (target
        ? await fetchOfficialTimingOverallResults(target)
        : championship
          ? await fetchChampionshipHtmlResults(championship)
          : null);
    if (!input?.rows.length) throw new Error("No usable official results.");
    const rows = await matchOverallResultProposals(input.rows);
    const report = await persistOverallResultsReviewRun({ ...input, rows });
    return {
      source,
      status: "review-only",
      summary: report.summary,
      review: report.review,
    };
  } catch (error) {
    // Do not expose raw upstream response, credentials or database errors in API.
    const message =
      error instanceof Error ? error.message.slice(0, 300) : "Unknown failure";
    await prisma.importRun
      .create({
        data: {
          jobName: "scheduled:" + source,
          status: "FAILED",
          startedAt,
          finishedAt: new Date(),
          errorMessage:
            "Official review ingestion failed. Check the source and connector logs.",
          metadata: { source, reviewOnly: true },
        },
      })
      .catch(() => undefined);
    console.error("Official review ingestion failed", source, message);
    throw new Error("Official review ingestion failed.");
  }
}

async function calendar(startedAt: Date) {
  const currentYear = new Date().getUTCFullYear();
  const fetched = await fetchFimCalendarOfficialSource({
    url: championshipCalendarUrl,
    seasonYear: currentYear,
    timeoutMs: 8000,
    retries: 1,
  });
  if (
    !fetched.ok ||
    new URL(fetched.url).origin !== new URL(championshipCalendarUrl).origin
  ) {
    throw new Error("Official calendar fetch failed.");
  }
  const { seasonYear, items } = parseChampionshipCalendar(fetched.rawContent);
  if (seasonYear < currentYear || seasonYear > currentYear + 1) {
    throw new Error("Official calendar season outside the current or next year.");
  }
  const { config } = getFimCalendarConfig({
    seasonYear,
    sourceId: championshipCalendarSourceId,
  });
  if (!config) throw new Error("Official calendar source is not configured.");
  const report = await runFimCalendarDryRun({
    rawItems: items,
    seasonYear,
    sourceId: championshipCalendarSourceId,
    currentEvents: await getFimCalendarCurrentEvents(seasonYear),
    // Never infer a cancellation or missing event from a partial official page.
    coverageMode: "partial-season",
    inputSourceType: "official-fetch",
    inputDiagnostics: {
      parserSelected: "championship-calendar-html",
      rawRecordsDetected: items.length,
      requestedOfficialUrl: fetched.requestedUrl,
      finalResponseUrl: fetched.url,
      httpStatus: fetched.status,
      contentType: fetched.contentType,
      responseSizeBytes: fetched.responseSizeBytes,
      fallbackUsed: false,
      fetchStatus: "official-fetch-success",
    },
  });
  if (
    report.summary.errors.length ||
    report.metadata.diagnostics.usableEventsParsed === 0
  ) {
    throw new Error("Official calendar contained no verified season candidates.");
  }
  const normalizedCandidates = normalizeFimCalendarItems(
    parseFimCalendarItems(items),
    config,
  ).filter((candidate) => candidate.seasonYear === seasonYear);
  const result = await persistFimCalendarReviewRun({
    repository: createPrismaFimCalendarPersistenceRepository(),
    input: {
      report,
      normalizedCandidates,
      startedAt,
      finishedAt: new Date(),
      environment: process.env.VERCEL_ENV ?? "local",
      gitCommitSha: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
      connectorVersion: "championship-calendar-html-v1",
    },
  });
  if (!result.performed) throw new Error("Calendar review persistence failed.");
  return {
    source: "fim-calendar",
    status: "review-only",
    snapshotId: result.snapshotId,
    created: result.reviewItemsCreated.length,
    publicEventsUpdated: 0,
  };
}
