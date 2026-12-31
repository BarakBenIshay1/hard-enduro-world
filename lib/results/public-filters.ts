import type { Prisma } from "@prisma/client";

export const publicEventWhere = {
  visibility: "PUBLIC",
  archivedAt: null,
  NOT: [
    { slug: { startsWith: "demo-" } },
    { slug: { startsWith: "sample-" } },
    { slug: { contains: "placeholder" } },
  ],
} satisfies Prisma.EventWhereInput;

export const publicRiderWhere = {
  visibility: "PUBLIC",
  archivedAt: null,
  NOT: [
    { slug: { startsWith: "demo-" } },
    { slug: { startsWith: "sample-" } },
    { slug: { contains: "placeholder" } },
  ],
} satisfies Prisma.RiderWhereInput;

export const publicTeamWhere = {
  visibility: "PUBLIC",
  archivedAt: null,
} satisfies Prisma.TeamWhereInput;

export const publicManufacturerWhere = {
  visibility: "PUBLIC",
  archivedAt: null,
} satisfies Prisma.ManufacturerWhereInput;

export const publicMotorcycleWhere = {
  visibility: "PUBLIC",
  archivedAt: null,
} satisfies Prisma.MotorcycleWhereInput;

export const publicResultWhere = {
  archivedAt: null,
  rider: { is: publicRiderWhere },
  event: {
    is: publicEventWhere,
  },
} satisfies Prisma.ResultWhereInput;

export const publicStageResultWhere = {
  archivedAt: null,
  rider: { is: publicRiderWhere },
  stage: {
    is: {
      event: {
        is: publicEventWhere,
      },
    },
  },
} satisfies Prisma.StageResultWhereInput;

export const publicMediaItemWhere = {
  archivedAt: null,
  publicDisplayAllowed: true,
  rightsStatus: {
    in: ["OWNED", "LICENSED", "OFFICIAL_PRESS", "USER_PROVIDED", "EMBED_ONLY"],
  },
} satisfies Prisma.MediaItemWhereInput;
