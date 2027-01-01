import assert from "node:assert/strict";
import { toVerifiedRiderPhoto, riderPhotoSearchUrl } from "../lib/riders/profile-image";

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
assert.equal(
  search.searchParams.get("q"),
  '"Alfredo Gómez" hard enduro motorcycle rider',
);
console.log("Rider profile photo tests passed");
