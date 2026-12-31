import { officialReviewTargets } from "@/jobs/automation/official-review-ingestion";
import schedule from "@/vercel.json";
import { automationJobRegistry } from "@/jobs/automation/registry";
import { prisma } from "@/lib/prisma";

export async function getAutomationDashboardData() {
  const [importRuns, pendingImports, failedImports, successfulRuns] =
    await prisma.$transaction([
      prisma.importRun.findMany({
        orderBy: {
          startedAt: "desc",
        },
        take: 8,
        include: {
          sourceSnapshot: {
            include: {
              dataSource: true,
            },
          },
        },
      }),
      prisma.connectorReviewItem.count({ where: { reviewStatus: "PENDING" } }),
      prisma.importRun.count({
        where: {
          status: "FAILED",
        },
      }),
      prisma.importRun.count({
        where: {
          status: "COMPLETED",
        },
      }),
    ]);

  const activeJobs = officialReviewTargets.length;
  const pausedJobs = automationJobRegistry.filter((job) => !job.enabled).length;
  const latestRun = importRuns[0] ?? null;
  const lastSuccessfulRun =
    importRuns.find((run) => run.status === "COMPLETED")?.finishedAt ??
    importRuns.find((run) => run.status === "COMPLETED")?.startedAt ??
    null;

  const scheduled = schedule.crons
    .map((cron) => {
      const [minute, hour] = cron.schedule.split(" ").map(Number);
      const next = new Date();
      next.setUTCHours(hour, minute, 0, 0);
      if (next <= new Date()) next.setUTCDate(next.getUTCDate() + 1);
      return { target: cron.path.split("/").at(-1)!, next };
    })
    .sort((a, b) => a.next.getTime() - b.next.getTime());
  const [historicalSnapshots, publicPhotos, standingVersions] = await prisma.$transaction(
    [
      prisma.connectorSnapshot.count({
        where: {
          OR: [
            { sourceKey: { startsWith: "fim-report-" } },
            { sourceKey: { startsWith: "organiser-report-" } },
          ],
        },
      }),
      prisma.mediaItem.count({
        where: {
          archivedAt: null,
          publicDisplayAllowed: true,
          type: "IMAGE",
          rightsStatus: { in: ["OWNED", "LICENSED", "OFFICIAL_PRESS", "USER_PROVIDED"] },
        },
      }),
      prisma.standingPublication.count({
        where: { status: "PUBLISHED", activeKey: { not: null } },
      }),
    ],
  );
  return {
    scheduled,
    coverage: { historicalSnapshots, publicPhotos, standingVersions },
    jobs: automationJobRegistry,
    importRuns,
    overview: {
      activeJobs,
      pausedJobs,
      failedJobs: failedImports,
      successfulRuns,
      pendingImports,
      lastRunTime: latestRun?.startedAt ?? null,
      lastSuccessfulImport: lastSuccessfulRun,
      nextScheduledRun:
        scheduled[0]?.next.toISOString().slice(0, 16).replace("T", " ") + " UTC",
      healthStatus: failedImports > 0 ? "Needs attention" : "Healthy",
    },
  };
}

export async function getAutomationImportsData() {
  const importRuns = await prisma.importRun.findMany({
    orderBy: {
      startedAt: "desc",
    },
    include: {
      sourceSnapshot: {
        include: {
          dataSource: true,
        },
      },
      changes: true,
    },
  });

  return { importRuns };
}
