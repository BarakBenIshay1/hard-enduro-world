import { Tx } from "@/components/i18n/language-provider";
import { CalendarDays, MapPin, Medal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { buildOverview, VERIFIED_DATA_UNAVAILABLE, winnerName } from "./helpers";
import { RaceStatusBadge } from "./RaceStatusBadge";
import { EventCover } from "./EventCover";
import type { RaceStatusView } from "./race-status";
import type { EventDetail, EventResult } from "./types";

export function EventHero({
  event,
  raceStatus,
}: {
  event: EventDetail;
  raceStatus: RaceStatusView;
}) {
  const podium = event.results
    .filter((result) => result.overallPosition !== null && result.overallPosition <= 3)
    .sort((a, b) => (a.overallPosition ?? 999) - (b.overallPosition ?? 999));

  return (
    <section className="relative overflow-hidden border-b border-border bg-black text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_12%,hsl(24_92%_48%/0.34),transparent_34%),linear-gradient(135deg,hsl(0_0%_2%),hsl(0_0%_8%)_48%,hsl(24_80%_18%))]" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black to-transparent" />
      <Container className="relative grid gap-6 pb-12 pt-24 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="lg:col-span-2">
          <Breadcrumb
            items={[{ label: "Events", href: "/events" }, { label: event.name }]}
          />
        </div>
        <Card className="overflow-hidden border-white/14 bg-black text-white lg:col-span-2">
          <EventCover
            cover={event.eventCover}
            name={event.name}
            year={event.season.year}
            country={event.country?.name ?? "Location not verified"}
            dateLabel={
              raceStatus.phase === "coming-soon"
                ? formatHeroDateRange(event.startDate, event.endDate)
                : undefined
            }
            raceStatus={raceStatus}
            heading="h1"
            priority
          />
        </Card>
        <div>
          <div className="flex flex-wrap gap-2">
            <RaceStatusBadge raceStatus={raceStatus} />
            <Badge className="border-white/20 bg-white/10 text-white">
              <Tx
                text={
                  event.roundNumber ? `Round ${event.roundNumber}` : "Round not verified"
                }
              />
            </Badge>
            <Badge className="border-white/20 bg-white/10 text-white">
              {event.season.year}
            </Badge>
          </div>
          {event.slug === "red-bull-romaniacs-2026" && (
            <a
              href="https://www.redbullromaniacs.com/visitors/2026-event-poster/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-block text-sm font-semibold text-accent underline"
            >
              <Tx text={"View the official 2026 event poster"} />
            </a>
          )}
          <p className="mt-6 max-w-3xl text-base leading-7 text-white/[0.72] md:text-lg">
            {buildOverview(event)}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm font-semibold text-white/[0.72]">
            <HeroFact icon={MapPin} value={formatLocation(event)} />
            <HeroFact
              icon={CalendarDays}
              value={formatHeroDateRange(event.startDate, event.endDate)}
            />
          </div>
        </div>

        <div className="grid gap-4">
          {raceStatus.phase === "race-completed" ? (
            <HeroPodiumBlock podium={podium} />
          ) : (
            <HeroPhaseCard event={event} raceStatus={raceStatus} />
          )}
        </div>
      </Container>
    </section>
  );
}

function HeroPhaseCard({
  event,
  raceStatus,
}: {
  event: EventDetail;
  raceStatus: RaceStatusView;
}) {
  const live = raceStatus.phase === "live-now";

  return (
    <Card className="border-white/12 bg-white/[0.06] p-5 text-white shadow-2xl shadow-black/20">
      <div className="flex items-center justify-between gap-4">
        <RaceStatusBadge raceStatus={raceStatus} />
        <span
          className={`h-3 w-3 rounded-full ${
            live
              ? "bg-red-400 shadow-[0_0_18px_hsl(0_80%_58%)]"
              : "bg-sky-300 shadow-[0_0_18px_hsl(199_89%_48%/0.45)]"
          }`}
          aria-hidden="true"
        />
      </div>
      <h2 className="mt-4 text-2xl font-black">
        <Tx
          text={
            live
              ? "Live coverage coming soon"
              : raceStatus.phase === "cancelled"
                ? "Event cancelled"
                : raceStatus.phase === "suspended"
                  ? "Event suspended"
                  : "Race week schedule"
          }
        />
      </h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <HeroPhaseFact
          label="Date"
          value={formatHeroDateRange(event.startDate, event.endDate)}
        />
        <HeroPhaseFact label="Location" value={formatLocation(event)} />
      </div>
      <p className="mt-4 text-sm leading-6 text-white/[0.62]">
        <Tx
          text={
            live
              ? "Official live timing is not connected yet. No live results are shown until verified."
              : raceStatus.phase === "cancelled" || raceStatus.phase === "suspended"
                ? "Check the official event source for further updates."
                : "Results will appear only after the race is complete and official data is verified."
          }
        />
      </p>
    </Card>
  );
}

function HeroPhaseFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-white/10 bg-black/24 p-3">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/[0.48]">
        <Tx text={label} />
      </p>
      <p className="mt-1 text-sm font-semibold text-white">
        <Tx text={value} />
      </p>
    </div>
  );
}

function HeroPodiumBlock({ podium }: { podium: EventResult[] }) {
  const slots = [1, 2, 3];

  return (
    <Card className="border-white/12 bg-white/[0.06] p-5 text-white shadow-2xl shadow-black/20">
      <div className="flex items-center justify-between gap-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
          <Tx text={"Podium"} />
        </p>
        <Medal className="h-5 w-5 text-accent" aria-hidden="true" />
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {slots.map((position) => (
          <PodiumRider
            key={position}
            position={position}
            result={podium.find((item) => item.overallPosition === position) ?? null}
          />
        ))}
      </div>
    </Card>
  );
}

function PodiumRider({
  position,
  result,
}: {
  position: number;
  result: EventResult | null;
}) {
  const medal = position === 1 ? "🥇" : position === 2 ? "🥈" : "🥉";
  const manufacturer =
    result?.manufacturer?.name ??
    result?.motorcycle?.manufacturer.name ??
    VERIFIED_DATA_UNAVAILABLE;

  return (
    <div className="rounded-md border border-white/10 bg-black/26 p-4 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/[0.5]">
        {medal}
        <Tx text={" Position "} />
        {position}
      </p>
      <div className="mx-auto mt-4 flex h-20 w-20 items-center justify-center rounded-full border border-white/14 bg-[radial-gradient(circle_at_35%_25%,hsl(24_85%_45%/0.55),hsl(0_0%_13%)_58%,hsl(0_0%_4%))] text-2xl font-black text-white shadow-xl shadow-black/30">
        {result ? getInitials(result.rider) : "-"}
      </div>
      <h3 className="mt-4 min-h-[44px] text-base font-black leading-tight">
        {result ? winnerName(result.rider) : VERIFIED_DATA_UNAVAILABLE}
      </h3>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <span className="rounded-sm border border-white/10 bg-white/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/[0.64]">
          {result?.rider.country?.isoCode ?? "-"}
        </span>
        <span className="rounded-sm border border-accent/30 bg-accent/12 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
          {manufacturer}
        </span>
      </div>
    </div>
  );
}

function HeroFact({ icon: Icon, value }: { icon: typeof MapPin; value: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Icon className="h-4 w-4 text-accent" aria-hidden="true" />
      <Tx text={value} />
    </span>
  );
}

function formatLocation(event: EventDetail) {
  const place = event.city ?? event.venue ?? null;
  if (event.country?.name && place) return `${event.country.name} • ${place}`;
  if (event.country?.name) return event.country.name;
  if (place) return place;
  return "Location not verified";
}

function formatHeroDateRange(startDate: Date, endDate?: Date | null) {
  const month = new Intl.DateTimeFormat("en", { month: "short" }).format(startDate);
  const startDay = new Intl.DateTimeFormat("en", { day: "numeric" }).format(startDate);
  const year = new Intl.DateTimeFormat("en", { year: "numeric" }).format(startDate);

  if (!endDate) {
    return `${month} ${startDay}, ${year}`;
  }

  const endMonth = new Intl.DateTimeFormat("en", { month: "short" }).format(endDate);
  const endDay = new Intl.DateTimeFormat("en", { day: "numeric" }).format(endDate);
  const endYear = new Intl.DateTimeFormat("en", { year: "numeric" }).format(endDate);

  if (month === endMonth && year === endYear) {
    return `${month} ${startDay}-${endDay}, ${year}`;
  }

  return `${month} ${startDay}, ${year} - ${endMonth} ${endDay}, ${endYear}`;
}

function getInitials(rider: EventResult["rider"]) {
  return `${rider.firstName[0] ?? ""}${rider.lastName[0] ?? ""}`;
}
