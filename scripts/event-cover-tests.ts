import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  eventCoverFromMedia,
  chooseEventCover,
  eventCoverCaption,
  eventCoverTitle,
  safeEventCoverUrl,
} from "../lib/events/event-cover";
const base = {
  url: "https://example.com/photo.webp",
  tags: ["event-cover-race", "event-cover-year:2023"],
  caption: "Hixpania 2023",
  title: "Race photograph",
  photographer: "Photographer",
  copyrightOwner: "Photographer",
  sourcePageUrl: "https://example.com/source",
  license: "https://creativecommons.org/licenses/by/4.0/",
  creditText: "Photographer · CC BY 4.0 · WebP",
};
const race = eventCoverFromMedia(base)!;
assert.equal(race.kind, "race");
assert.equal(race.photoYear, 2023);
assert.equal(eventCoverCaption(race, 2023), "Race photograph");
assert.equal(eventCoverCaption(race, 2027), "Archive race photograph · 2023");
const poster = eventCoverFromMedia({
  ...base,
  tags: ["event-poster", "event-cover-year:2027"],
})!;
assert.equal(chooseEventCover([race, poster], 2027)?.kind, "poster");
assert.equal(chooseEventCover([race, poster], 2025)?.kind, "race");
assert.equal(chooseEventCover([poster], 2025), null);
assert.equal(
  chooseEventCover([race], 2027, "https://example.com/manual.jpg")?.kind,
  "manual",
);
assert.equal(eventCoverFromMedia({ ...base, creditText: null }), null);
assert.equal(
  eventCoverFromMedia({ ...base, sourcePageUrl: "javascript:alert(1)" }),
  null,
);
assert.equal(safeEventCoverUrl("//untrusted.com/a"), null);
assert.equal(eventCoverTitle("Red Bull Romaniacs 2027", 2027), "Red Bull Romaniacs");
assert.equal(eventCoverTitle("Red Bull Romaniacs", 2027), "Red Bull Romaniacs");
async function testAutomaticHomeCover() {
  const first = {
    id: "first",
    name: "First race",
    slug: "first-race-2027",
    startDate: new Date("2027-04-17"),
    endDate: new Date("2027-04-18"),
    status: "SCHEDULED",
    liveStatus: "UPCOMING",
    country: { name: "United Kingdom" },
    season: { year: 2027 },
    heroImage: null as string | null,
  };
  const second = {
    ...first,
    id: "second",
    name: "Second race",
    slug: "second-race-2027",
    startDate: new Date("2027-04-30"),
    endDate: new Date("2027-05-02"),
  };
  const events = [first, second];
  const requested: string[][] = [];
  const mock = {
    event: {
      findMany: async () => events,
    },
    mediaEntityLink: {
      findMany: async ({
        where,
      }: {
        where: {
          entityId: { in: string[] };
          visibility: string;
          archivedAt: null;
          mediaItem: { is: { publicDisplayAllowed: boolean } };
        };
      }) => {
        assert.equal(where.visibility, "PUBLIC");
        assert.equal(where.archivedAt, null);
        assert.equal(where.mediaItem.is.publicDisplayAllowed, true);
        requested.push(where.entityId.in);
        return where.entityId.in.map((id) => ({
          entityId: id,
          mediaItem: { ...base, url: `/event-covers/${id}.webp` },
        }));
      },
    },
  };
  // Isolate the production data selection from the real database.
  const environment = globalThis as unknown as { prisma?: unknown };
  const previous = environment.prisma;
  environment.prisma = mock;
  try {
    const { getHomeNextEvent } = await import("../db/events");
    const before = await getHomeNextEvent(new Date("2027-04-01"));
    assert.equal(before?.event.id, "first");
    assert.equal(before?.eventCover?.url, "/event-covers/first.webp");
    const after = await getHomeNextEvent(new Date("2027-04-19"));
    assert.equal(after?.event.id, "second");
    assert.equal(after?.eventCover?.url, "/event-covers/second.webp");
    second.heroImage = "/event-covers/editor-upload.webp";
    const edited = await getHomeNextEvent(new Date("2027-04-19"));
    assert.equal(edited?.eventCover?.url, second.heroImage);
    assert.equal(await getHomeNextEvent(new Date("2027-05-03")), null);
    assert.deepEqual(requested, [["first"], ["second"], ["second"]]);

    const home = readFileSync("app/page.tsx", "utf8");
    assert.match(home, /cover: nextEventResult\.eventCover/);
    assert.match(home, /<EventCover\s+cover=\{nextEvent\.cover\}/);
    assert.doesNotMatch(home, /VisualPlaceholder/);
  } finally {
    environment.prisma = previous;
  }
}

testAutomaticHomeCover()
  .then(() => console.log("Event cover and automatic homepage selection tests passed"))
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
