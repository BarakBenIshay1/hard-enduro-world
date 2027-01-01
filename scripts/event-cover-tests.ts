import assert from "node:assert/strict";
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
console.log("Event cover tests passed");
