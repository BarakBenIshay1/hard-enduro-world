import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { applyConnectorReviewItem } from "@/lib/admin/connector-review-application";
import { decideConnectorReviewItem } from "@/lib/admin/connector-review-decisions";
import { prisma } from "@/lib/prisma";

const connectorKey = "official-raceresult-event-metadata";
const applyChanges = process.env.APPLY_RACERESULT_EVENT_ENRICHMENT === "true";
const actor = {
  id: "production-onboarding",
  email: "production-onboarding@hardenduro.world",
  name: "Production Onboarding",
};

const targets = [
  { eventId: "385311", eventSlug: "alestrem-2026" },
  { eventId: "395269", eventSlug: "xl-lagares-2026" },
  { eventId: "402902", eventSlug: "silver-kings-2026" },
  { eventId: "414992", eventSlug: "forza-orza-2026" },
];

type JsonLdEvent = {
  name?: string;
  location?: {
    address?: {
      streetAddress?: string;
      addressLocality?: string;
      addressRegion?: string;
      addressCountry?: string;
    };
  };
  organizer?: { name?: string; url?: string };
};

async function main() {
  const output = [];
  for (const target of targets) {
    const sourceUrl = `https://my.raceresult.com/${target.eventId}/`;
    const response = await fetch(sourceUrl, {
      headers: { "user-agent": "HardEnduroWorld/official-raceresult-metadata-v1" },
    });
    const rawContent = await response.text();
    if (!response.ok) throw new Error(`${sourceUrl} returned HTTP ${response.status}`);
    const metadata = parseJsonLd(rawContent);

    const persisted = await prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({
        where: { slug: target.eventSlug },
        include: { country: true, season: true },
      });
      if (!event) throw new Error(`Event not found: ${target.eventSlug}`);

      const sourceName = `Official race result timing - ${event.name}`;
      const dataSource =
        (await tx.dataSource.findFirst({
          where: { name: sourceName, baseUrl: sourceUrl },
        })) ??
        (await tx.dataSource.create({
          data: {
            name: sourceName,
            type: "TIMING_SYSTEM",
            baseUrl: sourceUrl,
            reliability: "OFFICIAL",
          },
        }));
      const checksum = hash(rawContent);
      const sourceSnapshot =
        (await tx.sourceSnapshot.findFirst({
          where: { dataSourceId: dataSource.id, url: sourceUrl, contentHash: checksum },
        })) ??
        (await tx.sourceSnapshot.create({
          data: {
            dataSourceId: dataSource.id,
            url: sourceUrl,
            contentHash: checksum,
            rawContent,
            statusCode: response.status,
          },
        }));

      const currentValues = auditedEventState(event);
      const city =
        clean(metadata.location?.address?.addressLocality) ??
        clean(metadata.location?.address?.streetAddress);
      const venue = clean(metadata.location?.address?.streetAddress) ?? city;
      const organizer = clean(metadata.organizer?.name)?.split(/\r?\n/)[0] ?? null;
      const proposedValues = {
        sourceEventId: `raceresult-${target.eventId}`,
        sourceId: dataSource.id,
        sourceDataSourceId: dataSource.id,
        sourceUrl,
        seasonYear: event.season.year,
        eventName: event.name,
        slugCandidate: event.slug,
        country: event.country?.name ?? null,
        countryCode: event.country?.isoCode ?? null,
        location: city,
        venue,
        roundNumber: event.roundNumber,
        organizer,
        description: event.description,
        latitude: event.latitude ? String(event.latitude) : null,
        longitude: event.longitude ? String(event.longitude) : null,
        startDate: event.startDate.toISOString(),
        endDate: event.endDate?.toISOString() ?? null,
        officialUrl: event.officialUrl,
        raceStatusCandidate: event.status,
      };
      const changedFields = [
        currentValues.city !== city ? "location" : null,
        currentValues.venue !== venue ? "venue" : null,
        currentValues.organizer !== organizer ? "organizer" : null,
      ].filter((field): field is string => field !== null);

      const connectorSnapshot = await tx.connectorSnapshot.upsert({
        where: {
          connectorKey_season_payloadChecksum: {
            connectorKey,
            season: event.season.year,
            payloadChecksum: hash({ target, metadata, proposedValues }),
          },
        },
        create: {
          connectorKey,
          sourceKey: dataSource.id,
          season: event.season.year,
          coverageMode: "single-event-metadata",
          inputSourceType: "official-fetch",
          requestedSourceUrl: sourceUrl,
          finalResponseUrl: response.url,
          httpStatus: response.status,
          contentType: response.headers.get("content-type"),
          parserSelected: "schema-org-event-json-ld-v1",
          rawRecordCount: 1,
          usableEventCount: 1,
          rejectedRecordCount: 0,
          rejectionReasons: [],
          fallbackUsed: false,
          connectorVersion: "1.0.0",
          normalizedPayload: { target, metadata, proposedValues },
          matchingPayload: { eventId: event.id, method: "configured-event-slug" },
          diagnostics: { sourceSnapshotId: sourceSnapshot.id },
          payloadChecksum: hash({ target, metadata, proposedValues }),
        },
        update: {},
      });

      if (changedFields.length === 0) {
        return { event, reviewItem: null, sourceSnapshot, changedFields };
      }
      const deduplicationKey = hash({
        connectorKey,
        eventId: event.id,
        currentValues,
        proposedValues,
        changedFields,
      });
      const reviewItem =
        (await tx.connectorReviewItem.findFirst({ where: { deduplicationKey } })) ??
        (await tx.connectorReviewItem.create({
          data: {
            snapshotId: connectorSnapshot.id,
            connectorKey,
            season: event.season.year,
            sourceEventId: `raceresult-${target.eventId}`,
            currentEventId: event.id,
            eventName: event.name,
            suggestedAction: "UPDATE_EVENT",
            confidence: {
              status: "deterministic",
              method: "configured-event-slug-and-official-json-ld",
            },
            matchingStrategy: "configured event slug",
            currentValues,
            proposedValues,
            changedFields,
            recommendation: "Official timing JSON-LD supports these Event fields.",
            deduplicationKey,
          },
        }));
      return { event, reviewItem, sourceSnapshot, changedFields };
    });

    let application = "not-requested";
    if (applyChanges && persisted.reviewItem) {
      let review = await prisma.connectorReviewItem.findUniqueOrThrow({
        where: { id: persisted.reviewItem.id },
      });
      if (review.reviewStatus === "PENDING") {
        const decision = await decideConnectorReviewItem({
          reviewItemId: review.id,
          expectedStatus: "PENDING",
          expectedVersion: review.version,
          decision: "APPROVED",
          actor,
          note: "Approved from official timing-provider JSON-LD.",
        });
        if (!decision.ok) throw new Error(decision.message);
        review = await prisma.connectorReviewItem.findUniqueOrThrow({
          where: { id: review.id },
        });
      }
      if (review.applicationStatus !== "APPLIED") {
        const applied = await applyConnectorReviewItem({
          reviewItemId: review.id,
          expectedApplicationStatus: review.applicationStatus,
          expectedApplicationVersion: review.applicationVersion,
          actor,
          note: "Applied from official timing-provider JSON-LD.",
        });
        application = applied.ok ? "applied" : applied.message;
      } else {
        application = "already-applied";
      }
    }

    output.push({
      eventSlug: target.eventSlug,
      sourceSnapshotId: persisted.sourceSnapshot.id,
      reviewItemId: persisted.reviewItem?.id ?? null,
      changedFields: persisted.changedFields,
      application,
    });
  }

  console.log(JSON.stringify({ applyChanges, output }, null, 2));
}

function parseJsonLd(rawContent: string): JsonLdEvent {
  const match = rawContent.match(
    /<script[^>]+type="application\/ld\+json"[^>]*>\s*([\s\S]*?)\s*<\/script>/i,
  );
  if (!match?.[1]) throw new Error("Official Event JSON-LD was not found.");
  return JSON.parse(match[1]) as JsonLdEvent;
}

function auditedEventState(event: {
  id: string;
  name: string;
  slug: string;
  season: { year: number };
  countryId: string | null;
  country: { id: string; name: string; isoCode: string } | null;
  city: string | null;
  venue: string | null;
  startDate: Date;
  endDate: Date | null;
  status: string;
  officialUrl: string | null;
  roundNumber: number | null;
  organizer: string | null;
  description: string | null;
  latitude: Prisma.Decimal | null;
  longitude: Prisma.Decimal | null;
}) {
  return {
    id: event.id,
    name: event.name,
    slug: event.slug,
    seasonYear: event.season.year,
    countryId: event.countryId,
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
    latitude: event.latitude ? String(event.latitude) : null,
    longitude: event.longitude ? String(event.longitude) : null,
  };
}

function clean(value: string | undefined) {
  return value?.trim() || null;
}

function hash(value: unknown) {
  return createHash("sha256")
    .update(typeof value === "string" ? value : JSON.stringify(value))
    .digest("hex");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
