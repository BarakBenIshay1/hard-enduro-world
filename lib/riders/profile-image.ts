export function getSafeRiderProfileImageUrl(value: string | null | undefined) {
  if (!value) return null;

  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function shouldRenderRiderProfileImage(value: string | null | undefined) {
  return Boolean(getSafeRiderProfileImageUrl(value));
}

export type RiderPhoto = {
  url: string;
  thumbnailUrl: string | null;
  sourceUrl: string;
  credit: string;
  licenseUrl: string | null;
  kind: "portrait" | "closeup" | "race";
};

function httpsUrl(value: string | null | undefined) {
  const url = getSafeRiderProfileImageUrl(value);
  if (!url) return null;
  const parsed = new URL(url);
  return parsed.protocol === "https:" && !parsed.username && !parsed.password
    ? url
    : null;
}

export function toVerifiedRiderPhoto(media: {
  url: string;
  thumbnailUrl: string | null;
  sourcePageUrl: string | null;
  creditText: string | null;
  copyrightOwner: string | null;
  license: string | null;
  tags?: string[];
}): RiderPhoto | null {
  const url = httpsUrl(media.url);
  const sourceUrl = httpsUrl(media.sourcePageUrl);
  const credit = media.creditText?.trim();
  if (!url || !sourceUrl || !credit || !media.copyrightOwner?.trim()) return null;
  return {
    url,
    thumbnailUrl: httpsUrl(media.thumbnailUrl),
    sourceUrl,
    credit,
    licenseUrl: httpsUrl(media.license),
    kind: media.tags?.includes("rider-portrait")
      ? "portrait"
      : media.tags?.includes("rider-closeup")
        ? "closeup"
        : "race",
  };
}

export function riderPhotoSearchUrl(name: string) {
  const query = new URLSearchParams({
    tbm: "isch",
    q: '"' + name.trim() + '" hard enduro rider portrait',
  });
  return "https://www.google.com/search?" + query.toString();
}

export function riderPhotoPriority(photo: RiderPhoto | null | undefined) {
  return photo?.kind === "portrait" ? 3 : photo?.kind === "closeup" ? 2 : photo ? 1 : 0;
}

export function compactRiderPhotoCredit(photo: RiderPhoto) {
  const first = photo.credit.split(" · ")[0];
  const cc = photo.credit.match(
    /\bCC (?:BY(?:-SA|-NC|-ND|-NC-SA|-NC-ND)?|0) [0-9.]+/i,
  )?.[0];
  const licenseLabel = cc ?? (photo.licenseUrl ? "License" : null);
  return {
    attribution: first,
    licenseLabel,
    changes: /WebP/i.test(photo.credit) ? "Resized / WebP" : null,
  };
}

const officialPortraitSources: Record<string, string> = {
  "billy-bolt":
    "https://www.husqvarna-motorcycles.com/en-se/motorsport/our-riders/billy-bolt.html",
};

export function getOfficialRiderPortraitUrl(slug: string) {
  return officialPortraitSources[slug] ?? null;
}
