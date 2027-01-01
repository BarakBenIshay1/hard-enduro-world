"use client";

import { Tx, LocalizedElement } from "@/components/i18n/language-provider";
import { useState } from "react";
import { cn } from "@/lib/cn";
import {
  eventCoverCaption,
  eventCoverTitle,
  type EventCover as EventCoverData,
} from "@/lib/events/event-cover";
import { RaceStatusBadge } from "./RaceStatusBadge";
import type { RaceStatusView } from "./race-status";

export function EventCover({
  cover,
  name,
  year,
  country,
  dateLabel,
  raceStatus,
  heading = "h2",
  priority = false,
}: {
  cover: EventCoverData | null;
  name: string;
  year: number;
  country: string;
  dateLabel?: string;
  raceStatus?: RaceStatusView;
  heading?: "h1" | "h2" | "h3";
  priority?: boolean;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const image = cover && cover.url !== failedUrl ? cover : null;
  const title = eventCoverTitle(name, year);
  const Heading = heading;
  const poster = image?.kind === "poster";
  const headingClass = cn(
    "max-w-[84%] font-black leading-[0.98] tracking-tight text-white drop-shadow-lg break-words",
    priority ? "text-3xl sm:text-5xl lg:text-7xl" : "text-2xl sm:text-3xl",
  );
  return (
    <LocalizedElement
      as="figure"
      className="w-full overflow-hidden bg-black text-white"
      aria-label={name + " event cover"}
    >
      <div
        className={cn(
          "relative isolate w-full overflow-hidden bg-[linear-gradient(132deg,#171717,#38200d_63%,#0c0c0c)]",
          poster
            ? "aspect-[16/9]"
            : priority
              ? "aspect-[16/9] min-h-[240px] md:min-h-[340px]"
              : "aspect-[16/9] min-h-[220px]",
        )}
      >
        {image && (
          <LocalizedElement
            as="img"
            src={image.url}
            alt={image.context}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailedUrl(image.url)}
            className={cn(
              "absolute inset-0 h-full w-full",
              poster ? "object-contain" : "object-cover object-center",
            )}
          />
        )}
        {!poster && (
          <>
            <div
              className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.38),transparent_35%,rgba(0,0,0,.86)_100%)]"
              aria-hidden="true"
            />
            <div
              className="absolute inset-y-0 start-0 w-[80%] bg-gradient-to-r rtl:bg-gradient-to-l from-black/50 to-transparent"
              aria-hidden="true"
            />
            <div className="absolute inset-0 flex flex-col justify-between p-4 sm:p-6 lg:p-8">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col items-start gap-2">
                  <span className="rounded-sm bg-black/65 px-2 py-1 text-[10px] font-extrabold uppercase tracking-[.18em] text-white">
                    Hard Enduro World
                  </span>
                  {raceStatus && <RaceStatusBadge raceStatus={raceStatus} />}
                </div>
                <span
                  className={cn(
                    "font-black leading-none tabular-nums text-white drop-shadow-lg",
                    priority
                      ? "text-5xl sm:text-7xl lg:text-9xl"
                      : "text-4xl sm:text-5xl",
                  )}
                >
                  {year}
                </span>
              </div>
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-[.18em] text-orange-200">
                  <Tx text={country} />
                </p>
                <Heading className={headingClass}>
                  <Tx text={title} />
                </Heading>
                {dateLabel && (
                  <p className="mt-2 text-sm font-bold text-white/90">
                    <Tx text={dateLabel} />
                  </p>
                )}
              </div>
            </div>
          </>
        )}
      </div>
      {poster && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3">
          <Heading className="text-xl font-black">
            <Tx text={title} /> {year}
          </Heading>
          {raceStatus && <RaceStatusBadge raceStatus={raceStatus} />}
        </div>
      )}
      <figcaption className="flex flex-wrap items-center gap-x-1.5 gap-y-1 border-t border-white/10 bg-black px-3 py-2 text-[11px] leading-snug text-white/75">
        {image ? (
          <>
            <span className="font-semibold">
              <Tx text={eventCoverCaption(image, year)} />
            </span>
            {image.kind === "region" && (
              <span>
                · <Tx text={image.context} />
              </span>
            )}
            {image.kind !== "poster" && image.kind !== "manual" && (
              <span>
                <Tx text={"· Independent event cover"} />
              </span>
            )}
            {image.sourceUrl && image.credit && (
              <>
                ·{" "}
                <a
                  className="underline underline-offset-2"
                  href={image.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {image.credit}
                </a>
              </>
            )}
            {image.licenseUrl && (
              <>
                ·{" "}
                <a
                  className="underline underline-offset-2"
                  href={image.licenseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Tx text={image.licenseLabel ?? "License"} />
                </a>
              </>
            )}
            {image.credit && image.kind !== "poster" && (
              <span>
                <Tx text={"· Display crop / WebP preview"} />
              </span>
            )}
          </>
        ) : (
          <span>
            <Tx text={"Independent event cover · Official poster not available"} />
          </span>
        )}
      </figcaption>
    </LocalizedElement>
  );
}
