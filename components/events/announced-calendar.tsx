import { Tx, LocalizedElement } from "@/components/i18n/language-provider";
import { CalendarDays, ExternalLink, MapPin } from "lucide-react";
import {
  official2027CalendarChecked,
  official2027CalendarSource,
} from "@/data/verified/official-2027-calendar";
import { formatAnnouncedRoundDates, type AnnouncedRound } from "@/lib/announced-calendar";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function AnnouncedNextRace({ round }: { round: AnnouncedRound }) {
  return (
    <Card className="overflow-hidden border-accent/30">
      <div className="grid lg:grid-cols-[.8fr_1.2fr]">
        <div className="grid content-center gap-3 bg-black p-8 text-white sm:p-10">
          <p className="text-sm font-semibold uppercase tracking-widest text-accent">
            <Tx text={"2027 championship"} />
          </p>
          <p className="text-6xl font-black tabular-nums">
            <Tx text={"Round "} />
            {round.roundNumber}
          </p>
          <p className="text-lg text-white/70">
            <Tx text={"Official announced schedule"} />
          </p>
        </div>
        <div className="grid gap-5 p-6 sm:p-8">
          <p className="font-semibold text-accent">
            <Tx text={"Next announced race"} />
          </p>
          <h2 className="text-3xl font-black sm:text-4xl">{round.eventName}</h2>
          <p className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 shrink-0 text-accent" aria-hidden />
            <Tx text={formatAnnouncedRoundDates(round)} />
          </p>
          <p className="flex items-center gap-2">
            <MapPin className="h-5 w-5 shrink-0 text-accent" aria-hidden />
            <Tx text={round.country} />
            {round.location ? " · " + round.location : ""}
          </p>
          <p className="text-sm text-foreground/70">
            <Tx
              text={
                "Dates are announced; exact start time, live coverage and results are not yet available."
              }
            />
          </p>
          <ButtonLink href={official2027CalendarSource}>
            <Tx text={"Official calendar "} />
            <ExternalLink className="ml-2 h-4 w-4" />
          </ButtonLink>
        </div>
      </div>
    </Card>
  );
}

export function AnnouncedCalendar({ rounds }: { rounds: AnnouncedRound[] }) {
  if (!rounds.length) return null;
  return (
    <section id="announced-calendar" className="grid gap-5">
      <div>
        <h2 className="text-2xl font-black">
          <Tx text={"2027 announced calendar"} />
        </h2>
        <p className="mt-2 text-sm text-foreground/70">
          <Tx text={"Official championship announcement, checked "} />
          {official2027CalendarChecked}
          <Tx
            text={
              ". Dates may change; these rounds are shown separately until event records are reviewed."
            }
          />
        </p>
      </div>
      <div className="divide-y divide-border rounded-lg border border-border bg-surface">
        {rounds.map((round) => (
          <div
            key={round.roundNumber}
            className="grid grid-cols-[2.5rem_1fr] items-center gap-3 p-4 sm:grid-cols-[3rem_1fr_auto]"
          >
            <LocalizedElement
              as="span"
              className="font-mono text-xl font-bold text-accent"
              aria-label={"Round " + round.roundNumber}
            >
              {round.roundNumber}
            </LocalizedElement>
            <div className="min-w-0">
              <p className="font-bold">{round.eventName}</p>
              <p className="text-sm text-foreground/65">
                <Tx text={round.country} />
                {round.location ? " · " + round.location : ""}
              </p>
            </div>
            <div className="col-start-2 flex flex-wrap items-center gap-3 sm:col-start-auto">
              <span className="text-sm font-semibold">
                <Tx text={formatAnnouncedRoundDates(round)} />
              </span>
              <LocalizedElement
                as="a"
                href={round.officialUrl}
                aria-label={"Official event website: " + round.eventName}
                className="inline-flex items-center gap-1 text-sm text-accent underline"
              >
                <Tx text={"Source "} />
                <ExternalLink className="h-3 w-3" />
              </LocalizedElement>
            </div>
          </div>
        ))}
      </div>
      <a
        href={official2027CalendarSource}
        className="text-sm font-medium text-accent underline"
      >
        <Tx text={"Full official championship calendar"} />
      </a>
    </section>
  );
}
