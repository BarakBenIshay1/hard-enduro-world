import {
  getPublishedOverallStandingMap,
  overlayPublishedStandings,
} from "@/db/standings";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { publicManufacturerWhere, publicResultWhere } from "@/lib/results/public-filters";

export async function getManufacturersList() {
  return prisma.manufacturer.findMany({
    where: publicManufacturerWhere,
    orderBy: {
      name: "asc",
    },
    include: {
      country: true,
      motorcycles: {
        include: {
          currentRiders: true,
        },
      },
      results: {
        where: publicResultWhere,
        include: {
          event: {
            include: {
              season: true,
            },
          },
          rider: true,
        },
      },
      riderCareerSeasons: {
        include: {
          season: true,
          rider: true,
          team: true,
          motorcycle: true,
        },
      },
    },
  });
}

export async function getManufacturerDetail(slug: string) {
  const manufacturer = await prisma.manufacturer.findFirst({
    where: {
      slug,
      ...publicManufacturerWhere,
    },
    include: {
      country: true,
      motorcycles: {
        include: {
          currentRiders: {
            include: {
              country: true,
              standings: {
                orderBy: {
                  points: "desc",
                },
              },
            },
          },
        },
      },
      results: {
        where: publicResultWhere,
        include: {
          rider: {
            include: {
              country: true,
            },
          },
          event: {
            include: {
              country: true,
              season: true,
            },
          },
          motorcycle: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      },
      riderCareerSeasons: {
        include: {
          season: true,
          rider: {
            include: {
              country: true,
              currentMotorcycle: {
                include: {
                  manufacturer: true,
                },
              },
              standings: {
                orderBy: {
                  points: "desc",
                },
              },
            },
          },
          team: {
            include: {
              country: true,
            },
          },
          motorcycle: true,
        },
      },
      seasonStats: {
        include: {
          season: true,
        },
      },
    },
  });

  if (!manufacturer) {
    notFound();
  }

  const published = await getPublishedOverallStandingMap();
  function update<
    T extends {
      id: string;
      position: number | null;
      points: number;
      wins: number;
      podiums: number;
      starts: number;
      dnfs: number;
    },
  >(rider: { standings: T[] }) {
    rider.standings = overlayPublishedStandings(rider.standings, published)
      .sort((a, b) => b.points - a.points)
      .slice(0, 1);
  }
  for (const bike of manufacturer.motorcycles)
    for (const rider of bike.currentRiders) update(rider);
  for (const career of manufacturer.riderCareerSeasons) update(career.rider);
  return manufacturer;
}
