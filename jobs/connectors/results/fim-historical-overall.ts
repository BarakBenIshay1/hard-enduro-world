import { historicalClassifications } from "@/data/verified/fim-historical-results";
import type {
  NormalizedOverallResultProposal,
  OverallResultsSourceConfig,
} from "./overall-types";

/** Keep all unreported attributes null and preserve the source spelling. */
export function getHistoricalResultInputs() {
  return historicalClassifications.map((classification) => {
    const sourceId =
      (classification.sourceUrl.includes("fim-moto.com")
        ? "fim-report-"
        : "organiser-report-") + classification.slug;
    const config: OverallResultsSourceConfig = {
      sourceId,
      sourceName: "Official historical report – " + classification.name,
      sourceUrl: classification.sourceUrl,
      eventSlug: classification.slug,
      seasonYear: classification.year,
      inputType: "local-official-fixture",
    };
    const rows: NormalizedOverallResultProposal[] = classification.rows.map(
      ([riderName, manufacturer, totalTimeText, finished], index) => ({
        sourceId,
        sourceRowId: sourceId + ":" + (index + 1),
        eventSlug: classification.slug,
        eventName: classification.name,
        seasonYear: classification.year,
        riderSlug: null,
        riderName,
        countryCode: null,
        position: index + 1,
        status: finished ? "FINISHED" : "UNKNOWN",
        manufacturer: manufacturer || null,
        motorcycle: null,
        team: null,
        totalTimeText,
        gapToLeaderText: null,
        gapToPreviousText: null,
        className: classification.className ?? null,
        officialSourceUrl: classification.sourceUrl,
        officialRawRow: {
          riderName,
          manufacturer,
          totalTimeText,
          position: index + 1,
          sourceType: "Official classification excerpt",
          coverage: "partial",
          finishStatusConfirmed: finished,
        },
      }),
    );
    return {
      config,
      rows,
      rawContent: JSON.stringify(classification),
      contentType: "application/json",
      statusCode: null,
      finalUrl: classification.sourceUrl,
      fetchedAt: new Date(),
    };
  });
}
