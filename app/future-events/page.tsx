import { ArrowRight, CalendarDays, Clock, MapPin, Radio, Youtube } from "lucide-react";
import type { ReactNode } from "react";
import {
  AnnouncedCalendar,
  AnnouncedNextRace,
} from "@/components/events/announced-calendar";
import { getUnlistedAnnouncedRounds } from "@/lib/announced-calendar";
import { officialVideoChannel } from "@/data/verified/official-video-links";
import { RaceStatusBadge } from "@/components/events/RaceStatusBadge";
import {
  getRaceStatus,
  getRaceStatusPriority,
  hasVerifiedStartTime,
  type RaceStatusView,
} from "@/components/events/race-status";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";
import { SectionTitle } from "@/components/ui/section-title";
import { getEventsList } from "@/db/events";
import { formatDateRange } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Race Live Center",
  description: "Follow the active race, latest official media, and next event updates.",
};

type EventListItem = Awaited<ReturnType<typeof getEventsList>>[number];
type EventWithStatus = {
  event: EventListItem;
  raceStatus: RaceStatusView;
};

export default async function FutureEventsPage() {
  const events = await getEventsList();
  const announcedRounds = getUnlistedAnnouncedRounds(events);
  const currentSeasonEvents = events
    .map((event) => ({ event, raceStatus: getRaceStatus(event) }))
    .sort((a, b) => {
      const priority =
        getRaceStatusPriority(a.raceStatus.phase) -
        getRaceStatusPriority(b.raceStatus.phase);

      if (priority !== 0) {
        return priority;
      }

      return a.event.startDate.getTime() - b.event.startDate.getTime();
    });
  const liveEvents = currentSeasonEvents.filter(
    ({ raceStatus }) => raceStatus.phase === "live-now",
  );
  const nextRace =
    liveEvents.length === 0
      ? currentSeasonEvents.find(({ raceStatus }) => raceStatus.phase === "coming-soon")
      : null;

  const showAnnouncedNext =
    announcedRounds.length > 0 &&
    (!nextRace ||
      new Date(announcedRounds[0].startDate).getTime() <
        nextRace.event.startDate.getTime());

  return (
    <main className="min-h-screen bg-surface text-foreground">
      <PageHero
        compact
        eyebrow="Race Live Center"
        title="Race Live Center"
        description="Follow the active race, latest official media, and next event updates."
      />

      <Container className="grid gap-10 py-12">
        {liveEvents.length > 0 ? (
          <>
            <section>
              <SectionTitle
                eyebrow="Live Now"
                title="Active race control"
                description="No live timing is connected yet. This hub keeps the active event visible without inventing live data."
              />
              <div className="mt-8 grid gap-5">
                {liveEvents.map((item) => (
                  <LiveEventCard key={item.event.id} item={item} />
                ))}
              </div>
            </section>
            <OfficialMediaPanel eventName={liveEvents[0].event.name} />
          </>
        ) : nextRace && !showAnnouncedNext ? (
          <>
            <section>
              <SectionTitle
                eyebrow="Next Race"
                title="Next race on the championship calendar"
                description="No race is live right now. The next scheduled round is ready for event-page coverage and official updates."
              />
              <div className="mt-8">
                <NextRaceCard item={nextRace} />
              </div>
            </section>
            <OfficialMediaPanel eventName={nextRace.event.name} />
          </>
        ) : announcedRounds.length > 0 ? (
          <>
            <AnnouncedNextRace round={announcedRounds[0]} />
            <OfficialMediaPanel eventName={announcedRounds[0].eventName} />
          </>
        ) : (
          <div className="grid gap-4">
            <EmptyState
              title="No live or upcoming events"
              description="Browse completed rounds and previous seasons."
            />
            <ButtonLink href="/events" variant="secondary">
              Open Events archive
            </ButtonLink>
          </div>
        )}
        <ReviewedCalendar
          items={currentSeasonEvents.filter(
            ({ raceStatus }) => raceStatus.phase === "coming-soon",
          )}
        />
        <AnnouncedCalendar rounds={announcedRounds} />
      </Container>
    </main>
  );
}

function ReviewedCalendar({ items }: { items: EventWithStatus[] }) {
  if (!items.length) return null;
  return (
    <section className="grid gap-5" id="reviewed-calendar">
      <SectionTitle
        title="Upcoming championship calendar"
        description="Reviewed official rounds. Dates may change; exact race start times are shown only when verified."
      />
      <div className="divide-y divide-border rounded-lg border border-border">
        {items.map(({ event }) => (
          <div
            key={event.id}
            className="grid gap-3 p-4 sm:grid-cols-[3rem_1fr_auto] sm:items-center"
          >
            <span
              className="text-xl font-black text-accent"
              aria-label={`Round ${event.roundNumber ?? "unconfirmed"}`}
            >
              {event.roundNumber ?? "—"}
            </span>
            <div>
              <a className="font-bold hover:text-accent" href={`/events/${event.slug}`}>
                {event.name}
              </a>
              <p className="text-sm text-foreground/65">{formatEventLocation(event)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span>{formatDateRange(event.startDate, event.endDate)}</span>
              {event.officialUrl && (
                <a
                  className="text-accent underline"
                  href={event.officialUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Official source
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function LiveEventCard({ item }: { item: EventWithStatus }) {
  const { event, raceStatus } = item;

  return (
    <Card className="overflow-hidden border-red-500/24 bg-black text-white shadow-[0_0_38px_hsl(0_84%_60%/0.14)]">
      <div className="grid lg:grid-cols-[1.05fr_0.95fr]">
        <RaceImagePlaceholder event={event} raceStatus={raceStatus} />
        <div className="grid content-between gap-8 p-6 lg:p-8">
          <div>
            <RaceStatusBadge raceStatus={raceStatus} />
            <h2 className="mt-5 text-4xl font-black leading-tight md:text-5xl">
              {event.name}
            </h2>
            <div className="mt-5 grid gap-3 text-sm text-white/[0.72] sm:grid-cols-2">
              <EventMeta icon={MapPin}>{formatEventLocation(event)}</EventMeta>
              <EventMeta icon={CalendarDays}>
                {formatDateRange(event.startDate, event.endDate)}
              </EventMeta>
            </div>
          </div>

          <div className="grid gap-3">
            <LiveInfoCard
              label="Current stage"
              value="Live stage data pending official integration."
            />
            <LiveInfoCard
              label="Latest update"
              value="Latest official updates will appear here after source tracking is connected."
            />
            <LiveInfoCard
              label="Coverage"
              value="Live coverage coming soon. No live timing or results are generated."
            />
          </div>

          <ButtonLink href={`/events/${event.slug}`} className="w-full">
            Open Full Event <ArrowRight className="ml-2 h-4 w-4" />
          </ButtonLink>
        </div>
      </div>
    </Card>
  );
}

function NextRaceCard({ item }: { item: EventWithStatus }) {
  const { event, raceStatus } = item;

  return (
    <Card className="overflow-hidden">
      <div className="grid lg:grid-cols-[0.9fr_1.1fr]">
        <RaceImagePlaceholder event={event} raceStatus={raceStatus} />
        <div className="grid gap-6 p-6 lg:p-8">
          <div>
            <RaceStatusBadge raceStatus={raceStatus} />
            <h2 className="mt-5 text-4xl font-black leading-tight">{event.name}</h2>
            <p className="mt-3 text-sm leading-6 text-foreground/[0.62]">
              Official calendar dates. Exact start time is shown only when verified.
            </p>
          </div>
          <div className="grid gap-3 text-sm text-foreground/[0.68] sm:grid-cols-2">
            <EventMeta icon={MapPin}>{formatEventLocation(event)}</EventMeta>
            <EventMeta icon={CalendarDays}>
              {formatDateRange(event.startDate, event.endDate)}
            </EventMeta>
            <EventMeta icon={Clock}>{formatEventTime(event.startDate)}</EventMeta>
          </div>
          <ButtonLink href={`/events/${event.slug}`} className="w-full">
            Open Event <ArrowRight className="ml-2 h-4 w-4" />
          </ButtonLink>
        </div>
      </div>
    </Card>
  );
}

function RaceImagePlaceholder({
  event,
  raceStatus,
}: {
  event: EventListItem;
  raceStatus: RaceStatusView;
}) {
  const live = raceStatus.phase === "live-now";

  return (
    <div className="relative min-h-[360px] overflow-hidden bg-black">
      <div className="absolute inset-0 bg-[linear-gradient(135deg,hsl(0_0%_4%),hsl(203_70%_16%)_46%,hsl(24_82%_20%))]" />
      <div className="absolute inset-0 opacity-80 [background-image:radial-gradient(circle_at_28%_22%,hsl(199_89%_48%/0.22),transparent_28%),radial-gradient(circle_at_78%_20%,hsl(24_94%_52%/0.18),transparent_20%),linear-gradient(155deg,transparent_0_42%,hsl(0_0%_0%/0.45)_43%_52%,transparent_53%)]" />
      <div className="absolute bottom-[18%] left-[12%] h-[18%] w-[36%] -skew-x-12 rounded-sm bg-white/[0.08] blur-[1px]" />
      <div className="absolute bottom-[20%] left-[40%] h-[24%] w-[22%] -skew-x-12 rounded-sm bg-accent/20 blur-[2px]" />
      <div className="absolute left-5 top-5 rounded-md border border-white/[0.14] bg-black/[0.45] px-4 py-3 text-white backdrop-blur">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/50">
          {live
            ? "Live event"
            : `Round ${event.roundNumber ?? "—"} · ${event.season.year}`}
        </p>
        <p className="mt-1 font-black uppercase tracking-[0.16em]">
          {event.country?.isoCode ?? "-"}
        </p>
      </div>
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/70 to-transparent p-6 text-white">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent">
          Championship calendar
        </p>
        <h3 className="mt-2 text-3xl font-black leading-tight">
          {event.name.replace(/\s+\d{4}$/, "")}
        </h3>
      </div>
    </div>
  );
}

function OfficialMediaPanel({ eventName }: { eventName: string }) {
  return (
    <section>
      <SectionTitle
        eyebrow="Official Media"
        title="Current-event media"
        description={`Follow official coverage for ${eventName} and watch the reviewed video archive.`}
      />
      <div className="mt-5 flex flex-wrap gap-3">
        <ButtonLink href="/videos" variant="secondary">
          <Youtube className="mr-2 h-4 w-4" />
          Video archive
        </ButtonLink>
        <ButtonLink href={officialVideoChannel}>Official YouTube channel</ButtonLink>
      </div>
    </section>
  );
}

function LiveInfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-white/10 bg-white/[0.06] p-4">
      <div className="flex items-center gap-2">
        <Radio className="h-4 w-4 text-red-300" aria-hidden="true" />
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/[0.48]">
          {label}
        </p>
      </div>
      <p className="mt-2 text-sm leading-6 text-white/[0.72]">{value}</p>
    </div>
  );
}

function EventMeta({
  icon: Icon,
  children,
}: {
  icon: typeof MapPin;
  children: ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      <Icon className="h-4 w-4 text-accent" aria-hidden="true" />
      {children}
    </span>
  );
}

function formatEventTime(date: Date) {
  if (!hasVerifiedStartTime(date)) {
    return "Time not verified";
  }

  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(date);
}

function formatEventLocation(event: EventListItem) {
  const place = event.city ?? event.venue ?? null;
  if (event.country?.name && place) return `${event.country.name} • ${place}`;
  if (event.country?.name) return event.country.name;
  if (place) return place;
  return "Location not verified";
}
