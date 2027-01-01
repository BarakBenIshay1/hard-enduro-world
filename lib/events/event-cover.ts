export type EventCoverKind = "poster" | "race" | "region" | "illustrative" | "manual";

export type EventCover = {
  url: string;
  kind: EventCoverKind;
  context: string;
  photoYear: number | null;
  sourceUrl: string | null;
  licenseUrl: string | null;
  credit: string | null;
  licenseLabel: string | null;
};

export function safeEventCoverUrl(value: string | null | undefined) {
  if (!value) return null;
  if (/^\/(?!\/)[a-zA-Z0-9_./-]+$/.test(value) && !value.includes("..")) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export function eventCoverFromMedia(media: {
  url: string;
  tags: string[];
  caption: string | null;
  title: string | null;
  photographer: string | null;
  copyrightOwner: string | null;
  sourcePageUrl: string | null;
  license: string | null;
  creditText: string | null;
}): EventCover | null {
  const url = safeEventCoverUrl(media.url);
  const source = safeEventCoverUrl(media.sourcePageUrl);
  if (
    !url ||
    !source?.startsWith("https://") ||
    !media.creditText ||
    !media.copyrightOwner
  )
    return null;
  const kind: EventCoverKind = media.tags.includes("event-poster")
    ? "poster"
    : media.tags.includes("event-cover-race")
      ? "race"
      : media.tags.includes("event-cover-region")
        ? "region"
        : "illustrative";
  const yearTag = media.tags.find((tag) => /^event-cover-year:\d{4}$/.test(tag));
  return {
    url,
    kind,
    context: media.caption ?? media.title ?? "Event photograph",
    photoYear: yearTag ? Number(yearTag.split(":")[1]) : null,
    sourceUrl: source,
    licenseUrl: safeEventCoverUrl(media.license),
    credit: media.creditText.split(" · ")[0],
    licenseLabel: media.creditText.split(" · ")[1] ?? null,
  };
}

export function eventCoverPriority(cover: EventCover, editionYear: number) {
  if (cover.kind === "poster") return cover.photoYear === editionYear ? 5 : 0;
  if (cover.kind === "race") return cover.photoYear === editionYear ? 3 : 2;
  return cover.kind === "region" ? 1 : 0;
}

export function chooseEventCover(
  covers: EventCover[],
  editionYear: number,
  heroImage?: string | null,
): EventCover | null {
  const eligible = covers.filter(
    (cover) => cover.kind !== "poster" || cover.photoYear === editionYear,
  );
  const poster = eligible.find(
    (cover) => cover.kind === "poster" && cover.photoYear === editionYear,
  );
  const manual = safeEventCoverUrl(heroImage);
  if (manual) {
    return {
      url: manual,
      kind: "manual",
      context: "Event image",
      photoYear: null,
      sourceUrl: null,
      licenseUrl: null,
      credit: null,
      licenseLabel: null,
    };
  }
  if (poster) return poster;
  return (
    eligible.sort(
      (a, b) => eventCoverPriority(b, editionYear) - eventCoverPriority(a, editionYear),
    )[0] ?? null
  );
}

export function eventCoverCaption(cover: EventCover, editionYear: number) {
  if (cover.kind === "poster") return "Event poster";
  if (cover.kind === "race") {
    return cover.photoYear === editionYear
      ? "Race photograph"
      : "Archive race photograph" + (cover.photoYear ? ` · ${cover.photoYear}` : "");
  }
  if (cover.kind === "region") return "Regional photograph";
  if (cover.kind === "manual") return "Event image";
  return "Illustrative hard enduro photograph";
}

export function eventCoverTitle(name: string, year: number) {
  return name.replace(new RegExp(`\\s+${year}$`), "").trim();
}
