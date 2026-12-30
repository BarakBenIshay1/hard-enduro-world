import { prisma } from "@/lib/prisma";
import {
  publicEventWhere,
  publicManufacturerWhere,
  publicMotorcycleWhere,
  publicRiderWhere,
  publicTeamWhere,
} from "@/lib/results/public-filters";

export type SearchHit = { label: string; href: string; type: string };

export function normalizeSearchQuery(value: string | string[] | undefined) {
  return (typeof value === "string" ? value : "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 100);
}

export async function searchPublicArchive(query: string): Promise<SearchHit[]> {
  if (query.length < 2) return [];
  const tokens = query.split(" ").slice(0, 8);
  const contains = (value: string) => ({ contains: value, mode: "insensitive" as const });
  const [events, riders, teams, manufacturers, motorcycles] = await prisma.$transaction([
    prisma.event.findMany({
      where: {
        ...publicEventWhere,
        AND: tokens.map((word) => ({
          OR: [
            { name: contains(word) },
            { city: contains(word) },
            { country: { name: contains(word) } },
          ],
        })),
      },
      select: { name: true, slug: true },
      orderBy: { startDate: "desc" },
      take: 12,
    }),
    prisma.rider.findMany({
      where: {
        ...publicRiderWhere,
        AND: tokens.map((word) => ({
          OR: [
            { firstName: contains(word) },
            { lastName: contains(word) },
            { slug: contains(word) },
          ],
        })),
      },
      select: { firstName: true, lastName: true, slug: true },
      orderBy: { lastName: "asc" },
      take: 12,
    }),
    prisma.team.findMany({
      where: {
        ...publicTeamWhere,
        AND: tokens.map((word) => ({ name: contains(word) })),
      },
      select: { name: true, slug: true },
      orderBy: { name: "asc" },
      take: 12,
    }),
    prisma.manufacturer.findMany({
      where: {
        ...publicManufacturerWhere,
        AND: tokens.map((word) => ({ name: contains(word) })),
      },
      select: { name: true, slug: true },
      orderBy: { name: "asc" },
      take: 12,
    }),
    prisma.motorcycle.findMany({
      where: {
        ...publicMotorcycleWhere,
        manufacturer: publicManufacturerWhere,
        AND: tokens.map((word) => ({
          OR: [
            { model: contains(word) },
            { manufacturer: { name: contains(word) } },
            { slug: contains(word) },
          ],
        })),
      },
      select: {
        model: true,
        slug: true,
        year: true,
        manufacturer: { select: { name: true } },
      },
      orderBy: [{ manufacturer: { name: "asc" } }, { model: "asc" }],
      take: 12,
    }),
  ]);
  return [
    ...events.map((event) => ({
      type: "Event",
      label: event.name,
      href: `/events/${event.slug}`,
    })),
    ...riders.map((rider) => ({
      type: "Rider",
      label: `${rider.firstName} ${rider.lastName}`,
      href: `/riders/${rider.slug}`,
    })),
    ...teams.map((team) => ({
      type: "Team",
      label: team.name,
      href: `/teams/${team.slug}`,
    })),
    ...manufacturers.map((manufacturer) => ({
      type: "Manufacturer",
      label: manufacturer.name,
      href: `/manufacturers/${manufacturer.slug}`,
    })),
    ...motorcycles.map((bike) => ({
      type: "Motorcycle",
      label: `${bike.manufacturer.name} ${bike.model}${bike.year ? ` ${bike.year}` : ""}`,
      href: `/motorcycles/${bike.slug}`,
    })),
  ];
}
