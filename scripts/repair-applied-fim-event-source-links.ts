import { prisma } from "@/lib/prisma";

const connectorKey = "fim-calendar";
const dataSourceId = "cmr0sg6k601asu9qanld7xt6l";
const applyChanges = process.env.APPLY_FIM_EVENT_SOURCE_LINK_REPAIR === "true";

type ProposedValues = {
  officialUrl?: unknown;
  sourceUrl?: unknown;
};

async function main() {
  const dataSource = await prisma.dataSource.findUnique({
    where: { id: dataSourceId },
  });
  if (!dataSource || dataSource.reliability !== "OFFICIAL") {
    throw new Error("The persisted official FIM DataSource was not found.");
  }

  const appliedReviews = await prisma.connectorReviewItem.findMany({
    where: {
      connectorKey,
      reviewStatus: "APPROVED",
      applicationStatus: "APPLIED",
      suggestedAction: { in: ["NEW_EVENT", "UPDATE_EVENT"] },
    },
    orderBy: { createdAt: "desc" },
  });

  const latestByEvent = new Map<string, { reviewItemId: string; sourceUrl: string }>();
  for (const review of appliedReviews) {
    const eventId = review.appliedEventId ?? review.currentEventId;
    if (!eventId || latestByEvent.has(eventId)) continue;

    const proposed = review.proposedValues as ProposedValues;
    const sourceUrl = firstOfficialUrl(proposed.officialUrl, proposed.sourceUrl);
    if (!sourceUrl) continue;
    latestByEvent.set(eventId, { reviewItemId: review.id, sourceUrl });
  }

  const eventIds = [...latestByEvent.keys()];
  const [events, existingLinks] = await Promise.all([
    prisma.event.findMany({
      where: { id: { in: eventIds } },
      select: { id: true, name: true, slug: true },
    }),
    prisma.sourceLink.findMany({
      where: { entityType: "EVENT", entityId: { in: eventIds } },
      select: { entityId: true },
    }),
  ]);

  const existingEventIds = new Set(events.map((event) => event.id));
  const linkedEventIds = new Set(existingLinks.map((link) => link.entityId));
  const repairs = eventIds
    .filter((eventId) => existingEventIds.has(eventId) && !linkedEventIds.has(eventId))
    .map((eventId) => ({ eventId, ...latestByEvent.get(eventId)! }));

  let createdCount = 0;
  if (applyChanges && repairs.length > 0) {
    const result = await prisma.sourceLink.createMany({
      data: repairs.map((repair) => ({
        dataSourceId,
        entityType: "EVENT",
        entityId: repair.eventId,
        url: repair.sourceUrl,
        note: `Repaired from applied review item ${repair.reviewItemId}; the original Event apply completed before SourceLink creation was supported.`,
      })),
    });
    createdCount = result.count;
  }

  console.log(
    JSON.stringify(
      {
        applyChanges,
        connectorKey,
        dataSourceId,
        appliedReviewCount: appliedReviews.length,
        uniqueAppliedEventCount: eventIds.length,
        existingLinkedEventCount: linkedEventIds.size,
        repairCount: repairs.length,
        createdCount,
        repairs: repairs.map((repair) => ({
          ...repair,
          event: events.find((event) => event.id === repair.eventId),
        })),
      },
      null,
      2,
    ),
  );
}

function firstOfficialUrl(...values: unknown[]) {
  for (const value of values) {
    if (typeof value !== "string") continue;
    try {
      const url = new URL(value);
      if (url.protocol === "https:" && url.hostname === "www.fim-moto.com") {
        return url.toString();
      }
    } catch {
      // Ignore malformed historical proposal values.
    }
  }
  return null;
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
