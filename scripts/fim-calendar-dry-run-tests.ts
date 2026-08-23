import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Prisma } from "@prisma/client";
import { compareFimCalendarCandidates } from "@/jobs/connectors/fim-calendar/compare";
import { normalizeFimCalendarItems } from "@/jobs/connectors/fim-calendar/normalize";
import { getFimCalendarConfig } from "@/jobs/connectors/fim-calendar/config";
import { fetchFimCalendarOfficialSource } from "@/jobs/connectors/fim-calendar/fetcher";
import { parseFimCalendarPayload } from "@/jobs/connectors/fim-calendar/parser";
import { runFimCalendarDryRun } from "@/jobs/connectors/fim-calendar";
import {
  decideConnectorReviewItemWithRepository,
  type ConnectorReviewDecisionAudit,
  type ConnectorReviewDecisionRecord,
  type ConnectorReviewDecisionRepository,
} from "@/lib/admin/connector-review-decisions";
import { validateConnectorReviewApplicationPolicy } from "@/lib/admin/connector-review-application";
import {
  createMemoryFimCalendarPersistenceRepository,
  createNoPersistenceResult,
  createPrismaFimCalendarPersistenceRepository,
  createStableChecksum,
  persistFimCalendarReviewRun,
  stableStringify,
} from "@/jobs/connectors/fim-calendar/persistence";
import type {
  FimCalendarDryRunReport,
  FimCalendarCurrentEvent,
  RawFimCalendarItem,
} from "@/jobs/connectors/fim-calendar";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

const configResult = getFimCalendarConfig();
if (!configResult.config) {
  throw new Error("FIM calendar config should be available for tests.");
}
const config = configResult.config;

const baseEvent: FimCalendarCurrentEvent = {
  id: "event-erzberg",
  slug: "erzbergrodeo-2026",
  name: "Erzbergrodeo 2026",
  seasonYear: 2026,
  country: "Austria",
  countryCode: "AT",
  location: "Eisenerz",
  venue: "Erzberg",
  startDate: "2026-06-04T09:30:00.000Z",
  endDate: "2026-06-07T17:00:00.000Z",
  status: "COMPLETED",
  officialUrl: "https://www.redbullerzbergrodeo.com",
};

async function main() {
  await test("Erzbergrodeo alias matching", () => {
    const rows = compare(
      [baseEvent],
      [
        {
          eventName: "Red Bull Erzbergrodeo 2026",
          seasonYear: 2026,
          country: "Austria",
          countryCode: "AT",
          location: "Eisenerz",
          startDate: "2026-06-04",
          endDate: "2026-06-07",
          status: "Race Completed",
          officialUrl: "https://www.redbullerzbergrodeo.com",
        },
      ],
    );

    assert.equal(rows[0]?.changeType, "existing-event-unchanged");
    assert.equal(rows[0]?.matchingStrategy, "explicit-alias");
  });

  await test("Romaniacs exact slug matching", () => {
    const rows = compare(
      [
        {
          ...baseEvent,
          id: "event-romaniacs",
          slug: "red-bull-romaniacs-2026",
          name: "Red Bull Romaniacs",
          country: "Romania",
          countryCode: "RO",
          location: "Sibiu",
          startDate: "2026-07-21T00:00:00.000Z",
          endDate: "2026-07-25T00:00:00.000Z",
          status: "SCHEDULED",
          officialUrl: "https://www.redbullromaniacs.com",
        },
      ],
      [
        {
          eventName: "Red Bull Romaniacs",
          seasonYear: 2026,
          country: "Romania",
          countryCode: "RO",
          location: "Sibiu",
          startDate: "2026-07-21",
          endDate: "2026-07-25",
          status: "scheduled",
          officialUrl: "https://www.redbullromaniacs.com",
        },
      ],
    );

    assert.equal(rows[0]?.changeType, "existing-event-unchanged");
    assert.equal(rows[0]?.matchingStrategy, "explicit-alias");
  });

  await test("sponsor-name normalization and season-year removal", () => {
    const rows = compare(
      [
        {
          ...baseEvent,
          slug: "hixpania-hard-enduro-2026",
          name: "Hixpania Hard Enduro 2026",
        },
      ],
      [
        {
          eventName: "Red Bull Hixpania Hard Enduro",
          seasonYear: 2026,
          country: "Spain",
          countryCode: "ES",
          location: "Aguilar de Campoo",
          startDate: "2026-10-01",
          status: "scheduled",
        },
      ],
    );

    assert.equal(rows[0]?.matchingStrategy, "sponsorless-name-season");
  });

  await test("country aliases do not create no-op country proposals", () => {
    const rows = compare(
      [
        {
          ...baseEvent,
          id: "event-sea-to-sky",
          slug: "sea-to-sky-2026",
          name: "Sea to Sky 2026",
          country: "Turkey",
          countryCode: "TR",
          location: "Kemer",
          startDate: "2026-10-08T00:00:00.000Z",
          endDate: "2026-10-10T00:00:00.000Z",
          status: "SCHEDULED",
          officialUrl:
            "https://www.fim-moto.com/en/calendars/view/fim-hard-enduro-world-championship-tuerkiye-sea2sky-26594",
        },
      ],
      [
        {
          eventName: "Sea2Sky",
          seasonYear: 2026,
          country: "Türkiye",
          countryCode: "TUR",
          location: "Kemer",
          startDate: "2026-10-08",
          endDate: "2026-10-10",
          status: "scheduled",
          officialUrl:
            "https://www.fim-moto.com/en/calendars/view/fim-hard-enduro-world-championship-tuerkiye-sea2sky-26594",
        },
      ],
    );

    assert.equal(rows[0]?.changeType, "existing-event-unchanged");
    assert.equal(rows[0]?.matchingStrategy, "explicit-alias");
  });

  await test("normalization keeps official unknown location empty and maps FIM country codes", () => {
    const candidates = normalizeFimCalendarItems(
      [
        {
          sourceEventId: "fim-tba",
          eventName: "Sea2Sky",
          seasonYear: 2026,
          country: "Türkiye",
          countryCode: "TUR",
          location: "TBA",
          venue: "To be announced",
          startDate: "2026-10-08",
          endDate: "2026-10-10",
          status: "Coming Soon",
          officialUrl:
            "https://www.fim-moto.com/en/calendars/view/fim-hard-enduro-world-championship-tuerkiye-sea2sky",
        },
      ],
      config,
    );

    assert.equal(candidates[0]?.countryCode, "TR");
    assert.equal(candidates[0]?.location, null);
    assert.equal(candidates[0]?.venue, null);
  });

  await test("recurring aliases match historical event names without creating duplicates", () => {
    const rows = compare(
      [
        {
          ...baseEvent,
          id: "event-sea-to-sky-2025",
          slug: "sea-to-sky-2025",
          name: "Sea to Sky 2025",
          seasonYear: 2025,
          country: "Turkey",
          countryCode: "TR",
          location: "Kemer",
          venue: "Kemer",
          startDate: "2025-10-09T00:00:00.000Z",
          endDate: "2025-10-11T00:00:00.000Z",
          officialUrl: null,
        },
        {
          ...baseEvent,
          id: "event-hixpania-2025",
          slug: "hixpania-hard-enduro-2025",
          name: "Hixpania Hard Enduro 2025",
          seasonYear: 2025,
          country: "Spain",
          countryCode: "ES",
          location: "Aguilar de Campoo",
          venue: "Aguilar de Campoo",
          startDate: "2025-09-20T00:00:00.000Z",
          endDate: "2025-09-20T00:00:00.000Z",
          officialUrl: null,
        },
      ],
      [
        {
          eventName: "Sea2Sky",
          seasonYear: 2025,
          country: "Türkiye",
          countryCode: "TUR",
          startDate: "2025-10-09",
          endDate: "2025-10-11",
          officialUrl: "https://www.fim-moto.com/en/calendars/view/sea2sky",
        },
        {
          eventName: "Hixpania",
          seasonYear: 2025,
          country: "Spain",
          countryCode: "ESP",
          startDate: "2025-09-20",
          endDate: "2025-09-20",
          officialUrl: "https://www.fim-moto.com/en/calendars/view/hixpania",
        },
      ],
    );

    assert.equal(rows[0]?.matchingStrategy, "explicit-alias");
    assert.notEqual(rows[0]?.changeType, "new-event-found");
    assert.equal(rows[1]?.matchingStrategy, "explicit-alias");
    assert.notEqual(rows[1]?.changeType, "new-event-found");
  });

  await test("official venue-only differences create a review proposal", () => {
    const rows = compare(
      [
        {
          ...baseEvent,
          id: "event-hixpania",
          slug: "hixpania-hard-enduro-2026",
          name: "Hixpania Hard Enduro 2026",
          country: "Spain",
          countryCode: "ES",
          location: "Aguilar de Campoo",
          venue: "Campoo lake and medieval old town",
          startDate: "2026-10-23T00:00:00.000Z",
          endDate: "2026-10-25T00:00:00.000Z",
          status: "SCHEDULED",
          officialUrl:
            "https://www.fim-moto.com/en/calendars/view/fim-hard-enduro-world-championship-spain-espagne-hixpania-26591",
        },
      ],
      [
        {
          eventName: "Hixpania",
          seasonYear: 2026,
          country: "Spain",
          countryCode: "ESP",
          location: "Aguilar de Campoo",
          venue: "Aguilar de Campoo",
          startDate: "2026-10-23",
          endDate: "2026-10-25",
          status: "scheduled",
          officialUrl:
            "https://www.fim-moto.com/en/calendars/view/fim-hard-enduro-world-championship-spain-espagne-hixpania-26591",
        },
      ],
    );

    assert.equal(rows[0]?.changeType, "location-changed");
    assert.deepEqual(rows[0]?.currentValue?.venue, "Campoo lake and medieval old town");
    assert.deepEqual(rows[0]?.proposedValue?.venue, "Aguilar de Campoo");
  });

  await test("partial-season input suppresses unrelated missing-source warnings", () => {
    const rows = compare(
      [
        baseEvent,
        {
          ...baseEvent,
          id: "event-other",
          slug: "other-event-2026",
          name: "Other Event",
        },
      ],
      [
        {
          eventName: "Red Bull Erzbergrodeo",
          seasonYear: 2026,
          startDate: "2026-06-04",
          status: "completed",
        },
      ],
      "partial-season",
    );

    assert.equal(
      rows.some((row) => row.changeType === "missing-from-source"),
      false,
    );
    assert.equal(
      rows.some((row) => row.changeType === "not-evaluated-partial-input"),
      true,
    );
  });

  await test("date-only comparison ignores time-of-day defaults", () => {
    const rows = compare(
      [baseEvent],
      [
        {
          eventName: "Erzbergrodeo 2026",
          seasonYear: 2026,
          startDate: "2026-06-04",
          endDate: "2026-06-07",
          status: "completed",
        },
      ],
    );

    assert.equal(
      rows.some((row) => row.changeType === "date-changed"),
      false,
    );
    assert.equal(
      rows.some((row) => row.changeType === "time-changed"),
      false,
    );
  });

  await test("equivalent status mapping", () => {
    const rows = compare(
      [{ ...baseEvent, status: "SCHEDULED" }],
      [
        {
          eventName: "Erzbergrodeo 2026",
          seasonYear: 2026,
          startDate: "2026-06-04",
          status: "Coming Soon",
        },
      ],
    );

    assert.equal(
      rows.some((row) => row.changeType === "status-changed"),
      false,
    );
  });

  await test("ambiguous event protection", () => {
    const rows = compare(
      [
        baseEvent,
        { ...baseEvent, id: "event-erzberg-copy", slug: "copy-erzbergrodeo-2026" },
      ],
      [
        {
          eventName: "Erzbergrodeo",
          seasonYear: 2026,
          startDate: "2026-06-04",
        },
      ],
    );

    assert.equal(rows[0]?.changeType, "ambiguous-match-requires-review");
  });

  await test("official HTML fixture parses event metadata without network", () => {
    const fixture = readFileSync(
      path.join(
        projectRoot,
        "jobs/connectors/fim-calendar/fixtures/official-calendar-snapshot.html",
      ),
      "utf8",
    );
    const payload = parseFimCalendarPayload(fixture);

    assert.equal(payload.inputSourceType, "local-html");
    assert.equal(payload.items.length, 1);
    assert.equal(payload.items[0]?.sourceEventId, "fim-fixture-red-bull-romaniacs-2026");
    assert.equal(payload.items[0]?.eventName, "Red Bull Romaniacs");
    assert.equal(payload.items[0]?.country, "Romania");
    assert.equal(payload.items[0]?.location, "Sibiu");
    assert.equal(payload.items[0]?.venue, "Sibiu");
    assert.equal(payload.items[0]?.officialUrl, "https://www.redbullromaniacs.com");
  });

  await test("real FIM calendar fragment parses and rejects non-championship rows", () => {
    const fixture = readFileSync(
      path.join(
        projectRoot,
        "jobs/connectors/fim-calendar/fixtures/fim-calendar-2026-fragment.html",
      ),
      "utf8",
    );
    const payload = parseFimCalendarPayload(fixture);

    assert.equal(payload.diagnostics.parserSelected, "fim-solr-calendar-html");
    assert.equal(payload.diagnostics.rawRecordsDetected, 3);
    assert.equal(payload.diagnostics.usableEventsParsed, 2);
    assert.equal(payload.diagnostics.recordsRejected, 1);
    assert.equal(payload.items[0]?.sourceEventId, "94054");
    assert.equal(payload.items[0]?.eventName, "Alestrem");
    assert.equal(payload.items[0]?.country, "France");
    assert.equal(payload.items[0]?.countryCode, "FRA");
    assert.equal(payload.items[0]?.location, "Alès");
    assert.equal(payload.items[0]?.status, "Race Completed");
    assert.equal(payload.items[1]?.eventName, "Hixpania");
    assert.equal(payload.items[1]?.status, "Coming Soon");
  });

  await test("season filtering keeps only requested official candidates", () => {
    const fixture = readFileSync(
      path.join(
        projectRoot,
        "jobs/connectors/fim-calendar/fixtures/fim-calendar-2026-fragment.html",
      ),
      "utf8",
    );
    const payload = parseFimCalendarPayload(fixture);
    const candidates = normalizeFimCalendarItems(payload.items, config);

    assert.equal(
      candidates.filter((candidate) => candidate.seasonYear === 2026).length,
      2,
    );
    assert.equal(
      candidates.filter((candidate) => candidate.seasonYear === 2025).length,
      0,
    );
  });

  await test("official fetch with empty usable data fails closed", async () => {
    const report = await runFimCalendarDryRun({
      rawContent: "<html><body>No calendar table</body></html>",
      currentEvents: [],
      seasonYear: 2026,
      coverageMode: "full-season",
      inputSourceType: "official-fetch",
      inputDiagnostics: {
        requestedOfficialUrl:
          "https://www.fim-moto.com/en/sports/view/fim-hard-enduro-world-championship-5410",
        finalResponseUrl:
          "https://www.fim-moto.com/en/sports/view/fim-hard-enduro-world-championship-5410",
        httpStatus: 200,
        contentType: "text/html",
        responseSizeBytes: 43,
        fallbackUsed: false,
        fetchStatus: "official-fetch-success",
      },
    });

    assert.equal(report.metadata.inputSourceType, "official-fetch");
    assert.equal(report.metadata.diagnostics.fetchStatus, "official-fetch-incomplete");
    assert.equal(report.metadata.diagnostics.usableEventsParsed, 0);
    assert.equal(report.summary.errors.length > 0, true);
  });

  await test("local fallback is labeled separately from official fetch", async () => {
    const report = await runFimCalendarDryRun({
      rawItems: [
        {
          eventName: "Red Bull Erzbergrodeo",
          seasonYear: 2026,
          startDate: "2026-06-04",
        },
      ],
      currentEvents: [],
      seasonYear: 2026,
      coverageMode: "partial-season",
      inputDiagnostics: {
        fallbackUsed: true,
        fetchStatus: "fallback-local-json",
      },
    });

    assert.equal(report.metadata.diagnostics.fallbackUsed, true);
    assert.equal(report.metadata.diagnostics.fetchStatus, "fallback-local-json");
  });

  await test("official fetch discovers FIM calendar endpoint and follows redirects", async () => {
    const fixture = readFileSync(
      path.join(
        projectRoot,
        "jobs/connectors/fim-calendar/fixtures/fim-calendar-2026-fragment.html",
      ),
      "utf8",
    );
    const calls: string[] = [];
    const fetchImpl: typeof fetch = async (url) => {
      calls.push(String(url));
      if (calls.length === 1) {
        return createResponse(
          `<a id="championship-calendar" data-url="https://www.fim-moto.com/en/calendars?tx_solr%5Bfilter%5D%5Btimeless%5D=timeless%3A521&amp;tx_solr%5Bfilter%5D%5Byear%5D=year%3A2023&amp;tx_solr%5Bview%5D=event&amp;type=1767885145">Calendar</a>`,
          "https://www.fim-moto.com/en/sports/view/fim-hard-enduro-world-championship-5410",
        );
      }

      return createResponse(fixture, String(url));
    };

    const result = await fetchFimCalendarOfficialSource({
      url: "https://www.fim-moto.com/en/sports/view/fim-hard-enduro-world-championship-5410",
      seasonYear: 2026,
      fetchImpl,
      retries: 0,
    });

    assert.equal(result.ok, true);
    assert.equal(calls.length, 2);
    assert.equal(calls[1]?.includes("year%3A2026"), true);
    assert.equal(result.ok ? result.endpointDiscovered : false, true);
  });

  await test("stable payload hashing ignores object insertion order", () => {
    assert.equal(stableStringify({ b: 2, a: 1 }), stableStringify({ a: 1, b: 2 }));
    assert.equal(
      createStableChecksum({ b: 2, a: 1 }),
      createStableChecksum({ a: 1, b: 2 }),
    );
  });

  await test("snapshot creation and review item creation are internal only", async () => {
    const repository = createMemoryFimCalendarPersistenceRepository();
    const result = await persistFimCalendarReviewRun({
      repository,
      input: createPersistenceInput(
        createReportWithRows([newEventRow("Alestrem", "94054")]),
      ),
    });

    assert.equal(result.performed, true);
    assert.equal(result.snapshotCreated, true);
    assert.equal(repository.snapshots.length, 1);
    assert.equal(result.reviewItemsCreated.length, 1);
    assert.equal(result.reviewItemsCreated[0]?.reviewStatus, "PENDING");
    assert.equal(result.publicEventsUpdated, 0);
  });

  await test("duplicate snapshot reuses existing snapshot and avoids duplicate reviews", async () => {
    const repository = createMemoryFimCalendarPersistenceRepository();
    const input = createPersistenceInput(
      createReportWithRows([newEventRow("Alestrem", "94054")]),
    );

    const first = await persistFimCalendarReviewRun({ repository, input });
    const second = await persistFimCalendarReviewRun({ repository, input });

    assert.equal(first.snapshotCreated, true);
    assert.equal(second.snapshotReused, true);
    assert.equal(second.duplicateSnapshotDetected, true);
    assert.equal(repository.snapshots.length, 1);
    assert.equal(repository.reviewItems.length, 1);
  });

  await test("different payload creates a new snapshot", async () => {
    const repository = createMemoryFimCalendarPersistenceRepository();

    await persistFimCalendarReviewRun({
      repository,
      input: createPersistenceInput(
        createReportWithRows([newEventRow("Alestrem", "94054")]),
      ),
    });
    const second = await persistFimCalendarReviewRun({
      repository,
      input: createPersistenceInput(
        createReportWithRows([newEventRow("Hixpania", "94049")]),
        [normalizedCandidate("Hixpania", "94049")],
      ),
    });

    assert.equal(second.snapshotCreated, true);
    assert.equal(repository.snapshots.length, 2);
  });

  await test("changed matching interpretation creates a new snapshot and supersedes obsolete pending proposals", async () => {
    const repository = createMemoryFimCalendarPersistenceRepository();
    const normalized = [normalizedCandidate("Abestone", "94053")];

    await persistFimCalendarReviewRun({
      repository,
      input: createPersistenceInput(
        createReportWithRows([newEventRow("Abestone", "94053")]),
        normalized,
      ),
    });
    const second = await persistFimCalendarReviewRun({
      repository,
      input: createPersistenceInput(
        createReportWithRows([updateEventRow("Abestone", "94053", "event-abestone")]),
        normalized,
      ),
    });

    assert.equal(second.snapshotCreated, true);
    assert.equal(second.reviewItemsSuperseded.length, 1);
    assert.equal(second.reviewItemsCreated.length, 1);
    assert.equal(repository.snapshots.length, 2);
    assert.equal(repository.reviewItems[0]?.reviewStatus, "SUPERSEDED");
    assert.equal(repository.reviewItems[1]?.suggestedAction, "UPDATE_EVENT");
  });

  await test("same-snapshot field proposals for one event are retained together", async () => {
    const repository = createMemoryFimCalendarPersistenceRepository();
    const officialUrl = updateEventRow("Abestone", "94053", "event-abestone");
    const dates = updateEventRow("Abestone", "94053", "event-abestone");
    dates.changeType = "date-changed";

    const result = await persistFimCalendarReviewRun({
      repository,
      input: createPersistenceInput(createReportWithRows([officialUrl, dates]), [
        normalizedCandidate("Abestone", "94053"),
      ]),
    });

    assert.equal(result.reviewItemsCreated.length, 2);
    assert.equal(result.reviewItemsSuperseded.length, 0);
    assert.equal(
      repository.reviewItems.filter((item) => item.reviewStatus === "PENDING").length,
      2,
    );
  });

  await test("obsolete pending proposal is superseded when latest source state is unchanged", async () => {
    const repository = createMemoryFimCalendarPersistenceRepository();
    const countryChange = updateEventRow("Sea2Sky", "94052", "event-sea-to-sky");
    countryChange.changeType = "country-changed";
    countryChange.currentValue = {
      ...countryChange.currentValue,
      country: "Turkey",
      countryCode: "TR",
    };
    countryChange.proposedValue = {
      ...countryChange.proposedValue,
      country: "Türkiye",
      countryCode: "TUR",
    };

    await persistFimCalendarReviewRun({
      repository,
      input: createPersistenceInput(createReportWithRows([countryChange]), [
        normalizedCandidate("Sea2Sky", "94052"),
      ]),
    });

    const unchanged = {
      ...countryChange,
      changeType: "existing-event-unchanged" as const,
    };
    const second = await persistFimCalendarReviewRun({
      repository,
      input: createPersistenceInput(createReportWithRows([unchanged]), [
        { ...normalizedCandidate("Sea2Sky", "94052"), country: "Türkiye" },
      ]),
    });

    assert.equal(second.reviewItemsSuperseded.length, 1);
    assert.equal(repository.reviewItems[0]?.reviewStatus, "SUPERSEDED");
    assert.equal(
      repository.reviewItems.filter((item) => item.reviewStatus === "PENDING").length,
      0,
    );
  });

  await test("same pending proposed change is reused across new snapshot", async () => {
    const repository = createMemoryFimCalendarPersistenceRepository();

    await persistFimCalendarReviewRun({
      repository,
      input: createPersistenceInput(
        createReportWithRows([newEventRow("Alestrem", "94054")]),
      ),
    });
    const second = await persistFimCalendarReviewRun({
      repository,
      input: createPersistenceInput(
        createReportWithRows([newEventRow("Alestrem", "94054")]),
        [{ ...normalizedCandidate("Alestrem", "94054"), location: "Ales" }],
      ),
    });

    assert.equal(second.reviewItemsReused.length, 1);
    assert.equal(repository.reviewItems.length, 1);
  });

  await test("persisted FIM review proposals retain source id for Event SourceLink apply", async () => {
    const repository = createMemoryFimCalendarPersistenceRepository();
    const row = updateEventRow("Alestrem", "94054", "event-alestrem");

    await persistFimCalendarReviewRun({
      repository,
      input: createPersistenceInput(createReportWithRows([row]), [
        normalizedCandidate("Alestrem", "94054"),
      ]),
    });

    const proposedValues = repository.reviewItems[0]?.proposedValues as
      | Prisma.JsonObject
      | undefined;

    assert.equal(proposedValues?.sourceId, "fim-hard-enduro-world-championship");
  });

  await test("materially different pending proposal supersedes previous pending item", async () => {
    const repository = createMemoryFimCalendarPersistenceRepository();

    await persistFimCalendarReviewRun({
      repository,
      input: createPersistenceInput(
        createReportWithRows([newEventRow("Alestrem", "94054")]),
      ),
    });
    const changed = newEventRow("Alestrem", "94054");
    changed.proposedValue = { ...changed.proposedValue, location: "New Venue" };
    const second = await persistFimCalendarReviewRun({
      repository,
      input: createPersistenceInput(createReportWithRows([changed]), [
        { ...normalizedCandidate("Alestrem", "94054"), location: "New Venue" },
      ]),
    });

    assert.equal(second.reviewItemsSuperseded.length, 1);
    assert.equal(second.reviewItemsCreated.length, 1);
    assert.equal(repository.reviewItems[0]?.reviewStatus, "SUPERSEDED");
    assert.equal(repository.reviewItems[1]?.reviewStatus, "PENDING");
  });

  await test("approved and rejected review items are not reopened automatically", async () => {
    const repository = createMemoryFimCalendarPersistenceRepository();
    await persistFimCalendarReviewRun({
      repository,
      input: createPersistenceInput(
        createReportWithRows([newEventRow("Alestrem", "94054")]),
      ),
    });
    repository.reviewItems[0]!.reviewStatus = "APPROVED";

    const second = await persistFimCalendarReviewRun({
      repository,
      input: createPersistenceInput(
        createReportWithRows([newEventRow("Alestrem", "94054")]),
        [{ ...normalizedCandidate("Alestrem", "94054"), location: "Ales" }],
      ),
    });
    repository.reviewItems[1]!.reviewStatus = "REJECTED";
    const third = await persistFimCalendarReviewRun({
      repository,
      input: createPersistenceInput(
        createReportWithRows([newEventRow("Alestrem", "94054")]),
        [{ ...normalizedCandidate("Alestrem", "94054"), location: "Ales-2" }],
      ),
    });

    assert.equal(second.reviewItemsCreated.length, 1);
    assert.equal(third.reviewItemsCreated.length, 1);
    assert.equal(repository.reviewItems[0]?.reviewStatus, "APPROVED");
    assert.equal(repository.reviewItems[1]?.reviewStatus, "REJECTED");
  });

  await test("unchanged and ignored rows do not create review items", async () => {
    const repository = createMemoryFimCalendarPersistenceRepository();
    const result = await persistFimCalendarReviewRun({
      repository,
      input: createPersistenceInput(
        createReportWithRows([
          {
            ...newEventRow("Alestrem", "94054"),
            changeType: "existing-event-unchanged",
            severity: "info",
          },
          {
            ...newEventRow("Partial input", "partial"),
            changeType: "not-evaluated-partial-input",
            severity: "info",
          },
        ]),
      ),
    });

    assert.equal(result.reviewItemsCreated.length, 0);
  });

  await test("transaction rollback stores nothing", async () => {
    const repository = createMemoryFimCalendarPersistenceRepository({
      failOnCommit: true,
    });
    await assert.rejects(() =>
      persistFimCalendarReviewRun({
        repository,
        input: createPersistenceInput(
          createReportWithRows([newEventRow("Alestrem", "94054")]),
        ),
      }),
    );

    assert.equal(repository.snapshots.length, 0);
    assert.equal(repository.reviewItems.length, 0);
  });

  await test("Prisma repository reuses the same transaction client without nesting", async () => {
    let rootTransactions = 0;
    let nestedTransactions = 0;
    const txClient = createFakePrismaClient({
      onNestedTransaction: () => {
        nestedTransactions += 1;
        throw new Error("Nested transaction should not be opened.");
      },
    });
    const rootClient = {
      ...createFakePrismaClient(),
      $transaction: async (callback: (client: typeof txClient) => Promise<unknown>) => {
        rootTransactions += 1;
        return callback(txClient);
      },
    };
    const repository = createPrismaFimCalendarPersistenceRepository(rootClient as never);

    const result = await persistFimCalendarReviewRun({
      repository,
      input: createPersistenceInput(
        createReportWithRows([newEventRow("Alestrem", "94054")]),
      ),
    });

    assert.equal(result.performed, true);
    assert.equal(result.reviewItemsCreated.length, 1);
    assert.equal(rootTransactions, 1);
    assert.equal(nestedTransactions, 0);
  });

  await test("default no-persistence behavior is explicit in report metadata", () => {
    const result = createNoPersistenceResult(false);

    assert.equal(result.requested, false);
    assert.equal(result.performed, false);
    assert.equal(result.publicEventsUpdated, 0);
  });

  await test("admin review approval records decision metadata and audit only", async () => {
    const repository = createMemoryDecisionRepository();
    const result = await decideConnectorReviewItemWithRepository(repository, {
      reviewItemId: "review-1",
      expectedStatus: "PENDING",
      expectedVersion: 1,
      decision: "APPROVED",
      actor: testActor,
      note: "Source reviewed.",
    });

    assert.equal(result.ok, true);
    assert.equal(repository.items[0]?.reviewStatus, "APPROVED");
    assert.equal(repository.items[0]?.decidedByUserId, testActor.id);
    assert.equal(repository.items[0]?.version, 2);
    assert.equal(repository.audit.length, 1);
    assert.equal(repository.publicEventWrites, 0);
  });

  await test("admin review rejection requires a reason", async () => {
    const repository = createMemoryDecisionRepository();
    const result = await decideConnectorReviewItemWithRepository(repository, {
      reviewItemId: "review-1",
      expectedStatus: "PENDING",
      expectedVersion: 1,
      decision: "REJECTED",
      actor: testActor,
      note: "",
    });

    assert.equal(result.ok, false);
    assert.equal(result.ok ? "" : result.code, "invalid");
    assert.equal(repository.items[0]?.reviewStatus, "PENDING");
    assert.equal(repository.audit.length, 0);
  });

  await test("approved rejected and superseded review items cannot be decided", async () => {
    for (const status of ["APPROVED", "REJECTED", "SUPERSEDED"] as const) {
      const repository = createMemoryDecisionRepository({ status });
      const result = await decideConnectorReviewItemWithRepository(repository, {
        reviewItemId: "review-1",
        expectedStatus: "PENDING",
        expectedVersion: 1,
        decision: "APPROVED",
        actor: testActor,
        note: null,
      });

      assert.equal(result.ok, false);
      assert.equal(result.ok ? "" : result.code, "conflict");
      assert.equal(repository.audit.length, 0);
    }
  });

  await test("stale or repeated review decisions conflict", async () => {
    const repository = createMemoryDecisionRepository();
    const first = await decideConnectorReviewItemWithRepository(repository, {
      reviewItemId: "review-1",
      expectedStatus: "PENDING",
      expectedVersion: 1,
      decision: "APPROVED",
      actor: testActor,
      note: null,
    });
    const second = await decideConnectorReviewItemWithRepository(repository, {
      reviewItemId: "review-1",
      expectedStatus: "PENDING",
      expectedVersion: 1,
      decision: "REJECTED",
      actor: testActor,
      note: "Too late.",
    });

    assert.equal(first.ok, true);
    assert.equal(second.ok, false);
    assert.equal(second.ok ? "" : second.code, "conflict");
    assert.equal(repository.audit.length, 1);
  });

  await test("application policy allows only approved applyable review items", () => {
    assert.equal(
      validateConnectorReviewApplicationPolicy({
        reviewStatus: "PENDING",
        applicationStatus: "NOT_APPLIED",
        suggestedAction: "UPDATE_EVENT",
        changedFields: ["startDate"],
        proposedValues: applicationProposal(),
      }).ok,
      false,
    );
    assert.equal(
      validateConnectorReviewApplicationPolicy({
        reviewStatus: "APPROVED",
        applicationStatus: "APPLIED",
        suggestedAction: "UPDATE_EVENT",
        changedFields: ["startDate"],
        proposedValues: applicationProposal(),
      }).ok,
      false,
    );
  });

  await test("application policy fails closed for source removed and manual review", () => {
    for (const suggestedAction of ["SOURCE_REMOVED", "MANUAL_REVIEW"]) {
      assert.equal(
        validateConnectorReviewApplicationPolicy({
          reviewStatus: "APPROVED",
          applicationStatus: "NOT_APPLIED",
          suggestedAction,
          changedFields: ["event"],
          proposedValues: applicationProposal(),
        }).ok,
        false,
      );
    }
  });

  await test("application policy supports sourced Event enrichment fields", () => {
    assert.equal(
      validateConnectorReviewApplicationPolicy({
        reviewStatus: "APPROVED",
        applicationStatus: "NOT_APPLIED",
        suggestedAction: "UPDATE_EVENT",
        changedFields: [
          "description",
          "organizer",
          "roundNumber",
          "latitude",
          "longitude",
        ],
        proposedValues: applicationProposal({
          description: "Official source-backed event description.",
          organizer: "FIM Hard Enduro World Championship",
          roundNumber: 8,
          latitude: 42.79,
          longitude: -4.26,
          sourceUrl: "https://fim-hardenduro.com/calendar",
          sourceId: "fim-hard-enduro-world-championship",
          sourceDataSourceId: "source-official-championship",
        }),
      }).ok,
      true,
    );
  });

  await test("application policy rejects unsupported fields and maps safe statuses", () => {
    assert.equal(
      validateConnectorReviewApplicationPolicy({
        reviewStatus: "APPROVED",
        applicationStatus: "NOT_APPLIED",
        suggestedAction: "UPDATE_EVENT",
        changedFields: ["inventedElevation"],
        proposedValues: applicationProposal(),
      }).ok,
      false,
    );
    const result = validateConnectorReviewApplicationPolicy({
      reviewStatus: "APPROVED",
      applicationStatus: "NOT_APPLIED",
      suggestedAction: "UPDATE_EVENT",
      changedFields: ["status"],
      proposedValues: applicationProposal({ raceStatusCandidate: "Race Completed" }),
    });

    assert.equal(result.ok, true);
    assert.equal(result.ok ? result.eventStatus : "", "COMPLETED");
  });

  await test("event apply supports FIM three-letter country code aliases", () => {
    const applicationService = readFileSync(
      "lib/admin/connector-review-application.ts",
      "utf8",
    );

    for (const [fimCode, isoCode] of [
      ["CAN", "CA"],
      ["ISR", "IL"],
      ["SRB", "RS"],
      ["GBR", "GB"],
      ["DEU", "DE"],
      ["ROU", "RO"],
      ["AUT", "AT"],
    ]) {
      assert.match(applicationService, new RegExp(`${fimCode}: "${isoCode}"`));
    }
  });
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

function compare(
  currentEvents: FimCalendarCurrentEvent[],
  rawItems: RawFimCalendarItem[],
  coverageMode: "full-season" | "partial-season" | "single-event" = "full-season",
) {
  const candidates = normalizeFimCalendarItems(rawItems, config);
  return compareFimCalendarCandidates({
    candidates,
    currentEvents,
    coverageMode,
  });
}

async function test(name: string, run: () => void | Promise<void>) {
  await run();
  console.log(`ok - ${name}`);
}

function createResponse(body: string, url: string) {
  const response = new Response(body, {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
  Object.defineProperty(response, "url", { value: url });
  return response;
}

function createPersistenceInput(
  report: FimCalendarDryRunReport,
  normalizedCandidates = [normalizedCandidate("Alestrem", "94054")],
) {
  return {
    report,
    normalizedCandidates,
    startedAt: new Date("2026-07-13T10:00:00.000Z"),
    finishedAt: new Date("2026-07-13T10:00:02.000Z"),
    environment: "test",
    gitCommitSha: "test-sha",
    connectorVersion: "test-version",
  };
}

function createReportWithRows(
  rows: FimCalendarDryRunReport["rows"],
): FimCalendarDryRunReport {
  return {
    summary: {
      sourceId: "fim-hard-enduro-world-championship",
      runMode: "dry-run",
      seasonYear: 2026,
      totalSourceEvents: rows.length,
      totalMatchedEvents: 0,
      newCandidates: rows.filter((row) => row.changeType === "new-event-found").length,
      changedCandidates: rows.filter((row) => row.changeType.endsWith("-changed")).length,
      ambiguousCandidates: rows.filter(
        (row) => row.changeType === "ambiguous-match-requires-review",
      ).length,
      warnings: [],
      errors: [],
    },
    metadata: {
      inputCoverageMode: "full-season",
      inputSourceType: "official-fetch",
      inputCompletenessWarning: null,
      diagnostics: {
        requestedOfficialUrl:
          "https://www.fim-moto.com/en/sports/view/fim-hard-enduro-world-championship-5410",
        finalResponseUrl:
          "https://www.fim-moto.com/en/calendars?tx_solr%5Bfilter%5D%5Byear%5D=year%3A2026",
        httpStatus: 200,
        contentType: "text/plain;charset=UTF-8",
        responseSizeBytes: 1000,
        parserSelected: "fim-solr-calendar-html",
        rawRecordsDetected: rows.length,
        usableEventsParsed: rows.length,
        recordsRejected: 0,
        rejectionReasons: [],
        fallbackUsed: false,
        fetchStatus: "official-fetch-success",
      },
    },
    rows,
    reviewItems: [],
    source: {
      id: "fim-hard-enduro-world-championship",
      displayName: "FIM Hard Enduro World Championship",
      priority: "critical",
      confidenceLevel: "official-primary",
      reviewPolicy: "always-review",
      sourceUrl:
        "https://www.fim-moto.com/en/sports/view/fim-hard-enduro-world-championship-5410",
    },
  };
}

function newEventRow(
  eventName: string,
  sourceEventId: string,
): FimCalendarDryRunReport["rows"][number] {
  return {
    eventName,
    currentValue: null,
    proposedValue: {
      sourceId: "fim-hard-enduro-world-championship",
      sourceEventId,
      eventName,
      seasonYear: 2026,
      location: "Test Venue",
    },
    changeType: "new-event-found",
    confidence: {
      level: "official-primary",
      score: 0.9,
      reason: "Test confidence.",
    },
    severity: "review-required",
    reviewRecommendation: "Review as a new event candidate.",
    sourceUrl: "https://www.fim-moto.com/en/calendars/view/test",
    matchingStrategy: "unmatched",
    matchingConfidence: 0,
    ambiguousReason: null,
  };
}

function updateEventRow(
  eventName: string,
  sourceEventId: string,
  currentEventId: string,
): FimCalendarDryRunReport["rows"][number] {
  return {
    ...newEventRow(eventName, sourceEventId),
    currentValue: {
      id: currentEventId,
      slug: `${eventName.toLowerCase()}-hard-enduro-2026`,
      eventName,
      seasonYear: 2026,
      location: "Old Venue",
    },
    changeType: "official-url-changed",
    matchingStrategy: "explicit-alias",
    matchingConfidence: 0.96,
  };
}

function normalizedCandidate(eventName: string, sourceEventId: string) {
  return {
    sourceEventId,
    seasonYear: 2026,
    eventName,
    slugCandidate: `${eventName.toLowerCase()}-2026`,
    country: "Test",
    countryCode: "TST",
    location: "Test Venue",
    venue: "Test Venue",
    startDate: "2026-01-01T00:00:00.000Z",
    endDate: "2026-01-02T00:00:00.000Z",
    raceStatusCandidate: "Coming Soon" as const,
    startDatePrecision: "date" as const,
    endDatePrecision: "date" as const,
    officialUrl: "https://www.fim-moto.com/en/calendars/view/test",
    sourceId: "fim-hard-enduro-world-championship",
    confidence: {
      level: "official-primary" as const,
      score: 0.9,
      reason: "Test confidence.",
    },
    reviewRequired: true as const,
    notes: "Test candidate.",
  };
}

function createFakePrismaClient({
  onNestedTransaction,
}: {
  onNestedTransaction?: () => void;
} = {}) {
  return {
    connectorSnapshot: {
      findFirst: async () => null,
      create: async ({ data }: { data: Record<string, unknown> }) => ({
        id: "snapshot-fake",
        connectorKey: data.connectorKey,
        sourceKey: data.sourceKey,
        season: data.season,
        payloadChecksum: data.payloadChecksum,
        createdAt: new Date("2026-07-13T10:00:00.000Z"),
      }),
    },
    connectorReviewItem: {
      findFirst: async () => null,
      findMany: async () => [],
      create: async ({ data }: { data: Record<string, unknown> }) => ({
        id: "review-fake",
        snapshotId: "snapshot-fake",
        connectorKey: data.connectorKey,
        season: data.season,
        sourceEventId: data.sourceEventId ?? null,
        currentEventId: data.currentEventId ?? null,
        eventName: data.eventName,
        suggestedAction: data.suggestedAction,
        reviewStatus: data.reviewStatus,
        confidence: data.confidence,
        matchingStrategy: data.matchingStrategy ?? null,
        ambiguityReason: data.ambiguityReason ?? null,
        currentValues: data.currentValues ?? null,
        proposedValues: data.proposedValues ?? null,
        changedFields: data.changedFields,
        recommendation: data.recommendation ?? null,
        deduplicationKey: data.deduplicationKey,
        createdAt: new Date("2026-07-13T10:00:01.000Z"),
        updatedAt: new Date("2026-07-13T10:00:01.000Z"),
      }),
      update: async () => {
        throw new Error("Update should not be called in this transaction test.");
      },
      count: async () => 1,
    },
    $transaction: async () => {
      onNestedTransaction?.();
    },
  };
}

function applicationProposal(overrides: Record<string, unknown> = {}) {
  return {
    sourceEventId: "94049",
    eventName: "Hixpania",
    slugCandidate: "hixpania-2026",
    country: "Spain",
    countryCode: "ESP",
    location: "Aguilar de Campoo",
    venue: "Aguilar de Campoo",
    startDate: "2026-10-23T00:00:00.000Z",
    endDate: "2026-10-25T00:00:00.000Z",
    raceStatusCandidate: "Coming Soon",
    officialUrl:
      "https://www.fim-moto.com/en/calendars/view/fim-hard-enduro-world-championship-spain-espagne-hixpania-26591",
    ...overrides,
  };
}

const testActor = {
  id: "admin-1",
  email: "admin@example.com",
  name: "Admin User",
};

function createMemoryDecisionRepository({
  status = "PENDING",
}: {
  status?: ConnectorReviewDecisionRecord["reviewStatus"];
} = {}): ConnectorReviewDecisionRepository & {
  items: ConnectorReviewDecisionRecord[];
  audit: ConnectorReviewDecisionAudit[];
  publicEventWrites: number;
} {
  const items: ConnectorReviewDecisionRecord[] = [
    {
      id: "review-1",
      snapshotId: "snapshot-1",
      connectorKey: "fim-calendar",
      season: 2026,
      suggestedAction: "NEW_EVENT",
      reviewStatus: status,
      decidedByUserId: null,
      decidedAt: null,
      version: 1,
      snapshot: {
        payloadChecksum: "checksum-1",
        finalResponseUrl: "https://www.fim-moto.com/en/calendars",
      },
    },
  ];
  const audit: ConnectorReviewDecisionAudit[] = [];
  let publicEventWrites = 0;

  const repository: ConnectorReviewDecisionRepository & {
    items: ConnectorReviewDecisionRecord[];
    audit: ConnectorReviewDecisionAudit[];
    publicEventWrites: number;
  } = {
    items,
    audit,
    get publicEventWrites() {
      return publicEventWrites;
    },
    async transaction(callback) {
      const itemCopy = items.map((item) => ({ ...item, snapshot: { ...item.snapshot } }));
      const auditCopy = [...audit];
      const tx = createMemoryDecisionRepository({ status: itemCopy[0]!.reviewStatus });
      tx.items.splice(0, tx.items.length, ...itemCopy);
      tx.audit.splice(0, tx.audit.length, ...auditCopy);
      const result = await callback(tx);
      items.splice(0, items.length, ...tx.items);
      audit.splice(0, audit.length, ...tx.audit);
      publicEventWrites = tx.publicEventWrites;
      return result;
    },
    async findReviewItem(id) {
      return items.find((item) => item.id === id) ?? null;
    },
    async updatePendingReviewItem({
      id,
      expectedVersion,
      decision,
      actor,
      note,
      decidedAt,
    }) {
      const item = items.find(
        (candidate) =>
          candidate.id === id &&
          candidate.reviewStatus === "PENDING" &&
          candidate.version === expectedVersion,
      );
      if (!item) return { count: 0, item: null };

      item.reviewStatus = decision;
      item.decidedByUserId = actor.id;
      item.decidedAt = decidedAt;
      item.version += 1;
      void note;
      return { count: 1, item };
    },
    async createAudit(input) {
      audit.push(input);
    },
  };

  return repository;
}
