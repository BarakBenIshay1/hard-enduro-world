"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getAuthSession, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateMediaRights } from "@/lib/admin/media-rights";

export async function decideMediaRights(formData: FormData) {
  const session = await getAuthSession();
  if (!session.user || !hasPermission(session, "sources:manage"))
    redirect("/admin/media?error=unauthorized");
  const userId = session.user.id;
  const field = (name: string) =>
    String(formData.get(name) ?? "")
      .trim()
      .slice(0, 2000);
  const id = field("id");
  const media = await prisma.mediaItem.findFirst({ where: { id, archivedAt: null } });
  if (!media) redirect("/admin/media?error=missing");
  const revoke = field("decision") === "revoke";
  const evidence = field("evidence");
  const credit = field("credit");
  const owner = field("owner");
  const validated = revoke
    ? null
    : validateMediaRights({
        status: field("status"),
        type: media.type,
        mediaUrl: media.url,
        evidence,
        credit,
        owner,
        confirmed: formData.get("confirm") === "on",
      });
  if (!revoke && !validated) redirect("/admin/media?error=evidence-required");
  const next = {
    rightsStatus: validated?.status ?? ("PERMISSION_REQUIRED" as const),
    publicDisplayAllowed: !revoke,
    rehostingAllowed: false,
    derivativeAllowed: false,
    usageNotes: revoke
      ? evidence || "Public display revoked by administrator."
      : evidence,
    copyrightOwner: owner || media.copyrightOwner,
    creditText: credit || media.creditText,
  };
  const result = await prisma.$transaction(async (tx) => {
    const changed = await tx.mediaItem.updateMany({
      where: { id: media.id, archivedAt: null, updatedAt: media.updatedAt },
      data: next,
    });
    if (changed.count !== 1) return false;
    await tx.dataVersion.create({
      data: {
        entityType: "MediaItem",
        entityId: media.id,
        action: "UPDATE",
        createdBy: userId,
        previous: {
          rightsStatus: media.rightsStatus,
          publicDisplayAllowed: media.publicDisplayAllowed,
          usageNotes: media.usageNotes,
          copyrightOwner: media.copyrightOwner,
          creditText: media.creditText,
          rehostingAllowed: media.rehostingAllowed,
          derivativeAllowed: media.derivativeAllowed,
        },
        next,
      },
    });
    return true;
  });
  if (!result) redirect("/admin/media?error=changed");
  for (const path of [
    "/admin/media",
    "/gallery",
    "/videos",
    "/events",
    "/riders",
    "/teams",
    "/manufacturers",
    "/motorcycles",
  ])
    revalidatePath(path);
  redirect("/admin/media?saved=1");
}
