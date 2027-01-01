"use client";

import { Tx, useLanguage } from "@/components/i18n/language-provider";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  Flag,
  Mountain,
  SlidersHorizontal,
  Trophy,
} from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { EventCover } from "./EventCover";
import type { EventCover as EventCoverData } from "@/lib/events/event-cover";
import {
  getRaceStatusPriority,
  type RacePhase,
  type RaceStatusView,
} from "./race-status";

export type EventCardData = {
  id: string;
  slug: string;
  name: string;
  country: string;
  countryCode: string;
  season: string;
  year: number;
  dateLabel: string;
  startTimestamp: number;
  status: RaceStatusView["label"];
  cover: EventCoverData | null;
  statusPhase: RacePhase;
  elevation: string | null;
  winner: string | null;
  stageCount: number;
  riderCount: number;
  finisherCount: number;
};

type EventsBrowserProps = {
  events: EventCardData[];
};

export function EventsBrowser({ events }: EventsBrowserProps) {
  const currentYear = new Date().getFullYear();
  const defaultYear = events.some((event) => event.year === currentYear)
    ? String(currentYear)
    : "all";
  const [year, setYear] = useState(defaultYear);
  const [country, setCountry] = useState("all");
  const [season, setSeason] = useState("all");
  const [status, setStatus] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { t } = useLanguage();
  const activeFilters = [country, season, status].filter(
    (value) => value !== "all",
  ).length;

  const years = useMemo(
    () => unique(events.map((event) => String(event.year))),
    [events],
  );
  const countries = useMemo(() => unique(events.map((event) => event.country)), [events]);
  const seasons = useMemo(() => unique(events.map((event) => event.season)), [events]);
  const statuses = useMemo(() => unique(events.map((event) => event.status)), [events]);

  const visibleEvents = useMemo(() => {
    return events
      .filter((event) => year === "all" || String(event.year) === year)
      .filter((event) => country === "all" || event.country === country)
      .filter((event) => season === "all" || event.season === season)
      .filter((event) => status === "all" || event.status === status)
      .sort((a, b) => {
        const priority =
          getRaceStatusPriority(a.statusPhase) - getRaceStatusPriority(b.statusPhase);

        if (priority !== 0) {
          return priority;
        }

        return a.startTimestamp - b.startTimestamp;
      });
  }, [country, events, season, status, year]);

  return (
    <div className="grid gap-3 sm:gap-5">
      <Card className="p-3">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]">
          <FilterSelect label="Year" value={year} onChange={setYear} options={years} />
          <button
            type="button"
            onClick={() => setFiltersOpen((previous) => !previous)}
            aria-expanded={filtersOpen}
            aria-controls="event-additional-filters"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 text-sm font-semibold text-foreground hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent md:hidden"
          >
            <SlidersHorizontal className="h-4 w-4 text-accent" aria-hidden="true" />
            <span>
              {t("Filters")}
              {activeFilters ? " (" + activeFilters + ")" : ""}
            </span>
            <ChevronDown
              className={cn("h-4 w-4 transition", filtersOpen && "rotate-180")}
              aria-hidden="true"
            />
          </button>
          <div
            id="event-additional-filters"
            className={cn(
              "col-span-2 grid grid-cols-1 gap-3 sm:grid-cols-3 md:col-span-1",
              !filtersOpen && "hidden md:grid",
            )}
          >
            <FilterSelect
              label="Country"
              value={country}
              onChange={setCountry}
              options={countries}
            />
            <FilterSelect
              label="Season"
              value={season}
              onChange={setSeason}
              options={seasons}
            />
            <FilterSelect
              label="Status"
              value={status}
              onChange={setStatus}
              options={statuses}
            />
          </div>
        </div>
      </Card>

      {visibleEvents.length === 0 && (
        <EmptyState
          title="No matching events"
          description="Try a different year or clear the filters."
        />
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        {visibleEvents.map((event) => (
          <EventCard key={event.id} event={event} />
        ))}
      </div>
    </div>
  );
}

function EventCard({ event }: { event: EventCardData }) {
  const raceStatus: RaceStatusView = {
    phase: event.statusPhase,
    label: event.status as RaceStatusView["label"],
  };

  return (
    <Card className="group overflow-hidden">
      <EventCover
        cover={event.cover}
        name={event.name}
        year={event.year}
        country={event.country}
        dateLabel={event.statusPhase === "coming-soon" ? event.dateLabel : undefined}
        raceStatus={raceStatus}
      />
      <div className="grid gap-5 p-5">
        <div className="grid gap-3 text-sm text-foreground/[0.68] sm:grid-cols-2">
          <span className="inline-flex items-center gap-2">
            <Flag className="h-4 w-4 text-accent" />
            <Tx text={event.country} />
          </span>
          {event.elevation ? (
            <span className="inline-flex items-center gap-2">
              <Mountain className="h-4 w-4 text-accent" />
              {event.elevation}
            </span>
          ) : null}
          <span className="inline-flex items-center gap-2">
            <Trophy className="h-4 w-4 text-accent" />
            <Tx text={event.winner ? `Winner: ${event.winner}` : "Winner pending"} />
          </span>
          <span className="inline-flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-accent" />
            <Tx text={event.dateLabel} />
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <MiniStat label="Stages" value={event.stageCount} />
          <MiniStat label="Riders" value={event.riderCount} />
          <MiniStat label="Finishers" value={event.finisherCount} />
        </div>

        <ButtonLink href={`/events/${event.slug}`} className="w-full">
          <Tx text={"Explore Event "} />
          <ArrowRight className="ml-2 h-4 w-4" />
        </ButtonLink>
      </div>
    </Card>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-border bg-surface-muted p-3">
      <p className="text-lg font-black">
        <Tx text={value} />
      </p>
      <p className="text-xs uppercase tracking-[0.16em] text-foreground/[0.48]">
        <Tx text={label} />
      </p>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
  labels,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  labels?: Record<string, string>;
}) {
  return (
    <label className="grid min-w-0 gap-1.5 text-sm">
      <span className="font-semibold text-foreground/[0.64]">
        <Tx text={label} />
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          "h-11 min-w-0 w-full rounded-md border border-border bg-surface px-3 text-sm font-semibold",
          "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        )}
      >
        <option value="all">
          <Tx text={"All"} />
        </option>
        {options.map((option) => (
          <option key={option} value={option}>
            <Tx text={labels?.[option] ?? option} />
          </option>
        ))}
      </select>
    </label>
  );
}

function unique(values: string[]) {
  return Array.from(new Set(values.filter(Boolean))).sort((a, b) => a.localeCompare(b));
}
