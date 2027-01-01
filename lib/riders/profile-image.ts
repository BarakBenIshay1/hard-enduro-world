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
  };
}

export function riderPhotoSearchUrl(name: string) {
  const query = new URLSearchParams({
    tbm: "isch",
    q: '"' + name.trim() + '" hard enduro motorcycle rider',
  });
  return "https://www.google.com/search?" + query.toString();
}
