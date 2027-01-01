import assert from "node:assert/strict";
import { getRaceStatus, hasVerifiedStartTime } from "@/components/events/race-status";
import { official2027Calendar } from "@/data/verified/official-2027-calendar";
import {
  formatAnnouncedRoundDates,
  getUnlistedAnnouncedRounds,
} from "@/lib/announced-calendar";
import {
  championshipCalendarSourceId,
  championshipCalendarUrl,
  parseChampionshipCalendar,
} from "@/jobs/connectors/fim-calendar/championship-calendar";
import {
  getFimCalendarConfig,
  normalizeFimCalendarItems,
  runFimCalendarDryRun,
} from "@/jobs/connectors/fim-calendar";
import {
  createMemoryFimCalendarPersistenceRepository,
  persistFimCalendarReviewRun,
} from "@/jobs/connectors/fim-calendar/persistence";
import { validateConnectorReviewApplicationPolicy } from "@/lib/admin/connector-review-application";
import { readFileSync } from "node:fs";

const fixture =
  '<h1>The 2027 Calendar</h1><ol><li><div><span class="font-display">1</span><span><span class="font-display uppercase">Tong Hard Enduro</span><span class="tracking-widest">United Kingdom</span><span class="font-mono">17–18 April</span></span></div></li><li><a href="https://extremelagares.com/"><span class="font-display">2</span><span class="font-display uppercase">Extreme XL Lagares</span><span class="tracking-widest">Portugal</span><span class="font-mono">30 April – 2 May</span></a></li></ol>';
async function main() {
  const eventsPage = readFileSync("app/events/page.tsx", "utf8");
  assert.doesNotMatch(eventsPage, /<PageHero|<IndexHeroVisual/);
  assert.ok(
    eventsPage.indexOf("<EventsBrowser") < eventsPage.indexOf("<AnnouncedCalendar"),
    "Public race cards must precede supplemental announcements.",
  );
  const browser = readFileSync("components/events/events-browser.tsx", "utf8");
  assert.match(browser, /useState\(false\)/);
  assert.match(browser, /aria-controls="event-additional-filters"/);
  assert.match(browser, /hidden md:grid/);
  assert.match(browser, /label="Year"/);

  const race = {
    startDate: new Date("2027-04-17"),
    endDate: new Date("2027-04-18"),
    status: "SCHEDULED",
    liveStatus: "UPCOMING",
  };
  assert.equal(hasVerifiedStartTime(race.startDate), false);
  assert.equal(hasVerifiedStartTime(new Date("2027-04-17T09:30:00Z")), true);
  assert.equal(
    getRaceStatus(race, new Date("2027-04-18T13:00:00Z")).label,
    "Race Scheduled",
  );
  assert.equal(
    getRaceStatus({ ...race, liveStatus: "LIVE" }, new Date("2027-04-18T13:00:00Z"))
      .phase,
    "live-now",
  );
  assert.equal(
    getRaceStatus(race, new Date("2027-04-19T00:00:00Z")).phase,
    "race-completed",
  );
  const parsed = parseChampionshipCalendar(fixture);
  assert.equal(parsed.seasonYear, 2027);
  assert.equal(parsed.items[1].endDate, "2027-05-02");
  assert.equal(parsed.items[1].roundNumber, 2);
  assert.equal(parsed.items[0].officialUrl, championshipCalendarUrl);
  assert.throws(() => parseChampionshipCalendar(fixture.replace("Portugal", "Unknown")));
  assert.throws(() => parseChampionshipCalendar(fixture.replace("30 April", "31 April")));
  assert.throws(() =>
    parseChampionshipCalendar(fixture.replace(">2</span>", ">3</span>")),
  );
  assert.throws(() =>
    parseChampionshipCalendar(fixture.replace("The 2027 Calendar", "Old calendar")),
  );
  assert.equal(official2027Calendar.length, 9);
  const today = new Date("2026-12-31T12:00:00Z");
  assert.equal(getUnlistedAnnouncedRounds([], today)[0].eventName, "Tong Hard Enduro");
  assert.equal(
    getUnlistedAnnouncedRounds(
      [
        {
          name: "Tong Hard Enduro",
          slug: "tong-hard-enduro-2027",
          startDate: new Date("2027-04-17"),
        },
      ],
      today,
    )[0].roundNumber,
    2,
  );
  assert.equal(getUnlistedAnnouncedRounds([], new Date("2027-10-25")).length, 0);
  assert.match(formatAnnouncedRoundDates(official2027Calendar[1]), /Apr.*May/);
  if (process.argv[2]) {
    const real = parseChampionshipCalendar(readFileSync(process.argv[2], "utf8"));
    assert.deepEqual(
      real.items.map(
        ({ eventName, roundNumber, startDate, endDate, country, officialUrl }) => ({
          eventName,
          roundNumber,
          startDate,
          endDate,
          country,
          officialUrl,
        }),
      ),
      official2027Calendar.map(
        ({ eventName, roundNumber, startDate, endDate, country, officialUrl }) => ({
          eventName,
          roundNumber,
          startDate,
          endDate,
          country,
          officialUrl,
        }),
      ),
    );
  }
  const { config } = getFimCalendarConfig({
    sourceId: championshipCalendarSourceId,
    seasonYear: 2027,
  });
  assert.ok(config);
  const repository = createMemoryFimCalendarPersistenceRepository();
  const stage = async (html: string) => {
    const { items } = parseChampionshipCalendar(html);
    const report = await runFimCalendarDryRun({
      rawItems: items,
      seasonYear: 2027,
      sourceId: championshipCalendarSourceId,
      currentEvents: [],
      coverageMode: "partial-season",
    });
    return persistFimCalendarReviewRun({
      repository,
      input: {
        report,
        normalizedCandidates: normalizeFimCalendarItems(items, config),
        startedAt: today,
        finishedAt: today,
      },
    });
  };
  const first = await stage(fixture);
  assert.equal(first.reviewItemsCreated.length, 2);
  assert.equal(first.publicEventsUpdated, 0);
  assert.equal((await stage(fixture)).snapshotReused, true);
  const changed = await stage(fixture.replace("17–18 April", "18–19 April"));
  assert.equal(changed.reviewItemsCreated.length, 1);
  assert.equal(changed.reviewItemsSuperseded.length, 1);
  assert.equal(
    repository.reviewItems.filter((i) => i.reviewStatus === "PENDING").length,
    2,
  );
  const proposal = changed.reviewItemsCreated[0];
  const policy = {
    suggestedAction: proposal.suggestedAction,
    applicationStatus: "NOT_APPLIED" as const,
    proposedValues: proposal.proposedValues as Record<string, unknown>,
    changedFields: proposal.changedFields,
  };
  assert.equal(
    validateConnectorReviewApplicationPolicy({ ...policy, reviewStatus: "PENDING" }).ok,
    false,
  );
  assert.equal(
    validateConnectorReviewApplicationPolicy({ ...policy, reviewStatus: "APPROVED" }).ok,
    true,
  );
  console.log(
    "Championship calendar parser, public fallback, deduplication and review policy passed.",
  );
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
