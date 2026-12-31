import assert from "node:assert/strict";
import { historicalClassifications } from "@/data/verified/fim-historical-results";
import { officialStandingArchive } from "@/data/verified/official-standing-archive";
import { getHistoricalResultInputs } from "@/jobs/connectors/results/fim-historical-overall";
import { officialReviewTargets } from "@/jobs/automation/official-review-ingestion";
import { isAuthorizedCron } from "@/jobs/automation/cron-auth";
import { validateMediaRights } from "@/lib/admin/media-rights";
import { overlayPublishedStandings } from "@/db/standings";
import config from "@/vercel.json";

const inputs = getHistoricalResultInputs();
const rows = inputs.flatMap((input) => input.rows);
assert.equal(inputs.length, 11);
assert.equal(rows.length, 87);
assert.equal(new Set(rows.map((row) => row.sourceRowId)).size, rows.length);
for (const input of inputs) {
  assert.equal(input.config.inputType, "local-official-fixture");
  input.rows.forEach((row, i) => {
    assert.equal(row.position, i + 1);
    assert.equal(row.officialSourceUrl, input.config.sourceUrl);
    assert.equal(row.officialRawRow.coverage, "partial");
    assert.equal(row.team, null);
  });
}
assert.equal(
  historicalClassifications.find((x) => x.slug === "red-bull-romaniacs-2023")?.rows[2][2],
  null,
);
assert.ok(rows.some((row) => row.status === "UNKNOWN"));
assert.equal(officialStandingArchive.length, 6);
assert.equal(
  officialStandingArchive.find((season) => season.year === 2026)?.provisional,
  true,
);
assert.equal(new Set(officialReviewTargets).size, officialReviewTargets.length);
assert.deepEqual(
  config.crons.map((cron) => cron.path.split("/").at(-1)).sort(),
  [...officialReviewTargets].sort(),
);
const secret = "abcdefghijklmnopqrstuvwxyz012345";
assert.equal(isAuthorizedCron("Bearer " + secret, secret), true);
assert.equal(isAuthorizedCron("Bearer incorrect", secret), false);
assert.equal(isAuthorizedCron(null, undefined), false);
assert.equal(isAuthorizedCron("Bearer short", "short"), false);
const approval = {
  status: "LICENSED",
  type: "IMAGE" as const,
  mediaUrl: "https://upload.wikimedia.org/image.jpg",
  evidence: "CC BY-SA 4.0",
  credit: "Photographer",
  owner: "Photographer",
  confirmed: true,
};
assert.deepEqual(validateMediaRights(approval), { status: "LICENSED" });
assert.equal(validateMediaRights({ ...approval, confirmed: false }), null);
assert.equal(validateMediaRights({ ...approval, evidence: " " }), null);
assert.equal(validateMediaRights({ ...approval, mediaUrl: "javascript:alert(1)" }), null);
assert.equal(validateMediaRights({ ...approval, status: "EMBED_ONLY" }), null);
assert.equal(
  validateMediaRights({
    ...approval,
    status: "EMBED_ONLY",
    type: "YOUTUBE",
    mediaUrl: "https://youtube.com/@official",
  }),
  null,
);
assert.deepEqual(
  validateMediaRights({
    ...approval,
    status: "EMBED_ONLY",
    type: "YOUTUBE",
    mediaUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  }),
  { status: "EMBED_ONLY" },
);
const raw = {
  id: "standing-1",
  position: 1,
  points: 999,
  wins: 10,
  podiums: 10,
  starts: 10,
  dnfs: 0,
};
assert.deepEqual(overlayPublishedStandings([raw], new Map()), []);
const published = {
  standingId: raw.id,
  seasonId: "s",
  seasonName: "2026",
  className: null,
  position: 2,
  points: 50,
  wins: 1,
  podiums: 2,
  starts: 3,
  dnfs: 1,
  riderName: "Rider",
  riderSlug: "rider",
  country: "Country",
  countryCode: "TBC",
  team: "Team",
  manufacturer: "Brand",
  motorcycle: "Bike",
};
assert.equal(
  overlayPublishedStandings([raw], new Map([[raw.id, published]]))[0].points,
  50,
);
console.log(
  "Official ingestion, archival evidence, media rights, cron authorization, and publication isolation tests passed.",
);
