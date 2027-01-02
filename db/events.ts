import { notFound } from "next/navigation";
import { getRaceStatus, getRaceStatusPriority } from "@/components/events/race-status";
import { prisma } from "@/lib/prisma";
import {
  chooseEventCover,
  eventCoverFromMedia,
  type EventCover,
} from "@/lib/events/event-cover";
import {
  publicEventWhere,
  publicMediaItemWhere,
  publicMotorcycleWhere,
  publicRiderWhere,
  publicResultWhere,
  publicStageResultWhere,
} from "@/lib/results/public-filters";

async function getEventCoverMap(eventIds: string[]) {
  const covers = new Map<string, EventCover[]>();
  if (!eventIds.length) return covers;
  const links = await prisma.mediaEntityLink.findMany({
    where: {
      entityType: "EVENT",
      entityId: { in: eventIds },
      role: { in: ["HERO", "COVER"] },
      visibility: "PUBLIC",
      archivedAt: null,
      mediaItem: {
        is: {
          type: "IMAGE",
          archivedAt: null,
          publicDisplayAllowed: true,
          rightsStatus: { in: ["OWNED", "LICENSED", "OFFICIAL_PRESS", "USER_PROVIDED"] },
        },
      },
    },
    orderBy: [{ featured: "desc" }, { displayOrder: "asc" }, { createdAt: "desc" }],
    select: {
      entityId: true,
      mediaItem: {
        select: {
          url: true,
          tags: true,
          title: true,
          caption: true,
          photographer: true,
          copyrightOwner: true,
          sourcePageUrl: true,
          license: true,
          creditText: true,
        },
      },
    },
  });
  for (const link of links) {
    const cover = eventCoverFromMedia(link.mediaItem);
    if (cover) covers.set(link.entityId, [...(covers.get(link.entityId) ?? []), cover]);
  }
  return covers;
}

export async function getHomeSummary() {
  const [
    eventCount,
    riderCount,
    motorcycleCount,
    stageResultCount,
    seasonCount,
    latestEvents,
  ] = await prisma.$transaction([
    prisma.event.count({ where: publicEventWhere }),
    prisma.rider.count({ where: publicRiderWhere }),
    prisma.motorcycle.count({ where: publicMotorcycleWhere }),
    prisma.stageResult.count({ where: publicStageResultWhere }),
    prisma.season.count(),
    prisma.event.findMany({
      where: publicEventWhere,
      orderBy: [{ startDate: "asc" }],
      take: 3,
      include: {
        country: true,
        season: true,
        stages: {
          orderBy: { stageOrder: "asc" },
          take: 1,
          include: {
            stageResults: {
              where: publicStageResultWhere,
              orderBy: [{ overallPosition: "asc" }],
              take: 1,
              include: {
                rider: true,
              },
            },
          },
        },
      },
    }),
  ]);

  return {
    eventCount,
    riderCount,
    motorcycleCount,
    stageResultCount,
    seasonCount,
    latestEvents,
  };
}

export async function getHomeAnnouncedRounds() {
  return prisma.event.findMany({
    where: { ...publicEventWhere, season: { year: 2027 } },
    select: { name: true, slug: true, startDate: true },
  });
}

export async function getHomeNextEvent(now: Date = new Date()) {
  const events = await prisma.event.findMany({
    where: publicEventWhere,
    orderBy: [{ startDate: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      startDate: true,
      endDate: true,
      status: true,
      liveStatus: true,
      heroImage: true,
      season: { select: { year: true } },
      country: {
        select: {
          name: true,
        },
      },
    },
  });

  const selected =
    events
      .map((event) => ({
        event,
        raceStatus: getRaceStatus(event, now),
      }))
      .filter(
        ({ raceStatus }) =>
          raceStatus.phase === "coming-soon" || raceStatus.phase === "live-now",
      )
      .sort((a, b) => {
        const priority =
          getRaceStatusPriority(a.raceStatus.phase) -
          getRaceStatusPriority(b.raceStatus.phase);

        if (priority !== 0) {
          return priority;
        }

        return a.event.startDate.getTime() - b.event.startDate.getTime();
      })[0] ?? null;
  if (!selected) return null;

  // Use the same public, rights-approved cover as the calendar and event detail.
  // A media lookup failure must not hide the correctly selected race.
  const event = selected.event;
  const covers = await getEventCoverMap([event.id]).catch((error: unknown) => {
    console.warn("[homepage] Event cover temporarily unavailable", error);
    return new Map<string, EventCover[]>();
  });
  return {
    ...selected,
    eventCover: chooseEventCover(
      covers.get(event.id) ?? [],
      event.season.year,
      event.heroImage,
    ),
  };
}

export async function getEventsList() {
  const events = await prisma.event.findMany({
    where: publicEventWhere,
    orderBy: [{ startDate: "asc" }],
    include: {
      country: true,
      season: true,
      stages: {
        orderBy: { stageOrder: "asc" },
        select: {
          id: true,
        },
      },
      results: {
        where: { ...publicResultWhere, overallPosition: 1, status: "FINISHED" },
        orderBy: [{ overallPosition: "asc" }],
        take: 1,
        include: {
          rider: true,
        },
      },
      _count: {
        select: {
          results: { where: publicResultWhere },
        },
      },
    },
  });
  const finishers = await prisma.result.groupBy({
    by: ["eventId"],
    orderBy: { eventId: "asc" },
    where: { ...publicResultWhere, status: "FINISHED" },
    _count: { _all: true },
  });
  const finisherCounts = new Map(finishers.map((row) => [row.eventId, row._count._all]));
  const covers = await getEventCoverMap(events.map((event) => event.id));
  return events.map((event) => ({
    ...event,
    finisherCount: finisherCounts.get(event.id) ?? 0,
    eventCover: chooseEventCover(
      covers.get(event.id) ?? [],
      event.season.year,
      event.heroImage,
    ),
  }));
}

export async function getEventDetail(slug: string) {
  const event = await prisma.event.findFirst({
    where: {
      slug,
      ...publicEventWhere,
    },
    include: {
      country: true,
      season: true,
      timelineItems: {
        orderBy: [{ occurredAt: "asc" }, { createdAt: "asc" }],
      },
      weatherSnapshots: {
        orderBy: { fetchedAt: "desc" },
        take: 1,
      },
      stages: {
        orderBy: { stageOrder: "asc" },
        include: {
          stageResults: {
            where: publicStageResultWhere,
            orderBy: [{ overallPosition: "asc" }, { classPosition: "asc" }],
            include: {
              rider: {
                include: {
                  country: true,
                  teamMemberships: {
                    take: 1,
                    include: {
                      team: true,
                    },
                  },
                },
              },
              motorcycle: {
                include: {
                  manufacturer: true,
                },
              },
              manufacturer: true,
            },
          },
        },
      },
      results: {
        where: publicResultWhere,
        orderBy: [{ overallPosition: "asc" }, { classPosition: "asc" }],
        include: {
          rider: {
            include: {
              country: true,
              standings: true,
              teamMemberships: {
                include: {
                  team: true,
                },
              },
            },
          },
          motorcycle: {
            include: {
              manufacturer: true,
            },
          },
          manufacturer: true,
        },
      },
      mediaItems: {
        where: publicMediaItemWhere,
        orderBy: { uploadedAt: "desc" },
      },
    },
  });

  if (!event) {
    notFound();
  }

  const baseName = event.name.replace(/\s+\d{4}$/, "");
  const previousEditions = await prisma.event.findMany({
    where: {
      ...publicEventWhere,
      name: {
        startsWith: baseName,
      },
      NOT: {
        id: event.id,
      },
    },
    orderBy: {
      startDate: "desc",
    },
    take: 8,
    include: {
      country: true,
      season: true,
      results: {
        where: publicResultWhere,
        orderBy: [{ overallPosition: "asc" }],
        take: 1,
        include: {
          rider: true,
          manufacturer: true,
          motorcycle: {
            include: {
              manufacturer: true,
            },
          },
        },
      },
    },
  });

  const [coverMap, galleryLinks] = await Promise.all([
    getEventCoverMap([event.id]),
    prisma.mediaEntityLink.findMany({
      where: {
        entityType: "EVENT",
        entityId: event.id,
        role: "GALLERY",
        visibility: "PUBLIC",
        archivedAt: null,
        mediaItem: { is: { ...publicMediaItemWhere, type: "IMAGE" } },
      },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      include: { mediaItem: true },
    }),
  ]);
  const mediaItems = [
    ...new Map(
      [...event.mediaItems, ...galleryLinks.map((link) => link.mediaItem)].map((item) => [
        item.id,
        item,
      ]),
    ).values(),
  ];
  return {
    ...sanitizePublicEventContent(event),
    mediaItems,
    eventCover: chooseEventCover(
      coverMap.get(event.id) ?? [],
      event.season.year,
      event.heroImage,
    ),
    previousEditions: previousEditions.map(sanitizePublicEventContent),
  };
}

function sanitizePublicEventContent<T extends { description: string | null }>(event: T) {
  return {
    ...event,
    description: sanitizePublicEventDescription(event.description),
  };
}

function sanitizePublicEventDescription(description: string | null) {
  if (!description) {
    return null;
  }

  if (
    /demo seed data|metadata placeholder|placeholder only|not official championship data/i.test(
      description,
    )
  ) {
    return null;
  }

  return description;
}
