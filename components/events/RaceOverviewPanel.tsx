import { Card } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";
import { CompactTextBlock, MetricCard } from "./dashboard-ui";
import { UNKNOWN_VERIFIED_VALUE, VERIFIED_DATA_UNAVAILABLE } from "./helpers";
import type { EventDetail } from "./types";

export function RaceOverviewPanel({
  event,
  winnerLabel,
  podiumLabel,
  finisherCount,
}: {
  event: EventDetail;
  winnerLabel: string | null;
  podiumLabel: string | null;
  finisherCount: number | null;
}) {
  return (
    <section id="race-overview" className="scroll-mt-32">
      <SectionTitle
        eyebrow="Overview"
        title="Race overview"
        description="About, format, course, verified facts, and statistics are grouped into one compact dashboard."
      />
      <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Winner"
          value={winnerLabel}
          fallback={UNKNOWN_VERIFIED_VALUE}
        />
        <MetricCard
          label="Podium"
          value={podiumLabel}
          fallback={UNKNOWN_VERIFIED_VALUE}
        />
        <MetricCard
          label="Finishers"
          value={finisherCount?.toString()}
          fallback={UNKNOWN_VERIFIED_VALUE}
        />
        <MetricCard
          label="Finish rate"
          value={null}
          fallback={VERIFIED_DATA_UNAVAILABLE}
        />
        <MetricCard label="Terrain" value={null} fallback={VERIFIED_DATA_UNAVAILABLE} />
        <MetricCard label="Elevation" value={null} fallback={VERIFIED_DATA_UNAVAILABLE} />
        <MetricCard label="Distance" value={null} fallback={VERIFIED_DATA_UNAVAILABLE} />
        <MetricCard
          label="Checkpoints"
          value={null}
          fallback={VERIFIED_DATA_UNAVAILABLE}
        />
      </div>
      <Card className="mt-4 p-5">
        <div className="grid gap-4 lg:grid-cols-3">
          <CompactTextBlock title="About" text={event.description} />
          <CompactTextBlock title="Race format" text={null} />
          <CompactTextBlock title="Course" text={null} />
        </div>
      </Card>
    </section>
  );
}
