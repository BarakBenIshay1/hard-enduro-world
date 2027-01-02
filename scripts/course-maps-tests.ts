import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getEventCourseMaps, locationMapUrls } from "../lib/events/course-maps";

const base = { city: null, latitude: null, longitude: null, officialUrl: null };
const tong = getEventCourseMaps({ ...base, slug: "tong-hard-enduro-2027", year: 2027 });
assert(tong.location && !tong.location.previousEdition);
assert.equal(tong.maps.length, 0);
assert.match(
  locationMapUrls(tong.location).embed,
  /^https:\/\/www.openstreetmap.org\/export\/embed.html\?/,
);
const futureLagares = getEventCourseMaps({
  ...base,
  slug: "extreme-xl-lagares-2027",
  year: 2027,
});
assert(futureLagares.location?.previousEdition);
const getzen = getEventCourseMaps({
  ...base,
  slug: "getzenrodeo-2023",
  city: "Griesbach",
  year: 2023,
});
assert(getzen.maps.some((entry) => entry.kind === "course" && entry.year === 2023));
assert(getzen.archives.every((entry) => entry.year !== 2023));
const futureGetzen = getEventCourseMaps({
  ...base,
  slug: "getzen-rodeo-2027",
  year: 2027,
});
assert.equal(futureGetzen.maps.length, 0);
assert(futureGetzen.archives.some((entry) => entry.year === 2023));
const media = {
  id: "example",
  title: null,
  type: "IMAGE",
  url: "https://example.com/map.webp",
  sourcePageUrl: null,
  creditText: null,
  photographer: null,
  license: null,
  altText: null,
  tags: ["course-map", "course-map-year:2027"],
  publicDisplayAllowed: true,
};
const future = { ...base, slug: "getzen-rodeo-2027", year: 2027 };
assert.equal(getEventCourseMaps({ ...future, mediaItems: [media] }).media.length, 1);
assert.equal(
  getEventCourseMaps({
    ...future,
    mediaItems: [{ ...media, publicDisplayAllowed: false }],
  }).media.length,
  0,
);
assert.equal(
  getEventCourseMaps({
    ...future,
    mediaItems: [{ ...media, tags: ["course-map", "course-map-year:2023"] }],
  }).media.length,
  0,
);
assert.equal(
  getEventCourseMaps({
    ...future,
    mediaItems: [{ ...media, url: "http://example.com/map.webp" }],
  }).media.length,
  0,
);
assert.equal(
  getEventCourseMaps({ ...base, slug: "unknown-2027", year: 2027 }).location,
  null,
);

const fixture = process.argv[2];
if (fixture) {
  const rows = JSON.parse(readFileSync(fixture, "utf8")) as Parameters<
    typeof getEventCourseMaps
  >[0][];
  const mapped = rows.map(getEventCourseMaps);
  assert.equal(mapped.filter((data) => data.location).length, rows.length);
  for (const data of mapped) {
    assert(data.maps.every((entry) => entry.year === data.year));
    assert(data.archives.every((entry) => entry.year !== data.year));
    if (data.location) {
      const url = new URL(locationMapUrls(data.location).embed);
      assert.equal(
        url.searchParams.get("marker"),
        `${data.location.lat},${data.location.lon}`,
      );
    }
  }
  console.log(
    `Verified map coverage: ${mapped.length}/${rows.length}; edition-specific sources: ${mapped.filter((x) => x.maps.length > 0).length}; exact course resources: ${mapped.filter((x) => x.maps.some((item) => item.kind === "course")).length}`,
  );
}
console.log("Course map tests passed");
