import {
  fetchOfficialTimingOverallResults,
  officialTimingTargets,
} from "@/jobs/connectors/results/official-raceresult-overall";
import { matchOverallResultProposals } from "@/jobs/connectors/results/overall-matching";
import { persistOverallResultsReviewRun } from "@/jobs/connectors/results/overall-persistence";
import { prisma } from "@/lib/prisma";

const persistReview = process.env.RACERESULT_IMPORT_PERSIST_REVIEW === "true";
const selectedSlug = process.env.RACERESULT_EVENT_SLUG;
const includeBlockedDetails = process.env.RACERESULT_REPORT_BLOCKED === "true";

async function main() {
  const targets = selectedSlug
    ? officialTimingTargets.filter((target) => target.eventSlug === selectedSlug)
    : officialTimingTargets;
  if (targets.length === 0) throw new Error("No official timing target matched.");

  const reports = [];
  for (const target of targets) {
    const fetched = await fetchOfficialTimingOverallResults(target);
    const matched = await matchOverallResultProposals(fetched.rows);
    if (!persistReview) {
      reports.push({
        eventSlug: target.eventSlug,
        sourceRows: fetched.rows.length,
        eligible: matched.filter((row) => row.applyEligible).length,
        blocked: matched.filter((row) => !row.applyEligible).length,
        actions: countActions(matched.map((row) => row.reviewAction)),
        ...(includeBlockedDetails
          ? {
              blockedRows: matched
                .filter((row) => !row.applyEligible)
                .map((row) => ({
                  sourceRowId: row.sourceRowId,
                  riderName: row.riderName,
                  warnings: row.validationWarnings,
                })),
            }
          : {}),
      });
      continue;
    }

    const report = await persistOverallResultsReviewRun({
      config: fetched.config,
      rawContent: fetched.rawContent,
      contentType: fetched.contentType,
      statusCode: fetched.statusCode,
      finalUrl: fetched.finalUrl,
      fetchedAt: fetched.fetchedAt,
      rows: matched,
    });
    reports.push({
      eventSlug: target.eventSlug,
      sourceRows: report.summary.totalRows,
      eligible: matched.filter((row) => row.applyEligible).length,
      blocked: report.summary.blockedRows,
      actions: countActions(matched.map((row) => row.reviewAction)),
      snapshot: report.snapshot,
      review: report.review,
    });
  }

  console.log(JSON.stringify({ persistReview, reports }, null, 2));
}

function countActions(actions: Array<string>) {
  return Object.fromEntries(
    [...new Set(actions)]
      .sort()
      .map((action) => [
        action,
        actions.filter((candidate) => candidate === action).length,
      ]),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
