import {
  getPublishedOverallStandingMap,
  overlayPublishedStandings,
} from "@/db/standings";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  publicResultWhere,
  publicRiderWhere,
  publicStageResultWhere,
} from "@/lib/results/public-filters";

import {
  riderPhotoPriority,
  toVerifiedRiderPhoto,
  type RiderPhoto,
} from "@/lib/riders/profile-image";

async function getPublicRiderPhotos(riderIds: string[], role: "PROFILE" | "GALLERY") {
  if (!riderIds.length) return [];
  return prisma.mediaEntityLink.findMany({
    where: {
      entityType: "RIDER",
      entityId: { in: riderIds },
      role,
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
    orderBy: [
      { featured: "desc" },
      { displayOrder: "asc" },
      { createdAt: "desc" },
      { id: "asc" },
    ],
    select: {
      entityId: true,
      mediaItem: {
        select: {
          url: true,
          thumbnailUrl: true,
          sourcePageUrl: true,
          creditText: true,
          copyrightOwner: true,
          license: true,
          tags: true,
        },
      },
    },
  });
}

async function getRiderProfilePhotos(riderIds: string[]) {
  const photos = new Map<string, RiderPhoto>();
  const links = await getPublicRiderPhotos(riderIds, "PROFILE");
  for (const link of links) {
    const photo = toVerifiedRiderPhoto(link.mediaItem);
    if (
      photo &&
      riderPhotoPriority(photo) > riderPhotoPriority(photos.get(link.entityId))
    )
      photos.set(link.entityId, photo);
  }
  return photos;
}

export async function getRidersList() {
  const riders = await prisma.rider.findMany({
    where: publicRiderWhere,
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    include: {
      country: true,
      currentMotorcycle: {
        include: {
          manufacturer: true,
        },
      },
      teamMemberships: {
        take: 1,
        include: {
          team: true,
        },
      },
      standings: {
        orderBy: {
          points: "desc",
        },
        include: {
          season: true,
        },
      },
      careerSeasons: {
        orderBy: {
          points: "desc",
        },
        take: 1,
        include: {
          manufacturer: true,
          motorcycle: {
            include: {
              manufacturer: true,
            },
          },
          team: true,
          season: true,
        },
      },
      results: {
        where: publicResultWhere,
        select: {
          status: true,
        },
      },
    },
  });
  const [published, photos] = await Promise.all([
    getPublishedOverallStandingMap(),
    getRiderProfilePhotos(riders.map((rider) => rider.id)),
  ]);
  return riders.map((rider) => ({
    ...rider,
    profilePhoto: photos.get(rider.id) ?? null,
    standings: overlayPublishedStandings(rider.standings, published)
      .sort((a, b) => b.points - a.points)
      .slice(0, 1),
  }));
}

export async function getRiderDetail(slug: string) {
  const rider = await prisma.rider.findFirst({
    where: {
      slug,
      ...publicRiderWhere,
    },
    include: {
      country: true,
      currentMotorcycle: {
        include: {
          manufacturer: true,
        },
      },
      teamMemberships: {
        take: 1,
        include: {
          team: true,
        },
      },
      standings: {
        orderBy: [{ season: { year: "desc" } }],
        include: {
          season: true,
        },
      },
      careerSeasons: {
        orderBy: [{ season: { year: "desc" } }],
        include: {
          season: true,
          team: true,
          manufacturer: true,
          motorcycle: {
            include: {
              manufacturer: true,
            },
          },
        },
      },
      results: {
        where: publicResultWhere,
        orderBy: [{ event: { startDate: "desc" } }],
        include: {
          event: {
            include: {
              country: true,
              season: true,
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
      stageResults: {
        where: publicStageResultWhere,
        orderBy: [{ stage: { stageOrder: "asc" } }],
        take: 8,
        include: {
          stage: {
            include: {
              event: true,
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
  });

  if (!rider) {
    notFound();
  }

  const [published, photos, gallery] = await Promise.all([
    getPublishedOverallStandingMap(),
    getRiderProfilePhotos([rider.id]),
    getPublicRiderPhotos([rider.id], "GALLERY"),
  ]);
  return {
    ...rider,
    profilePhoto: photos.get(rider.id) ?? null,
    galleryPhotos: [
      ...new Map(
        gallery
          .map((link) => toVerifiedRiderPhoto(link.mediaItem))
          .filter((photo): photo is RiderPhoto => photo !== null)
          .map((photo) => [photo.url, photo]),
      ).values(),
    ],
    standings: overlayPublishedStandings(rider.standings, published).sort(
      (a, b) => b.season.year - a.season.year,
    ),
  };
}
