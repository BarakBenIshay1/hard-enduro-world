import assert from "node:assert/strict";
import {
  championshipHtmlTargets,
  parseChampionshipHtml,
} from "@/jobs/connectors/results/championship-html-overall";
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

// Minimal HTML with the observed official heading, group label and column schema.
function officialTable(index: number, rows: string[][], label?: string) {
  const target = championshipHtmlTargets[index];
  return `<p>${target.sourceLabel}</p><h2>${target.heading}</h2>${label ? `<div class="group">${label}</div><div class="hidden md:block overflow-x-auto">` : ""}<table><thead><tr>${target.columns.map((col) => `<th>${col}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody></table>${label ? "</div>" : ""}`;
}
const abestone = officialTable(
  0,
  [
    [
      "1.",
      "304",
      "Manuel Lettenbichler",
      "KTM",
      "Red Bull KTM Factory Racing",
      "2:07:12.9",
      "",
    ],
    ["-", "311", "Martínez Eneko", "BETA", "Beta AG Racing Team", "DNS", ""],
  ],
  "Gold",
);
const abestoneRows = parseChampionshipHtml(abestone, championshipHtmlTargets[0]).rows;
assert.equal(abestoneRows.length, 2);
assert.equal(abestoneRows[0].className, "Gold");
assert.equal(abestoneRows[0].status, "UNKNOWN");
assert.equal(abestoneRows[1].status, "DNS");
assert.equal(abestoneRows[1].position, null);
assert.throws(
  () =>
    parseChampionshipHtml(
      abestone.replace(">Gold<", ">Silver<"),
      championshipHtmlTargets[0],
    ),
  /Gold/,
);
assert.throws(
  () =>
    parseChampionshipHtml(
      abestone.replace(">Bike<", ">Bicycle<"),
      championshipHtmlTargets[0],
    ),
  /columns/,
);
const sea = officialTable(2, [
  ["1.", "304", "Lettenbichler, Manuel", "Finish", "3:40:01,78", "-"],
]);
const seaRows = parseChampionshipHtml(sea, championshipHtmlTargets[2]).rows;
assert.equal(seaRows[0].riderName, "Manuel Lettenbichler");
assert.equal(seaRows[0].totalTimeText, "3:40:01.78");
assert.equal(seaRows[0].status, "FINISHED");
assert.throws(() => parseChampionshipHtml(sea, championshipHtmlTargets[1]), /Unexpected/);
console.log("Championship website classification parser tests passed.");

// A six-round table must remain evidence rather than an eight-round publication.
import {
  getReportedResultTeam,
  getReportedResultCountryCode,
} from "@/lib/results/reported-team";
import { parseStandingEvidence } from "@/jobs/connectors/standings/official-standings-monitor";
const standingFixture =
  "<h1>Final Standings</h1><p>Final 2026 standings</p><h2>FIM Hard Enduro World Championship</h2><table><thead><tr><th>Pos</th><th>#</th><th>Rider</th><th>Nation</th><th>Total</th><th>Round 1</th></tr><tr><th>P</th><th>S</th><th>M</th><th>Tot</th></tr></thead><tbody><tr><td>1</td><td>304</td><td>Rider</td><td>GER</td><td>28</td><td>3</td><td>5</td><td>20</td><td>28</td></tr></tbody></table>";
assert.equal(parseStandingEvidence(standingFixture).season, 2026);
assert.equal(parseStandingEvidence(standingFixture).rounds.length, 1);
assert.equal(parseStandingEvidence(standingFixture).rows[0].total, 28);
assert.throws(() =>
  parseStandingEvidence(standingFixture.replace("Nation", "Nationality")),
);
assert.throws(() =>
  parseStandingEvidence(standingFixture.replace("<td>28</td>", "<td>unknown</td>")),
);
console.log("Official standings evidence monitor tests passed.");

assert.equal(getReportedResultTeam({ Team: "Race Team" }), "Race Team");
assert.equal(
  getReportedResultTeam({ fields: ["Bib", "Team"], values: ["1", "Race Team"] }),
  "Race Team",
);
assert.equal(getReportedResultTeam({ coverage: "partial" }), null);

// Hixpania's second classification is not the race overall podium.
import {
  normalizeOfficialTimingRows,
  officialTimingTargets,
} from "@/jobs/connectors/results/official-raceresult-overall";
const timingFixture = {
  DataFields: [
    "BIB",
    'if([RANK2000]=1;elapsedtime();"")',
    'if([RANK2000]>0;[RANK2000.p];"-")',
    "[DisplayName]",
    "NATION.FLAG",
    'switch([TIME2000.TEXT]>1;[TIME2000.TEXT];1;"NOT STARTED")',
    "TIME2299",
  ],
  data: {
    result: {
      completed: [
        [
          "74",
          "",
          "1.",
          "74 - Román, Mario",
          "[img:/graphics/flags/ES.svg]",
          "2:11:18,43",
          "8:00,32",
        ],
      ],
      missing: [
        [
          "43",
          "",
          "-",
          "43 - Gomez, Eki",
          "[img:/graphics/flags/ES.svg]",
          "NOT STARTED",
          "",
        ],
      ],
    },
  },
};
const knight = officialTimingTargets.find((t) => t.format === "hixpania-caballeros")!;
const hixpano = officialTimingTargets.find((t) => t.format === "hixpania-hixpanos")!;
const knightRows = normalizeOfficialTimingRows(
  timingFixture,
  knight,
  "https://my.raceresult.com/430868/results",
);
assert.equal(knightRows.length, 2);
assert.equal(knightRows[0].position, 1);
assert.equal(knightRows[0].status, "FINISHED");
assert.equal(knightRows[0].totalTimeText, "2:11:18,43");
assert.equal(knightRows[1].status, "DNS");
assert.equal(knightRows[1].position, null);
assert.equal(knightRows[1].totalTimeText, null);
const hixpanoRows = normalizeOfficialTimingRows(
  timingFixture,
  hixpano,
  "https://my.raceresult.com/430868/results",
);
assert.equal(hixpanoRows[0].positionScope, "class");
assert.equal(hixpanoRows[0].className, "Hixpanos");
assert.equal(hixpanoRows[0].status, "UNKNOWN");
assert.notEqual(hixpanoRows[0].sourceId, knightRows[0].sourceId);
console.log("Hixpania timing classification separation tests passed.");

assert.equal(
  getReportedResultCountryCode({
    fields: ["NATION.FLAG"],
    values: ["[img:/graphics/flags/AD.svg]"],
  }),
  "AD",
);
assert.equal(getReportedResultCountryCode({ fields: ["country"], values: ["AD"] }), null);
