import { Card } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { imageRoles, type LinkedImageEntity } from "@/lib/admin/linked-images";
import { manageLinkedImage } from "@/app/admin/content/actions";
import { safeHttpsUrl } from "@/lib/admin/media-rights";

const fieldClass =
  "w-full rounded-md border border-border bg-surface-muted px-3 py-2 text-sm";
const buttonClass =
  "rounded-md border border-border bg-card px-3 py-2 text-sm font-semibold hover:border-accent";

export async function LinkedPhotosPanel({
  entityType,
  entityId,
  canManage,
  feedback,
  eventYear,
}: {
  entityType: LinkedImageEntity;
  entityId: string;
  canManage: boolean;
  feedback?: string;
  eventYear?: number;
}) {
  const links = await prisma.mediaEntityLink.findMany({
    where: {
      entityType,
      entityId,
      role: { in: imageRoles(entityType) },
      mediaItem: { is: { type: "IMAGE" } },
    },
    orderBy: [{ archivedAt: "asc" }, { createdAt: "desc" }],
    include: { mediaItem: true },
  });
  const hidden = (
    <>
      <input type="hidden" name="entityType" value={entityType} />
      <input type="hidden" name="entityId" value={entityId} />
    </>
  );
  return (
    <Card className="grid gap-4 p-4 sm:p-5" id="linked-photos">
      <div>
        <h2 className="text-xl font-black">
          Linked photos{" "}
          <span lang="he" className="text-sm font-semibold text-foreground/60">
            תמונות מקושרות
          </span>
        </h2>
        <p className="mt-2 text-sm text-foreground/65">
          Manage licensed images connected to this record. Hiding a link does not delete a
          shared image or affect any other record.
        </p>
      </div>
      {feedback && (
        <p role="status" className="rounded-md border border-border p-3 text-sm">
          {feedback === "saved"
            ? "Photo change saved."
            : "No change saved. Check the details and your permissions."}
        </p>
      )}
      {links.length === 0 && (
        <p className="text-sm text-foreground/60">No linked photos yet.</p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {links.map((link) => {
          const url = safeHttpsUrl(link.mediaItem.url);
          const source = safeHttpsUrl(link.mediaItem.sourcePageUrl);
          return (
            <div
              key={link.id}
              className="grid gap-2 rounded-md border border-border bg-surface-muted p-3"
            >
              {url && (
                // eslint-disable-next-line @next/next/no-img-element -- Admin preview of the stored source.
                <img
                  src={url.href}
                  alt={link.mediaItem.title ?? "Linked photo"}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="aspect-video w-full rounded bg-black object-contain"
                />
              )}
              <p className="break-words text-sm font-semibold">
                {link.mediaItem.title ?? "Linked image"}
              </p>
              <p className="text-xs text-foreground/65">
                {link.role} ·{" "}
                {link.archivedAt
                  ? "Hidden"
                  : link.mediaItem.publicDisplayAllowed &&
                      !link.mediaItem.archivedAt &&
                      link.visibility === "PUBLIC"
                    ? "Public"
                    : "Not public"}
              </p>
              {source && (
                <a
                  href={source.href}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-accent underline"
                >
                  Original source
                </a>
              )}
              {canManage && (
                <form action={manageLinkedImage}>
                  {hidden}
                  <input type="hidden" name="linkId" value={link.id} />
                  <button
                    name="decision"
                    value={link.archivedAt ? "restore" : "hide"}
                    className={buttonClass}
                  >
                    {link.archivedAt ? "Restore link" : "Hide from this page"}
                  </button>
                </form>
              )}
            </div>
          );
        })}
      </div>
      {canManage && (
        <details className="rounded-md border border-border p-3">
          <summary className="cursor-pointer font-bold text-accent">
            Add approved image from a URL
          </summary>
          <form action={manageLinkedImage} className="mt-4 grid gap-3 sm:grid-cols-2">
            {hidden}
            <input type="hidden" name="decision" value="add" />
            {eventYear && <input type="hidden" name="posterYear" value={eventYear} />}
            <label className="grid gap-1 text-sm">
              Image URL
              <input className={fieldClass} name="url" type="url" required />
            </label>
            <label className="grid gap-1 text-sm">
              Original source page
              <input className={fieldClass} name="source" type="url" required />
            </label>
            <label className="grid gap-1 text-sm">
              Title
              <input className={fieldClass} name="title" required />
            </label>
            <label className="grid gap-1 text-sm">
              Usage
              <select className={fieldClass} name="role">
                <option value="PRIMARY">
                  {entityType === "EVENT" ? "Event cover" : "Rider profile"}
                </option>
                <option value="GALLERY">Gallery photo</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              Image kind
              <select className={fieldClass} name="kind">
                <option value="photo">
                  {entityType === "EVENT" ? "Race photograph" : "Photograph"}
                </option>
                {entityType === "EVENT" ? (
                  <option value="poster">Official poster for {eventYear}</option>
                ) : (
                  <option value="portrait">Portrait</option>
                )}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              Rights basis
              <select className={fieldClass} name="rightsStatus" required>
                <option value="OWNED">Owned</option>
                <option value="LICENSED">Licensed</option>
                <option value="OFFICIAL_PRESS">Official press permission</option>
                <option value="USER_PROVIDED">User provided</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              Copyright owner
              <input className={fieldClass} name="owner" required />
            </label>
            <label className="grid gap-1 text-sm">
              Credit / photographer
              <input className={fieldClass} name="credit" required />
            </label>
            <label className="grid gap-1 text-sm">
              License URL (optional)
              <input className={fieldClass} name="license" type="url" />
            </label>
            <label className="grid gap-1 text-sm">
              Caption (optional)
              <input className={fieldClass} name="caption" />
            </label>
            <label className="grid gap-1 text-sm sm:col-span-2">
              Permission evidence
              <textarea
                name="evidence"
                className={fieldClass}
                required
                placeholder="License or permission reference"
              />
            </label>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" name="confirm" required /> I confirm this image is
              permitted for public display on this website.
            </label>
            <button className="rounded-md bg-accent px-4 py-3 font-bold text-black sm:col-span-2">
              Add image
            </button>
          </form>
        </details>
      )}
      <p className="text-xs text-foreground/60">
        The upload field above controls the manually uploaded photo. Save the record after
        replacing or removing that photo. To hide a fallback photo, hide its individual
        link here.
      </p>
    </Card>
  );
}
