import { getRaceStatus } from "@/components/events/race-status";
import { publicEventWhere } from "@/lib/results/public-filters";
import { prisma } from "@/lib/prisma";

export async function hasLiveRaceEvent() {
  try {
    const events = await prisma.event.findMany({
      where: publicEventWhere,
      select: {
        liveStatus: true,
        status: true,
        startDate: true,
        endDate: true,
      },
    });

    return events.some((event) => getRaceStatus(event).phase === "live-now");
  } catch {
    return false;
  }
}
