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
  const published = await getPublishedOverallStandingMap();
  return riders.map((rider) => ({
    ...rider,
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

  const published = await getPublishedOverallStandingMap();
  return {
    ...rider,
    standings: overlayPublishedStandings(rider.standings, published).sort(
      (a, b) => b.season.year - a.season.year,
    ),
  };
}
