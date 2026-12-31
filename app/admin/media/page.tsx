import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { canAccessAdmin, getAdminAccessContext } from "@/lib/admin/access";
import { publishableRightsStatuses, safeHttpsUrl } from "@/lib/admin/media-rights";
import { decideMediaRights } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Media rights review",
  robots: { index: false, follow: false },
};
const fieldClass = "w-full rounded-md border border-border bg-surface-muted p-2 text-sm";

export default async function MediaReview({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const access = await getAdminAccessContext();
  if (!canAccessAdmin(access, "sources:view"))
    redirect("/access-denied?next=/admin/media");
  const manage = canAccessAdmin(access, "sources:manage");
  const [items, params] = await Promise.all([
    prisma.mediaItem.findMany({
      where: { archivedAt: null },
      orderBy: [{ publicDisplayAllowed: "asc" }, { createdAt: "desc" }],
      include: { event: { select: { name: true } } },
    }),
    searchParams,
  ]);
  const approved = items.filter((item) => item.publicDisplayAllowed).length;
  return (
    <section className="grid gap-5">
      <div>
        <h1 className="text-3xl font-black">Media rights review</h1>
        <p className="mt-2 text-sm text-foreground/70">
          {approved} approved · {items.length - approved} not approved. Only approve
          assets with documented public-display permission; an official source link is not
          a license. Rehosting and derivative rights remain disabled.
        </p>
      </div>
      {params.saved && <Card className="p-4">Media decision recorded.</Card>}
      {params.error && (
        <Card className="p-4 text-red-400">
          Decision not saved. Check permission, evidence and media URL, then retry.
        </Card>
      )}
      {items.map((item) => {
        const source = safeHttpsUrl(item.sourcePageUrl) ?? safeHttpsUrl(item.url);
        return (
          <Card key={item.id} className="grid gap-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-bold">{item.title ?? item.event?.name ?? item.type}</h2>
              <span className="text-xs">
                {item.type} · {item.rightsStatus} ·{" "}
                {item.publicDisplayAllowed ? "Public" : "Private"}
              </span>
            </div>
            {source && (
              <a
                className="text-sm text-accent underline"
                href={source.href}
                target="_blank"
                rel="noreferrer"
              >
                Open source
              </a>
            )}
            {item.usageNotes && <p className="text-sm">{item.usageNotes}</p>}
            {manage && (
              <details>
                <summary className="cursor-pointer text-sm font-semibold">
                  Review rights
                </summary>
                <form
                  action={decideMediaRights}
                  className="mt-3 grid gap-3 sm:grid-cols-2"
                >
                  <input type="hidden" name="id" value={item.id} />
                  <label className="grid gap-1 text-sm">
                    Rights basis
                    <select className={fieldClass} name="status" defaultValue="">
                      <option value="">Select documented basis</option>
                      {publishableRightsStatuses.map((status) => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm">
                    Copyright owner
                    <input
                      className={fieldClass}
                      name="owner"
                      defaultValue={item.copyrightOwner ?? ""}
                    />
                  </label>
                  <label className="grid gap-1 text-sm">
                    Credit
                    <input
                      className={fieldClass}
                      name="credit"
                      defaultValue={item.creditText ?? ""}
                    />
                  </label>
                  <label className="grid gap-1 text-sm">
                    Permission / license evidence
                    <textarea
                      className={fieldClass}
                      name="evidence"
                      placeholder="License URL or written permission reference"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-sm sm:col-span-2">
                    <input type="checkbox" name="confirm" /> I verified the rights allow
                    this specific public display.
                  </label>
                  <button
                    type="submit"
                    name="decision"
                    value="approve"
                    className="rounded-md bg-accent px-3 py-2 font-semibold text-black"
                  >
                    Approve public display
                  </button>
                  <button
                    type="submit"
                    name="decision"
                    value="revoke"
                    className="rounded-md border border-border px-3 py-2 font-semibold"
                  >
                    Revoke / keep private
                  </button>
                </form>
              </details>
            )}
          </Card>
        );
      })}
    </section>
  );
}
