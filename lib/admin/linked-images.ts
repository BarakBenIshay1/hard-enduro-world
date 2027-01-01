import type { AuthRole } from "@/lib/auth";
import { canManageEvents } from "@/lib/admin/event-cms";
import { canManageRiders } from "@/lib/admin/rider-cms";

export type LinkedImageEntity = "EVENT" | "RIDER";
export function isLinkedImageEntity(value: string): value is LinkedImageEntity {
  return value === "EVENT" || value === "RIDER";
}
export function canManageLinkedImages(entity: LinkedImageEntity, role: AuthRole) {
  return entity === "EVENT" ? canManageEvents(role) : canManageRiders(role);
}
export function imageRoles(
  entity: LinkedImageEntity,
): Array<"HERO" | "COVER" | "PROFILE" | "GALLERY"> {
  return entity === "EVENT" ? ["HERO", "COVER", "GALLERY"] : ["PROFILE", "GALLERY"];
}
export function linkedImageEditorPath(entity: LinkedImageEntity, id: string) {
  return (
    "/admin/" + (entity === "EVENT" ? "events/" : "riders/") + encodeURIComponent(id)
  );
}
