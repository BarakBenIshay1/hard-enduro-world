import { prisma } from "@/lib/prisma";
import { publicEventWhere, publicMediaItemWhere } from "@/lib/results/public-filters";

export async function getVideosPageData() {
  const [mediaItems, events] = await prisma.$transaction([
    prisma.mediaItem.findMany({
      where: {
        ...publicMediaItemWhere,
        type: "YOUTUBE",
        OR: [{ eventId: null }, { event: { is: publicEventWhere } }],
      },
      orderBy: {
        publishedAt: "desc",
      },
      include: {
        event: true,
      },
    }),
    prisma.event.findMany({
      where: publicEventWhere,
      orderBy: {
        startDate: "desc",
      },
      select: {
        id: true,
        name: true,
        slug: true,
      },
    }),
  ]);

  return {
    mediaItems,
    events,
  };
}
