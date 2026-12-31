import type { Metadata } from "next";
import Link from "next/link";
import { AdminStatusBadge } from "@/components/admin/admin-status-badge";
import { Card } from "@/components/ui/card";
import { getAutomationDashboardData } from "@/db/automation";
import { automationJobRegistry } from "@/jobs/automation/registry";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Jobs",
  description: "Automation job registry foundation.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default async function AdminJobsPage() {
  const { importRuns } = await getAutomationDashboardData();

  return (
    <div className="grid gap-8">
      <section>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
          Jobs
        </p>
        <h1 className="mt-2 text-3xl font-black lg:text-5xl">Automation job registry</h1>
        <p className="mt-4 max-w-3xl text-sm leading-6 text-foreground/[0.62]">
          Scheduled and planned job categories. Active source runs and their current
          coverage are available on the automation dashboard.
        </p>
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        {automationJobRegistry.map((job) => {
          const lastRun = importRuns.find((run) => run.jobName.includes(job.id));

          return (
            <Card key={job.id} className="p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-foreground/[0.48]">
                    {job.sourceType} • {job.frequency}
                  </p>
                  <h2 className="mt-2 text-2xl font-black">{job.name}</h2>
                  <p className="mt-3 text-sm leading-6 text-foreground/[0.62]">
                    {job.description}
                  </p>
                </div>
                <AdminStatusBadge status={job.enabled ? "ready" : "locked"} />
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <MiniField label="Risk" value={job.riskLevel} />
                <MiniField
                  label="Review required"
                  value={job.reviewRequired ? "Yes" : "No"}
                />
                <MiniField
                  label="Last run"
                  value={lastRun ? formatDate(lastRun.startedAt) : "Pending"}
                />
                <MiniField label="Last result" value={lastRun?.status ?? "No run"} />
              </div>
              {job.enabled && (
                <Link
                  href="/admin/automation"
                  className="mt-5 inline-block text-sm font-semibold text-accent underline"
                >
                  View source runs
                </Link>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function MiniField({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border bg-surface-muted p-3">
      <p className="text-xs uppercase tracking-[0.16em] text-foreground/[0.48]">
        {label}
      </p>
      <p className="mt-2 font-semibold">{value}</p>
    </div>
  );
}
