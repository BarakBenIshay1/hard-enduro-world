import assert from "node:assert/strict";
import {
  toVerifiedRiderPhoto,
  riderPhotoSearchUrl,
  riderPhotoPriority,
  compactRiderPhotoCredit,
} from "../lib/riders/profile-image";

const media = {
  url: "https://example.com/rider.jpg",
  thumbnailUrl: "https://example.com/rider-small.jpg",
  sourcePageUrl: "https://example.com/source",
  creditText: "Photographer · CC BY 4.0",
  copyrightOwner: "Photographer",
  license: "https://creativecommons.org/licenses/by/4.0/",
};
assert.deepEqual(toVerifiedRiderPhoto(media), {
  url: media.url,
  thumbnailUrl: media.thumbnailUrl,
  sourceUrl: media.sourcePageUrl,
  credit: media.creditText,
  licenseUrl: media.license,
  kind: "race",
});
for (const invalid of [
  { url: "javascript:alert(1)" },
  { url: "http://example.com/a.jpg" },
  { url: "https://a:b@example.com/p.jpg" },
  { creditText: "" },
  { copyrightOwner: null },
  { sourcePageUrl: null },
]) {
  assert.equal(toVerifiedRiderPhoto({ ...media, ...invalid }), null);
}
assert.equal(
  toVerifiedRiderPhoto({ ...media, thumbnailUrl: "http://example.com/thumb.jpg" })
    ?.thumbnailUrl,
  null,
);
const search = new URL(riderPhotoSearchUrl("Alfredo Gómez"));
assert.equal(search.hostname, "www.google.com");
assert.equal(search.searchParams.get("tbm"), "isch");
assert.equal(search.searchParams.get("q"), '"Alfredo Gómez" hard enduro rider portrait');
const portrait = toVerifiedRiderPhoto({
  ...media,
  tags: ["rider-portrait"],
  creditText: "Photographer · CC BY 4.0 · resized and converted to WebP",
});
assert.equal(portrait?.kind, "portrait");
assert.equal(riderPhotoPriority(portrait), 3);
assert.equal(riderPhotoPriority(toVerifiedRiderPhoto(media)), 1);
assert.ok(portrait);
assert.deepEqual(compactRiderPhotoCredit(portrait), {
  attribution: "Photographer",
  licenseLabel: "CC BY 4.0",
  changes: "Resized / WebP",
});
console.log("Rider profile photo tests passed");
