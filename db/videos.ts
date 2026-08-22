import { prisma } from "@/lib/prisma";
import { publicMediaItemWhere } from "@/lib/results/public-filters";

export async function getVideosPageData() {
  const [mediaItems, events] = await prisma.$transaction([
    prisma.mediaItem.findMany({
      where: {
        ...publicMediaItemWhere,
        type: "YOUTUBE",
      },
      orderBy: {
        publishedAt: "desc",
      },
      include: {
        event: true,
      },
    }),
    prisma.event.findMany({
      orderBy: {
        startDate: "desc",
      },
      select: {
        id: true,
        name: true,
      },
    }),
  ]);

  return {
    mediaItems,
    events,
  };
}
