import { Tx } from "@/components/i18n/language-provider";
import { AnnouncedCalendar } from "@/components/events/announced-calendar";
import { getUnlistedAnnouncedRounds } from "@/lib/announced-calendar";
import { EventsBrowser, type EventCardData } from "@/components/events/events-browser";
import { getRaceStatus } from "@/components/events/race-status";
import { Container } from "@/components/ui/container";
import { EventCover } from "@/components/events/EventCover";
import { Card } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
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
      cover: event.eventCover,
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
        {!events.some((event) => event.slug === "red-bull-romaniacs-2027") &&
          new Date() < new Date("2027-08-01T00:00:00Z") && (
            <section className="grid gap-4">
              <h2 className="text-2xl font-black">
                <Tx text={"Independent event announcement"} />
              </h2>
              <Card className="overflow-hidden lg:max-w-2xl">
                <EventCover
                  cover={
                    events.find((event) => event.slug === "red-bull-romaniacs-2026")
                      ?.eventCover ?? null
                  }
                  name="Red Bull Romaniacs"
                  year={2027}
                  country="Sibiu, Romania"
                  dateLabel="27–31 July 2027"
                  heading="h3"
                />
                <div className="grid gap-3 p-5">
                  <p className="text-sm text-foreground/70">
                    <Tx
                      text={
                        "Edition 24 · Confirmed by the race organizer. Listed separately from the FIM championship calendar."
                      }
                    />
                  </p>
                  <ButtonLink href="https://www.redbullromaniacs.com/">
                    <Tx text={"Official race website"} />
                  </ButtonLink>
                </div>
              </Card>
            </section>
          )}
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
