import { AnnouncedCalendar } from "@/components/events/announced-calendar";
import { getUnlistedAnnouncedRounds } from "@/lib/announced-calendar";
import { EventsBrowser, type EventCardData } from "@/components/events/events-browser";
import { getRaceStatus } from "@/components/events/race-status";
import { Container } from "@/components/ui/container";
import { IndexHeroVisual } from "@/components/ui/index-hero-visual";
import { PageHero } from "@/components/ui/page-hero";
import { SectionTitle } from "@/components/ui/section-title";
import { getEventsList } from "@/db/events";
import { formatDateRange } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Events",
  description:
    "Premium Hard Enduro World Championship event calendar with stage, country, winner, and timing previews.",
};

export default async function EventsPage() {
  const events = await getEventsList();
  const eventCards: EventCardData[] = events.map((event) => {
    const winner = event.results[0]?.rider;
    const raceStatus = getRaceStatus(event);

    return {
      id: event.id,
      slug: event.slug,
      name: event.name,
      country: event.country?.name ?? "Location not verified",
      countryCode: event.country?.isoCode ?? "-",
      season: event.season.name,
      year: event.season.year,
      dateLabel: formatDateRange(event.startDate, event.endDate),
      startTimestamp: event.startDate.getTime(),
      status: raceStatus.label,
      statusPhase: raceStatus.phase,
      elevation: null,
      winner: winner ? `${winner.firstName} ${winner.lastName}` : null,
      stageCount: event.stages.length,
      riderCount: event._count.results,
      finisherCount: event.finisherCount,
    };
  });

  return (
    <main className="min-h-screen bg-surface text-foreground">
      <PageHero
        compact
        eyebrow="Events"
        title="The championship calendar, built like a race control room."
        description="Browse the Hard Enduro World Championship calendar, then explore previous seasons through the championship archive."
        visual={<IndexHeroVisual kind="events" />}
      />

      <Container className="grid gap-10 py-12">
        <AnnouncedCalendar rounds={getUnlistedAnnouncedRounds(events)} />
        <div>
          <SectionTitle
            eyebrow="Event Index"
            title="Filter the calendar"
            description="The current season is shown first. Older championship seasons remain available through the year selector."
          />
        </div>
        <EventsBrowser events={eventCards} />
      </Container>
    </main>
  );
}
