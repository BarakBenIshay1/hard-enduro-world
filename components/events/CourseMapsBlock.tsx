"use client";

import { Tx, LocalizedElement } from "@/components/i18n/language-provider";
import { useMemo, useState } from "react";
import { Check, ExternalLink, MapPin } from "lucide-react";
import {
  locationMapUrls,
  type CourseMapData,
  type CourseResource,
} from "@/lib/events/course-maps";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import type { RacePhase } from "./race-status";
import type { EventStageCard } from "./types";

type CourseMapsBlockProps = {
  stages: EventStageCard[];
  racePhase: RacePhase;
  mapData: CourseMapData;
};

type StageProgressState = "upcoming" | "completed" | "live";

export function CourseMapsBlock({ stages, racePhase, mapData }: CourseMapsBlockProps) {
  const [selectedStageId, setSelectedStageId] = useState(stages[0]?.id ?? "");
  const selectedStage = useMemo(
    () => stages.find((stage) => stage.id === selectedStageId) ?? stages[0] ?? null,
    [selectedStageId, stages],
  );
  const stageStates = useMemo(
    () => getStageProgressStates(stages, racePhase),
    [racePhase, stages],
  );

  const routeDetails = selectedStage
    ? [
        { label: "Distance", value: selectedStage.distance },
        { label: "Terrain", value: selectedStage.terrain },
        { label: "Elevation", value: selectedStage.elevation },
      ].filter((item): item is { label: string; value: string } =>
        hasVerifiedValue(item.value),
      )
    : [];

  return (
    <Card id="course-maps" className="scroll-mt-32 min-w-0 overflow-hidden p-4 sm:p-5">
      <h2 className="text-xl font-black">
        <Tx text="Course Maps" />
      </h2>
      <CourseResources mapData={mapData} />
      {selectedStage && stages.length > 0 && (
        <div className="mt-6 border-t border-border pt-5">
          <h3 className="font-bold">
            <Tx text="Stage details" />
          </h3>
          <LocalizedElement
            as="div"
            className="mt-5 overflow-x-auto pb-1"
            aria-label="Stage progress"
          >
            <div className="flex min-w-max items-center gap-2">
              {stages.map((stage, index) => (
                <StageProgressItem
                  key={stage.id}
                  name={stage.name}
                  state={stageStates.get(stage.id) ?? "upcoming"}
                  trailing={index < stages.length - 1}
                />
              ))}
            </div>
          </LocalizedElement>

          <LocalizedElement
            as="div"
            className="mt-4 flex gap-2 overflow-x-auto pb-1"
            role="tablist"
            aria-label="Course map stages"
          >
            {stages.map((stage) => {
              const selected = stage.id === selectedStage.id;

              return (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setSelectedStageId(stage.id)}
                  className={cn(
                    "min-w-[170px] rounded-md border px-3 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    selected
                      ? "border-accent/70 bg-accent/12 text-accent"
                      : "border-border bg-surface-muted hover:border-accent hover:text-accent",
                  )}
                >
                  <span className="block text-xs font-semibold uppercase tracking-[0.14em]">
                    <Tx text={"Stage "} />
                    {stage.order}
                  </span>
                  <span className="mt-1 block truncate text-sm font-black">
                    {stage.name}
                  </span>
                  {hasVerifiedValue(stage.distance) ? (
                    <span className="mt-2 block text-xs text-current/62">
                      {stage.distance}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </LocalizedElement>

          {routeDetails.length > 0 && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {routeDetails.map((item) => (
                <RouteDetail key={item.label} label={item.label} value={item.value} />
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

function CourseResources({ mapData }: { mapData: CourseMapData }) {
  const { year, location, maps, archives, media, organizerUrl } = mapData;
  const mapUrls = location ? locationMapUrls(location) : null;
  const hasCourse = media.length > 0 || maps.some((map) => map.kind === "course");
  return (
    <div className="mt-4 grid gap-5">
      {location && mapUrls && (
        <div className="overflow-hidden rounded-md border border-border">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3">
            <div>
              <p className="flex items-center gap-2 font-bold">
                <MapPin className="h-4 w-4 text-accent" aria-hidden="true" />
                {location.name}
              </p>
              <p className="mt-1 text-xs text-foreground/65">
                <Tx
                  text={
                    location.previousEdition
                      ? "Previous edition area – current venue not confirmed"
                      : "Race area – not the race route"
                  }
                />
              </p>
            </div>
            <a
              className="inline-flex items-center gap-2 text-sm font-semibold text-accent underline"
              href={mapUrls.open}
              target="_blank"
              rel="noreferrer"
            >
              <Tx text="Open interactive map" />
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
          <iframe
            title={`OpenStreetMap – ${location.name}`}
            src={mapUrls.embed}
            loading="lazy"
            className="block h-[300px] w-full border-0 bg-surface-muted sm:h-[400px]"
            referrerPolicy="no-referrer"
          />
          <div className="flex flex-wrap justify-between gap-2 p-3 text-xs text-foreground/65">
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              © OpenStreetMap contributors
            </a>
            {location.source.startsWith("https://") && (
              <a
                href={location.source}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                <Tx text="Location source" />
              </a>
            )}
          </div>
        </div>
      )}
      <div className="grid gap-3">
        <h3 className="font-bold">
          <Tx text="Official maps and route information" /> · {year}
        </h3>
        {!hasCourse && (
          <p className="rounded-md border border-border bg-surface-muted px-3 py-3 text-sm text-foreground/75">
            <Tx text="An official race route for this edition has not been verified. The area map does not show the course." />
          </p>
        )}
        {media.map((item) => (
          <div
            key={item.id}
            className="overflow-hidden rounded-md border border-border p-3"
          >
            {item.type === "IMAGE" && (
              // Approved map media can be served directly from its authorized asset URL.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.url}
                alt={item.altText ?? item.title ?? "Official course map"}
                loading="lazy"
                className="mx-auto max-h-[680px] w-full object-contain"
              />
            )}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-accent underline"
              >
                {item.title ?? <Tx text="Official course map" />}
              </a>
              <span className="text-xs text-foreground/65">
                {[item.creditText ?? item.photographer, item.license]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
              {item.sourcePageUrl?.startsWith("https://") && (
                <a
                  href={item.sourcePageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs underline"
                >
                  <Tx text="Source" />
                </a>
              )}
            </div>
          </div>
        ))}
        {maps.map((map) => (
          <ResourceLink key={map.href} map={map} />
        ))}
        {organizerUrl && (
          <a
            href={organizerUrl}
            target="_blank"
            rel="noreferrer"
            className="w-fit text-sm font-semibold text-accent underline"
          >
            <Tx text="Official event website" />{" "}
            <ExternalLink className="inline h-3.5 w-3.5" aria-hidden="true" />
          </a>
        )}
      </div>
      {archives.length > 0 && (
        <details className="rounded-md border border-border p-3">
          <summary className="cursor-pointer font-bold">
            <Tx text="Maps and guides from other editions" /> ({archives.length})
          </summary>
          <p className="mt-2 text-xs text-foreground/65">
            <Tx text="These references are not the route for this edition." />
          </p>
          <div className="mt-3 grid gap-2">
            {archives.map((map) => (
              <ResourceLink key={map.href} map={map} />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

function ResourceLink({ map }: { map: CourseResource }) {
  const typeLabel =
    map.kind === "course"
      ? "Official course map"
      : map.kind === "spectator"
        ? "Spectator map / points"
        : "Official route guide";
  const [showPreview, setShowPreview] = useState(false);
  // Only PDF hosts verified to permit external framing. The FIM site uses
  // SAMEORIGIN, so its official document is deliberately linked, not framed.
  const url = new URL(map.href);
  const previewable =
    url.pathname.endsWith(".pdf") &&
    ["www.redbullerzbergrodeo.com", "hixpania.es", "www.motorradreporter.com"].includes(
      url.hostname,
    );
  return (
    <div className="min-w-0">
      <a
        href={map.href}
        target="_blank"
        rel="noreferrer"
        className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface-muted p-3 hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <span className="min-w-0">
          <span className="block text-xs font-semibold text-accent">
            {map.year} · <Tx text={typeLabel} />
          </span>
          <span className="mt-1 block text-sm font-bold">
            <Tx text={map.title} />
          </span>
        </span>
        <ExternalLink className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
      </a>
      {previewable && (
        <div className="mt-2">
          <button
            type="button"
            className="text-sm font-semibold text-accent underline"
            onClick={() => setShowPreview(!showPreview)}
            aria-expanded={showPreview}
          >
            <Tx text={showPreview ? "Hide map document" : "Preview map document"} />
          </button>
          {showPreview && (
            <div className="mt-2">
              <iframe
                src={map.href}
                title={map.title}
                referrerPolicy="no-referrer"
                className="h-[480px] w-full rounded-md border border-border sm:h-[650px]"
              />
              <p className="mt-1 text-xs text-foreground/65">
                <Tx text="If the preview is unavailable, open the original map above." />
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function RouteDetail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface-muted px-3 py-2 text-sm">
      <span className="text-foreground/[0.56]">
        <Tx text={label} />
      </span>
      <span className="text-right font-semibold">
        <Tx text={value} />
      </span>
    </div>
  );
}

function StageProgressItem({
  name,
  state,
  trailing,
}: {
  name: string;
  state: StageProgressState;
  trailing: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <div
        className={cn(
          "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold",
          state === "completed" &&
            "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
          state === "live" &&
            "border-red-500/50 bg-red-500/15 text-red-200 shadow-[0_0_20px_hsl(0_84%_60%/0.24)]",
          state === "upcoming" && "border-border bg-surface-muted text-foreground/[0.54]",
        )}
      >
        <StageStateIcon state={state} />
        <span className="max-w-[170px] truncate">{name}</span>
      </div>
      {trailing ? <span className="h-px w-6 bg-border" aria-hidden="true" /> : null}
    </div>
  );
}

function StageStateIcon({ state }: { state: StageProgressState }) {
  if (state === "completed") {
    return <Check className="h-3.5 w-3.5" aria-hidden="true" />;
  }

  if (state === "live") {
    return (
      <span
        className="h-2.5 w-2.5 rounded-full bg-red-500 shadow-[0_0_14px_hsl(0_84%_60%/0.85)] motion-safe:animate-pulse"
        aria-hidden="true"
      />
    );
  }

  return (
    <span
      className="h-2.5 w-2.5 rounded-full border border-current/50"
      aria-hidden="true"
    />
  );
}

function getStageProgressStates(stages: EventStageCard[], racePhase: RacePhase) {
  const states = new Map<string, StageProgressState>();

  if (racePhase === "race-completed") {
    stages.forEach((stage) => states.set(stage.id, "completed"));
    return states;
  }

  if (racePhase !== "live-now") {
    stages.forEach((stage) => states.set(stage.id, "upcoming"));
    return states;
  }

  const firstOpenStage = stages.find((stage) => stage.resultCount === 0);

  stages.forEach((stage) => {
    if (stage.resultCount > 0) {
      states.set(stage.id, "completed");
      return;
    }

    states.set(stage.id, stage.id === firstOpenStage?.id ? "live" : "upcoming");
  });

  return states;
}

function hasVerifiedValue(value: string | null) {
  if (!value) {
    return false;
  }

  const normalized = value.trim().toLowerCase();
  return (
    normalized !== "" &&
    normalized !== "tbc" &&
    !normalized.includes("tbc") &&
    !normalized.includes("pending")
  );
}
