"use server";

import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { validateMediaRights, safeHttpsUrl } from "@/lib/admin/media-rights";
import {
  canManageLinkedImages,
  imageRoles,
  isLinkedImageEntity,
  linkedImageEditorPath,
} from "@/lib/admin/linked-images";

function field(form: FormData, key: string) {
  return String(form.get(key) ?? "")
    .trim()
    .slice(0, 2000);
}

export async function manageLinkedImage(form: FormData) {
  const entityType = field(form, "entityType");
  const entityId = field(form, "entityId");
  if (!isLinkedImageEntity(entityType) || !entityId) redirect("/admin/content");
  const path = linkedImageEditorPath(entityType, entityId);
  const session = await getAuthSession();
  if (
    !session.user ||
    !session.isAuthenticated ||
    !canManageLinkedImages(entityType, session.role)
  )
    redirect(path + "?photo=unauthorized#linked-photos");
  const userId = session.user.id;
  const entity =
    entityType === "EVENT"
      ? await prisma.event.findFirst({
          where: { id: entityId, archivedAt: null },
          select: { slug: true },
        })
      : await prisma.rider.findFirst({
          where: { id: entityId, archivedAt: null },
          select: { slug: true },
        });
  if (!entity) redirect(path + "?photo=missing#linked-photos");

  const decision = field(form, "decision");
  const roles = imageRoles(entityType);
  let result = false;
  if (decision === "hide" || decision === "restore") {
    const linkId = field(form, "linkId");
    result = await prisma.$transaction(async (tx) => {
      const link = await tx.mediaEntityLink.findFirst({
        where: {
          id: linkId,
          entityType,
          entityId,
          role: { in: roles },
          mediaItem: { is: { type: "IMAGE" } },
        },
      });
      if (!link || Boolean(link.archivedAt) === (decision === "hide")) return false;
      const next = {
        archivedAt: decision === "hide" ? new Date() : null,
        archivedBy: decision === "hide" ? userId : null,
      };
      const changed = await tx.mediaEntityLink.updateMany({
        where: { id: link.id, archivedAt: link.archivedAt, entityType, entityId },
        data: next,
      });
      if (changed.count !== 1) return false;
      await tx.dataVersion.create({
        data: {
          entityType: "MediaEntityLink",
          entityId: link.id,
          action: "UPDATE",
          createdBy: userId,
          previous: {
            archivedAt: link.archivedAt?.toISOString() ?? null,
            archivedBy: link.archivedBy,
          },
          next: {
            archivedAt: next.archivedAt?.toISOString() ?? null,
            archivedBy: next.archivedBy,
          },
        },
      });
      return true;
    });
  } else if (decision === "add") {
    const url = safeHttpsUrl(field(form, "url"));
    const source = safeHttpsUrl(field(form, "source"));
    const owner = field(form, "owner");
    const credit = field(form, "credit");
    const evidence = field(form, "evidence");
    const license = safeHttpsUrl(field(form, "license"));
    const role =
      field(form, "role") === "GALLERY"
        ? "GALLERY"
        : entityType === "EVENT"
          ? "HERO"
          : "PROFILE";
    const rawYear = field(form, "posterYear");
    const kind = field(form, "kind");
    const valid = validateMediaRights({
      status: field(form, "rightsStatus"),
      type: "IMAGE",
      mediaUrl: url?.href ?? "",
      evidence,
      credit,
      owner,
      confirmed: form.get("confirm") === "on",
    });
    const poster = entityType === "EVENT" && role === "HERO" && kind === "poster";
    const eventYear = poster
      ? await prisma.event.findUnique({
          where: { id: entityId },
          select: { season: { select: { year: true } } },
        })
      : null;
    if (
      !url ||
      !source ||
      !valid ||
      (poster && String(eventYear?.season.year) !== rawYear)
    ) {
      redirect(path + "?photo=invalid#linked-photos");
    }
    const tags = poster
      ? ["event-poster", "event-cover-year:" + rawYear]
      : entityType === "RIDER" && role === "PROFILE" && kind === "portrait"
        ? ["rider-portrait"]
        : entityType === "EVENT" && role === "HERO"
          ? ["event-cover-race"]
          : [];
    result = await prisma.$transaction(async (tx) => {
      const duplicate = await tx.mediaEntityLink.findFirst({
        where: {
          entityType,
          entityId,
          role,
          archivedAt: null,
          mediaItem: { is: { url: url.href } },
        },
      });
      if (duplicate) return false;
      const media = await tx.mediaItem.create({
        data: {
          type: "IMAGE",
          url: url.href,
          title: field(form, "title") || "Approved image",
          caption: field(form, "caption") || null,
          copyrightOwner: owner,
          creditText: credit,
          sourcePageUrl: source.href,
          directSourceUrl: url.href,
          license: license?.href ?? null,
          usageNotes: evidence,
          rightsStatus: valid.status,
          publicDisplayAllowed: true,
          rehostingAllowed: false,
          derivativeAllowed: false,
          tags,
          uploadedByUserId: userId,
        },
      });
      const link = await tx.mediaEntityLink.create({
        data: {
          mediaItemId: media.id,
          entityId,
          entityType,
          role,
          visibility: "PUBLIC",
          featured: role !== "GALLERY",
          displayOrder: 0,
        },
      });
      await tx.dataVersion.createMany({
        data: [
          {
            entityType: "MediaItem",
            entityId: media.id,
            action: "CREATE",
            createdBy: userId,
            previous: Prisma.JsonNull,
            next: {
              url: media.url,
              source: source.href,
              rightsStatus: valid.status,
              owner,
              credit,
              evidence,
              role,
            },
          },
          {
            entityType: "MediaEntityLink",
            entityId: link.id,
            action: "CREATE",
            createdBy: userId,
            previous: Prisma.JsonNull,
            next: {
              mediaItemId: media.id,
              entityId,
              entityType,
              role,
              visibility: "PUBLIC",
            },
          },
        ],
      });
      return true;
    });
  }
  if (!result) redirect(path + "?photo=unchanged#linked-photos");
  const section = entityType === "EVENT" ? "/events" : "/riders";
  for (const target of [
    path,
    section,
    section + "/" + entity.slug,
    "/gallery",
    "/future-events",
    "/admin/media",
    "/admin/audit",
  ])
    revalidatePath(target);
  redirect(path + "?photo=saved#linked-photos");
}
