import { getAdminAccessContext, canAccessAdmin } from "@/lib/admin/access";
import { redirect } from "next/navigation";
import { runOfficialSource } from "./actions";
import type { Metadata } from "next";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Gauge,
  PauseCircle,
  PlayCircle,
} from "lucide-react";
import { AdminStatCard } from "@/components/admin/admin-stat-card";
import {
  adminCompactTableClass,
  adminTableCardClass,
  adminTableCellClass,
  adminTableHeadClass,
  adminTableHeaderCellClass,
  adminTablePrimaryCellClass,
  adminTableScrollClass,
} from "@/components/admin/admin-table-styles";
import { ImportStatusBadge } from "@/components/admin/import-status-badge";
import { Card } from "@/components/ui/card";
import { getAutomationDashboardData } from "@/db/automation";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Automation",
  description: "Admin automation foundation.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default async function AdminAutomationPage({
  searchParams,
}: {
  searchParams: Promise<{ ran?: string; error?: string }>;
}) {
  const access = await getAdminAccessContext();
  if (!canAccessAdmin(access, "automation:view"))
    redirect("/access-denied?next=/admin/automation");
  const { overview, importRuns, scheduled, coverage } =
    await getAutomationDashboardData();
  const params = await searchParams;
  const manage = canAccessAdmin(access, "automation:manage");

  return (
    <div className="grid min-w-0 gap-8">
      <section>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
          Automation
        </p>
        <h1 className="mt-2 text-3xl font-black lg:text-5xl">Automation dashboard</h1>
        <p className="mt-4 max-w-3xl text-sm leading-6 text-foreground/[0.62]">
          Official source ingestion runs daily, preserving snapshots and review candidates
          without changing public results or standings.
        </p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          label="Active Jobs"
          value={overview.activeJobs}
          detail="Configured daily source jobs"
          icon={PlayCircle}
        />
        <AdminStatCard
          label="Paused Jobs"
          value={overview.pausedJobs}
          detail="Unscheduled job categories"
          icon={PauseCircle}
        />
        <AdminStatCard
          label="Failed Jobs"
          value={overview.failedJobs}
          detail="Failed import runs"
          icon={AlertTriangle}
        />
        <AdminStatCard
          label="Successful Runs"
          value={overview.successfulRuns}
          detail="Completed imports"
          icon={CheckCircle2}
        />
        <AdminStatCard
          label="Last Run"
          value={overview.lastRunTime ? formatDate(overview.lastRunTime) : "Pending"}
          detail="Most recent import run"
          icon={Clock}
        />
        <AdminStatCard
          label="Next Scheduled Run"
          value={overview.nextScheduledRun}
          detail="Configured UTC schedule"
          icon={Clock}
        />
        <AdminStatCard
          label="Health Status"
          value={overview.healthStatus}
          detail="Derived from failed imports"
          icon={Gauge}
        />
        <AdminStatCard
          label="Pending Imports"
          value={overview.pendingImports}
          detail="Review queue candidates"
          icon={AlertTriangle}
        />
      </section>

      {params.ran && (
        <Card className="p-4">
          Ingestion finished. Check the review queue; no public records were changed.
        </Card>
      )}
      {params.error && (
        <Card className="p-4 text-red-400">
          Ingestion did not complete. Check source, permission and recent runs.
        </Card>
      )}
      <Card className="p-5">
        <h2 className="text-xl font-black">Official source coverage</h2>
        <p className="mt-2 text-sm">
          {coverage.historicalSnapshots} historical snapshots · {coverage.publicPhotos}{" "}
          approved photos · {coverage.standingVersions} published calculation versions
        </p>
        <p className="mt-2 text-sm text-foreground/70">
          Source report excerpts are not counted as published calculation versions.
          Historical snapshots already staged are skipped.
        </p>
        {manage && (
          <form
            action={runOfficialSource}
            className="mt-4 flex flex-wrap items-end gap-3"
          >
            <label className="grid gap-1 text-sm">
              Source
              <select
                name="target"
                required
                className="rounded-md border border-border bg-surface-muted p-2"
              >
                {scheduled.map((item) => (
                  <option key={item.target} value={item.target}>
                    {item.target}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="rounded-md bg-accent px-4 py-2 font-semibold text-black"
              type="submit"
            >
              Run review import
            </button>
          </form>
        )}
        <details className="mt-4">
          <summary className="cursor-pointer font-semibold">
            Daily source schedule (UTC)
          </summary>
          <ul className="mt-2 grid gap-1 text-sm">
            {scheduled.map((item) => (
              <li key={item.target}>
                {item.target} · {item.next.toISOString().slice(11, 16)}
              </li>
            ))}
          </ul>
        </details>
      </Card>
      <Card className={adminTableCardClass}>
        <div className="border-b border-border p-5">
          <h2 className="text-xl font-black">Recent automation runs</h2>
          <p className="mt-2 text-sm text-foreground/[0.62]">
            Recorded import runs, including failures and review-only imports.
          </p>
        </div>
        <div className={adminTableScrollClass}>
          <table className={adminCompactTableClass}>
            <thead className={adminTableHeadClass}>
              <tr>
                {[
                  "Job",
                  "Source",
                  "Status",
                  "Started",
                  "Found",
                  "Created",
                  "Updated",
                ].map((heading) => (
                  <th key={heading} className={adminTableHeaderCellClass}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {importRuns.map((run) => (
                <tr key={run.id} className="border-t border-border">
                  <td className={adminTablePrimaryCellClass}>
                    <span className="font-semibold">{run.jobName}</span>
                  </td>
                  <td className={adminTableCellClass}>
                    {run.sourceSnapshot?.dataSource.name ?? "Internal"}
                  </td>
                  <td className={adminTableCellClass}>
                    <ImportStatusBadge status={run.status} />
                  </td>
                  <td className={adminTableCellClass}>{formatDate(run.startedAt)}</td>
                  <td className={adminTableCellClass}>{run.recordsFound}</td>
                  <td className={adminTableCellClass}>{run.recordsCreated}</td>
                  <td className={adminTableCellClass}>{run.recordsUpdated}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
