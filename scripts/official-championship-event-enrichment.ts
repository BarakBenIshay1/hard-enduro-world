import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { decideConnectorReviewItem } from "@/lib/admin/connector-review-decisions";
import { applyConnectorReviewItem } from "@/lib/admin/connector-review-application";
import { prisma } from "@/lib/prisma";

const connectorKey = "official-championship-event-enrichment";
const sourceKey = "official-hard-enduro-world-championship";
const sourceUrl = "https://fim-hardenduro.com/calendar";
const seasonYear = 2026;
const applyChanges = process.env.APPLY_OFFICIAL_CHAMPIONSHIP_EVENT_ENRICHMENT === "true";

const actor = {
  id: "production-onboarding",
  email: "production-onboarding@hardenduro.world",
  name: "Production Onboarding",
};
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

type JsonLdSportsEvent = {
  name?: string;
  startDate?: string;
  endDate?: string;
  description?: string;
  url?: string;
  location?: {
    address?: {
      addressCountry?: string;
    };
  };
  organizer?: {
    name?: string;
    url?: string;
  };
};

type OfficialCalendarEvent = {
  sourceEventId: string;
  roundNumber: number;
  name: string;
  startDate: string;
  endDate: string;
  description: string;
  officialUrl: string;
  countryCode: string;
  organizer: string;
};

async function main() {
  const startedAt = new Date();
  const response = await fetch(sourceUrl, {
    headers: { "user-agent": "HardEnduroWorld/production-onboarding" },
  });
  const rawContent = await response.text();
  if (!response.ok) {
    throw new Error(`Official calendar fetch failed: HTTP ${response.status}`);
  }
  const storedRawContent = rawContent.replace(/\u0000/g, "");
  const removedNullBytes = storedRawContent.length !== rawContent.length;

  const officialEvents = parseOfficialCalendarEvents(rawContent);
  const checksum = stableChecksum({
    sourceUrl,
    seasonYear,
    officialEvents,
  });

  const result = await prisma.$transaction(async (tx) => {
    const dataSource = await tx.dataSource.upsert({
      where: { id: sourceKey },
      create: {
        id: sourceKey,
        name: "Official Hard Enduro World Championship",
        type: "OFFICIAL_WEBSITE",
        baseUrl: "https://fim-hardenduro.com",
        reliability: "OFFICIAL",
      },
      update: {
        name: "Official Hard Enduro World Championship",
        type: "OFFICIAL_WEBSITE",
        baseUrl: "https://fim-hardenduro.com",
        reliability: "OFFICIAL",
      },
    });

    const sourceSnapshot =
      (await tx.sourceSnapshot.findFirst({
        where: {
          dataSourceId: dataSource.id,
          url: sourceUrl,
          contentHash: checksum,
        },
      })) ??
      (await tx.sourceSnapshot.create({
        data: {
          dataSourceId: dataSource.id,
          url: sourceUrl,
          contentHash: checksum,
          rawContent: storedRawContent,
          statusCode: response.status,
        },
      }));

    const connectorSnapshot = await tx.connectorSnapshot.upsert({
      where: {
        connectorKey_season_payloadChecksum: {
          connectorKey,
          season: seasonYear,
          payloadChecksum: checksum,
        },
      },
      create: {
        connectorKey,
        sourceKey,
        season: seasonYear,
        coverageMode: "official-calendar-page",
        inputSourceType: "official-fetch",
        requestedSourceUrl: sourceUrl,
        finalResponseUrl: response.url,
        httpStatus: response.status,
        contentType: response.headers.get("content-type"),
        parserSelected: "json-ld-sports-event-list",
        rawRecordCount: officialEvents.length,
        usableEventCount: officialEvents.length,
        rejectedRecordCount: 0,
        rejectionReasons: [],
        fallbackUsed: false,
        environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "local",
        gitCommitSha: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
        connectorVersion: "official-championship-event-enrichment-v1",
        normalizedPayload: {
          sourceSnapshotId: sourceSnapshot.id,
          officialEvents,
        },
        matchingPayload: { matching: "season + source date + country/name fallback" },
        diagnostics: {
          sourceSnapshotId: sourceSnapshot.id,
          sourceUrl,
          responseUrl: response.url,
          removedNullBytes,
        },
        payloadChecksum: checksum,
      },
      update: {},
    });

    const createdCountries = await ensureOfficialCalendarCountries({
      countryCodes: officialEvents.map((event) => event.countryCode),
      dataSourceId: dataSource.id,
      sourceUrl,
      tx,
    });

    const currentEvents = await tx.event.findMany({
      where: { season: { year: seasonYear } },
      include: { country: true, season: true },
    });

    const reviewItems = [];
    const skipped = [];

    for (const official of officialEvents) {
      const match = findMatchingEvent(official, currentEvents);
      if (!match) {
        skipped.push({ officialEvent: official.name, reason: "No deterministic match" });
        continue;
      }

      const currentValues = toAuditedEventState(match);
      const proposedValues = {
        sourceEventId: official.sourceEventId,
        eventName: match.name,
        slugCandidate: match.slug,
        seasonYear,
        country: official.countryCode,
        countryCode: official.countryCode,
        location: currentValues.city,
        venue: currentValues.venue,
        roundNumber: official.roundNumber,
        organizer: official.organizer,
        description: official.description,
        startDate: new Date(`${official.startDate}T00:00:00.000Z`).toISOString(),
        endDate: new Date(`${official.endDate}T00:00:00.000Z`).toISOString(),
        officialUrl: official.officialUrl,
        sourceUrl,
        sourceDataSourceId: dataSource.id,
        raceStatusCandidate: mapDateStatus(official.startDate, official.endDate),
      };
      const changedFields = changedEventFields(currentValues, proposedValues);
      if (changedFields.length === 0) {
        skipped.push({ officialEvent: official.name, reason: "No change" });
        continue;
      }

      const deduplicationKey = [
        connectorKey,
        seasonYear,
        match.id,
        official.sourceEventId,
        stableChecksum({ changedFields, proposedValues }),
      ].join(":");

      const existing = await tx.connectorReviewItem.findFirst({
        where: { deduplicationKey },
        orderBy: { createdAt: "desc" },
      });
      if (existing) {
        reviewItems.push(existing);
        continue;
      }

      const item = await tx.connectorReviewItem.create({
        data: {
          snapshotId: connectorSnapshot.id,
          connectorKey,
          season: seasonYear,
          sourceEventId: official.sourceEventId,
          currentEventId: match.id,
          eventName: match.name,
          suggestedAction: "UPDATE_EVENT",
          confidence: {
            status: "deterministic",
            method: "official-json-ld-date-country-name",
            sourceUrl,
          },
          matchingStrategy: "official JSON-LD date/country/name deterministic match",
          currentValues,
          proposedValues,
          changedFields,
          recommendation:
            "Official championship calendar JSON-LD supports these Event fields.",
          deduplicationKey,
        },
      });
      reviewItems.push(item);
    }

    return {
      dataSource,
      sourceSnapshot,
      connectorSnapshot,
      createdCountries,
      reviewItems,
      skipped,
    };
  });

  const applied = [];
  const notApplied = [];

  if (applyChanges) {
    for (const item of result.reviewItems) {
      const latest = await prisma.connectorReviewItem.findUnique({
        where: { id: item.id },
      });
      if (!latest) continue;

      if (latest.reviewStatus === "PENDING") {
        const decision = await decideConnectorReviewItem({
          reviewItemId: latest.id,
          expectedStatus: "PENDING",
          expectedVersion: latest.version,
          decision: "APPROVED",
          actor,
          note: "Approved from official championship calendar JSON-LD.",
        });
        if (!decision.ok) {
          notApplied.push({ id: latest.id, reason: decision.message });
          continue;
        }
      }

      const ready = await prisma.connectorReviewItem.findUnique({
        where: { id: latest.id },
      });
      if (!ready || ready.applicationStatus === "APPLIED") {
        if (ready) applied.push({ id: ready.id, status: "already-applied" });
        continue;
      }

      const apply = await applyConnectorReviewItem({
        reviewItemId: ready.id,
        expectedApplicationStatus: ready.applicationStatus,
        expectedApplicationVersion: ready.applicationVersion,
        actor,
        note: "Applied from official championship calendar JSON-LD.",
      });
      if (apply.ok) {
        applied.push({ id: ready.id, eventId: apply.eventId });
      } else {
        notApplied.push({ id: ready.id, reason: apply.message });
      }
    }
  }

  console.log(
    JSON.stringify(
      {
        applyChanges,
        dataSourceId: result.dataSource.id,
        sourceSnapshotId: result.sourceSnapshot.id,
        connectorSnapshotId: result.connectorSnapshot.id,
        createdCountryIds: result.createdCountries.map((country) => country.id),
        reviewItemCount: result.reviewItems.length,
        reviewItemIds: result.reviewItems.map((item) => item.id),
        skipped: result.skipped,
        applied,
        notApplied,
        startedAt,
        finishedAt: new Date(),
      },
      null,
      2,
    ),
  );
}

function parseOfficialCalendarEvents(rawContent: string): OfficialCalendarEvent[] {
  const scripts = Array.from(
    rawContent.matchAll(
      /<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g,
    ),
  ).map((match) => match[1]);
  const itemList = scripts
    .map((script) => JSON.parse(script))
    .find((json) => json?.["@type"] === "ItemList");
  if (!itemList?.itemListElement?.length) {
    throw new Error("Official calendar JSON-LD ItemList was not found.");
  }

  return itemList.itemListElement.map(
    (entry: { position: number; item: JsonLdSportsEvent }) => {
      const item = entry.item;
      if (
        !item.name ||
        !item.startDate ||
        !item.endDate ||
        !item.description ||
        !item.url
      ) {
        throw new Error(`Incomplete official calendar row at position ${entry.position}`);
      }
      return {
        sourceEventId: `fim-hardenduro-2026-round-${entry.position}`,
        roundNumber: entry.position,
        name: item.name,
        startDate: item.startDate,
        endDate: item.endDate,
        description: item.description,
        officialUrl: item.url,
        countryCode: item.location?.address?.addressCountry ?? "",
        organizer: item.organizer?.name ?? "FIM Hard Enduro World Championship",
      };
    },
  );
}

function findMatchingEvent<
  T extends {
    name: string;
    slug: string;
    startDate: Date;
    country: { isoCode: string } | null;
  },
>(official: OfficialCalendarEvent, events: T[]) {
  const startDate = official.startDate;
  const sameDateCountry = events.filter(
    (event) =>
      event.startDate.toISOString().slice(0, 10) === startDate &&
      event.country?.isoCode === official.countryCode,
  );
  if (sameDateCountry.length === 1) return sameDateCountry[0];

  const officialName = normalizeName(official.name);
  const nameMatches = events.filter(
    (event) =>
      normalizeName(event.name) === officialName ||
      officialName.includes(normalizeName(event.name).replace(/2026$/, "")) ||
      normalizeName(event.name).includes(officialName.replace(/^24mx/, "")),
  );
  if (nameMatches.length === 1) return nameMatches[0];

  return null;
}

function changedEventFields(
  current: Record<string, unknown>,
  proposed: Record<string, unknown>,
) {
  const fields = [
    "country",
    "roundNumber",
    "organizer",
    "description",
    "startDate",
    "endDate",
    "officialUrl",
    "status",
  ];
  return fields.filter((field) => {
    if (field === "country") return current.countryCode !== proposed.countryCode;
    if (field === "status")
      return current.status !== toStoredEventStatus(proposed.raceStatusCandidate);
    return (
      stableChecksum(current[field] ?? null) !== stableChecksum(proposed[field] ?? null)
    );
  });
}

async function ensureOfficialCalendarCountries({
  countryCodes,
  dataSourceId,
  sourceUrl,
  tx,
}: {
  countryCodes: string[];
  dataSourceId: string;
  sourceUrl: string;
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0];
}) {
  const created = [];
  const uniqueCodes = Array.from(
    new Set(countryCodes.map((code) => code.trim()).filter(Boolean)),
  );

  for (const isoCode of uniqueCodes) {
    const existing = await tx.country.findUnique({ where: { isoCode } });
    if (existing) continue;

    const name = regionNames.of(isoCode);
    if (!name || name === isoCode) {
      throw new Error(`Official calendar country code could not be named: ${isoCode}`);
    }

    const country = await tx.country.create({
      data: {
        name,
        isoCode,
        slug: await createUniqueCountrySlug(name, tx),
      },
    });

    await tx.sourceLink.create({
      data: {
        dataSourceId,
        entityType: "COUNTRY",
        entityId: country.id,
        url: sourceUrl,
        note: `Created from official championship calendar country code ${isoCode}.`,
      },
    });

    await tx.dataVersion.create({
      data: {
        entityType: "Country",
        entityId: country.id,
        action: "CREATE",
        previous: Prisma.JsonNull,
        next: {
          id: country.id,
          name: country.name,
          isoCode: country.isoCode,
          slug: country.slug,
          continent: country.continent,
          flagImageUrl: country.flagImageUrl,
        },
        sourceUrl,
        createdBy: actor.id,
      },
    });

    created.push(country);
  }

  return created;
}

async function createUniqueCountrySlug(
  name: string,
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
) {
  const baseSlug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  let slug = baseSlug || "country";
  let suffix = 2;

  while (await tx.country.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  return slug;
}

function toAuditedEventState(event: {
  id: string;
  name: string;
  slug: string;
  season?: { year: number } | null;
  country?: { id: string; name: string; isoCode: string } | null;
  countryId?: string | null;
  city: string | null;
  venue: string | null;
  startDate: Date;
  endDate: Date | null;
  status: string;
  officialUrl: string | null;
  roundNumber: number | null;
  organizer: string | null;
  description: string | null;
  latitude?: unknown;
  longitude?: unknown;
}) {
  return {
    id: event.id,
    name: event.name,
    slug: event.slug,
    seasonYear: event.season?.year,
    countryId: event.countryId ?? event.country?.id ?? null,
    country: event.country?.name ?? null,
    countryCode: event.country?.isoCode ?? null,
    city: event.city,
    venue: event.venue,
    startDate: event.startDate.toISOString(),
    endDate: event.endDate?.toISOString() ?? null,
    status: event.status,
    officialUrl: event.officialUrl,
    roundNumber: event.roundNumber,
    organizer: event.organizer,
    description: event.description,
    latitude:
      event.latitude === null || event.latitude === undefined
        ? null
        : String(event.latitude),
    longitude:
      event.longitude === null || event.longitude === undefined
        ? null
        : String(event.longitude),
  };
}

function mapDateStatus(startDate: string, endDate: string) {
  const start = new Date(`${startDate}T00:00:00.000Z`).getTime();
  const end = new Date(`${endDate}T23:59:59.999Z`).getTime();
  const now = Date.now();
  if (start <= now && now <= end) return "Live Now";
  return end < Date.now() ? "Race Completed" : "Coming Soon";
}

function toStoredEventStatus(value: unknown) {
  if (value === "Race Completed") return "COMPLETED";
  if (value === "Coming Soon") return "SCHEDULED";
  if (value === "Live Now") return "LIVE";
  return value;
}

function normalizeName(value: string) {
  return value
    .toLowerCase()
    .replace(/24mx/g, "")
    .replace(/hard enduro/g, "")
    .replace(/extreme/g, "")
    .replace(/[^a-z0-9]+/g, "")
    .trim();
}

function stableChecksum(value: unknown) {
  return createHash("sha256").update(stableStringify(value)).digest("hex");
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
    .join(",")}}`;
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
