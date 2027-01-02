import { Container } from "@/components/ui/container";
import { buildManufacturerRows, buildStageCard, winnerName } from "./helpers";
import { HistoryPanel } from "./HistoryPanel";
import { RaceOverviewPanel } from "./RaceOverviewPanel";
import { getEventCourseMaps } from "@/lib/events/course-maps";
import { CourseMapsBlock } from "./CourseMapsBlock";
import { ResultsPanel } from "./ResultsPanel";
import type { RaceStatusView } from "./race-status";
import type { EventDetail, EventResult } from "./types";

export function EventDashboard({
  event,
  raceStatus,
  finalWinner,
  fastestStage,
}: {
  event: EventDetail;
  raceStatus: RaceStatusView;
  finalWinner: EventResult["rider"] | undefined;
  fastestStage: EventDetail["stages"][number]["stageResults"][number] | undefined;
}) {
  const stageCards = event.stages.map((stage) => buildStageCard(stage));
  const manufacturerRows = buildManufacturerRows(event.results);
  const winnerLabel = finalWinner ? winnerName(finalWinner) : null;
  const finisherCount = event.results.filter(
    (result) => result.status === "FINISHED",
  ).length;
  const previousEditionWinner = event.previousEditions
    .flatMap((edition) => edition.results)
    .find((result) => result.overallPosition === 1)?.rider;

  const mapData = getEventCourseMaps({
    slug: event.slug,
    year: event.season.year,
    city: event.city,
    latitude: event.latitude === null ? null : Number(event.latitude),
    longitude: event.longitude === null ? null : Number(event.longitude),
    officialUrl: event.officialUrl,
    mediaItems: event.mediaItems.map(
      ({
        id,
        title,
        type,
        url,
        sourcePageUrl,
        creditText,
        photographer,
        license,
        altText,
        tags,
        publicDisplayAllowed,
      }) => ({
        id,
        title,
        type,
        url,
        sourcePageUrl,
        creditText,
        photographer,
        license,
        altText,
        tags,
        publicDisplayAllowed,
      }),
    ),
  });
  const resultsPanel = <ResultsPanel event={event} />;
  const overviewPanel = (
    <RaceOverviewPanel
      event={event}
      winnerLabel={winnerLabel}
      podiumLabel={getPodiumLabel(event.results)}
      finisherCount={finisherCount > 0 ? finisherCount : null}
    />
  );
  const historyPanel = (
    <HistoryPanel
      event={event}
      fastestStage={fastestStage}
      manufacturerRows={manufacturerRows}
      previousWinner={previousEditionWinner ? winnerName(previousEditionWinner) : null}
      finalWinner={finalWinner}
    />
  );

  return (
    <Container className="grid gap-8 py-8">
      <CourseMapsBlock
        stages={stageCards}
        racePhase={raceStatus.phase}
        mapData={mapData}
      />
      {resultsPanel}
      {overviewPanel}
      {historyPanel}
    </Container>
  );
}

function getPodiumLabel(results: EventDetail["results"]) {
  const podium = results
    .filter((result) => result.overallPosition !== null && result.overallPosition <= 3)
    .sort((a, b) => (a.overallPosition ?? 999) - (b.overallPosition ?? 999))
    .map((result) => winnerName(result.rider));

  return podium.length > 0 ? podium.join(" / ") : null;
}
