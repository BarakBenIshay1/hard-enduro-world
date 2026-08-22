import { Container } from "@/components/ui/container";
import { buildManufacturerRows, buildStageCard, winnerName } from "./helpers";
import { HistoryPanel } from "./HistoryPanel";
import { RaceOverviewPanel } from "./RaceOverviewPanel";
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

  const resultsPanel = (
    <ResultsPanel event={event} stageCards={stageCards} racePhase={raceStatus.phase} />
  );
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
