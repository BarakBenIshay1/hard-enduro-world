"use client";

import { useState } from "react";
import {
  getSafeRiderProfileImageUrl,
  riderPhotoSearchUrl,
  type RiderPhoto,
} from "@/lib/riders/profile-image";

export function RiderProfilePortrait({
  name,
  initials,
  profileImageUrl,
  profilePhoto,
  variant = "profile",
}: {
  name: string;
  initials: string;
  profileImageUrl: string | null;
  profilePhoto: RiderPhoto | null;
  variant?: "profile" | "card";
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
  return (
    <figure className="w-full text-white">
      <div
        className={
          variant === "profile"
            ? "flex aspect-square w-full items-center justify-center overflow-hidden rounded-md bg-black/40"
            : "flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-black/40"
        }
      >
        {safeUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- External licensed images have individual source attribution.
          <img
            src={safeUrl}
            alt={name + " rider photograph"}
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
              {candidates.length ? "Photo could not load" : "Photo pending"}
            </span>
            {variant === "profile" && (
              <a
                className="text-sm font-semibold text-accent underline underline-offset-4"
                href={riderPhotoSearchUrl(name)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Find photos of {name}
              </a>
            )}
          </div>
        )}
      </div>
      {licensedPhoto && (
        <figcaption className="break-words px-3 py-2 text-xs leading-relaxed text-white/70">
          {licensedPhoto.credit} ·{" "}
          <a
            className="underline underline-offset-2"
            href={licensedPhoto.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Source
          </a>
          {licensedPhoto.licenseUrl && (
            <>
              {" "}
              ·{" "}
              <a
                className="underline underline-offset-2"
                href={licensedPhoto.licenseUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                License
              </a>
            </>
          )}
        </figcaption>
      )}
    </figure>
  );
}
