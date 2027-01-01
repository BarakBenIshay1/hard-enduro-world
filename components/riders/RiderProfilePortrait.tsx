"use client";

import { Tx, LocalizedElement } from "@/components/i18n/language-provider";
import { useState } from "react";
import {
  compactRiderPhotoCredit,
  getSafeRiderProfileImageUrl,
  riderPhotoSearchUrl,
  type RiderPhoto,
} from "@/lib/riders/profile-image";

export function RiderProfilePortrait({
  name,
  initials,
  profileImageUrl,
  profilePhoto,
  officialPortraitUrl = null,
  variant = "profile",
}: {
  name: string;
  initials: string;
  profileImageUrl: string | null;
  profilePhoto: RiderPhoto | null;
  officialPortraitUrl?: string | null;
  variant?: "profile" | "card" | "gallery";
}) {
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const manualUrl = getSafeRiderProfileImageUrl(profileImageUrl);
  const candidates = [
    manualUrl,
    variant === "card" ? profilePhoto?.thumbnailUrl : profilePhoto?.url,
    profilePhoto?.url,
  ].filter((url): url is string => Boolean(url));
  const safeUrl = candidates.find((url) => !failedUrls.includes(url)) ?? null;
  const licensedPhoto = safeUrl && safeUrl !== manualUrl ? profilePhoto : null;
  const credit = licensedPhoto ? compactRiderPhotoCredit(licensedPhoto) : null;
  const isPortrait = Boolean(
    safeUrl && (safeUrl === manualUrl || licensedPhoto?.kind === "portrait"),
  );
  const isRaceFallback = variant !== "gallery" && !isPortrait;
  const imageAlt = isPortrait ? name + " portrait" : name + " rider photograph";
  return (
    <figure className="w-full text-white">
      <div
        className={
          variant === "gallery"
            ? "flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-black/40"
            : "flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-sm bg-black/40"
        }
      >
        {safeUrl ? (
          <LocalizedElement
            as="img"
            src={safeUrl}
            alt={imageAlt}
            className="h-full w-full object-contain"
            loading={variant === "profile" ? "eager" : "lazy"}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() =>
              setFailedUrls((previous) =>
                previous.includes(safeUrl) ? previous : [...previous, safeUrl],
              )
            }
          />
        ) : (
          <div className="grid justify-items-center gap-3 p-5">
            <div
              aria-hidden="true"
              className="flex h-24 w-24 items-center justify-center rounded-full border border-accent/40 bg-accent/15 text-4xl font-black text-accent"
            >
              {initials}
            </div>
            <span className="text-xs text-white/65">
              <Tx
                text={candidates.length ? "Photo could not load" : "Portrait pending"}
              />
            </span>
          </div>
        )}
      </div>
      {(credit ||
        (isRaceFallback && safeUrl) ||
        (isRaceFallback && (officialPortraitUrl || variant === "profile"))) && (
        <LocalizedElement
          as="figcaption"
          className="flex flex-wrap items-center gap-x-1.5 gap-y-1 px-3 py-2 text-[11px] leading-snug text-white/70"
          title={licensedPhoto?.credit}
        >
          {credit && licensedPhoto && (
            <>
              <a
                className="underline underline-offset-2"
                href={licensedPhoto.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {credit.attribution}
              </a>
              {credit.licenseLabel && licensedPhoto.licenseUrl && (
                <>
                  ·{" "}
                  <a
                    className="underline underline-offset-2"
                    href={licensedPhoto.licenseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Tx text={credit.licenseLabel} />
                  </a>
                </>
              )}
              {credit.changes && (
                <>
                  · <Tx text={credit.changes} />
                </>
              )}
            </>
          )}
          {isRaceFallback && safeUrl && (
            <span className="w-full">
              <Tx
                text={licensedPhoto?.kind === "closeup" ? "Rider close-up" : "Race photo"}
              />
              <Tx text={" · Portrait pending"} />
            </span>
          )}
          {isRaceFallback && (officialPortraitUrl || variant === "profile") && (
            <a
              className="w-full font-semibold text-accent underline underline-offset-2"
              href={officialPortraitUrl ?? riderPhotoSearchUrl(name)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Tx text={officialPortraitUrl ? "Official portrait" : "Find a portrait"} />
            </a>
          )}
        </LocalizedElement>
      )}
    </figure>
  );
}
