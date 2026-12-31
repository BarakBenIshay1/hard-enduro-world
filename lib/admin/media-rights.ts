import type { MediaRightsStatus, MediaType } from "@prisma/client";

export const publishableRightsStatuses = [
  "OWNED",
  "LICENSED",
  "OFFICIAL_PRESS",
  "USER_PROVIDED",
  "EMBED_ONLY",
] as const;

export function validateMediaRights(input: {
  status: string;
  type: MediaType;
  mediaUrl: string;
  evidence: string;
  credit: string;
  owner: string;
  confirmed: boolean;
}): { status: MediaRightsStatus } | null {
  if (
    !input.confirmed ||
    !input.evidence.trim() ||
    !input.credit.trim() ||
    !input.owner.trim()
  )
    return null;
  if (!publishableRightsStatuses.some((status) => status === input.status)) return null;
  // For link-only media, only an actual YouTube video URL is eligible.
  // A channel / generic source page is never treated as an approved video.
  const url = safeHttpsUrl(input.mediaUrl);
  if (!url) return null;
  if (input.status === "EMBED_ONLY") {
    if (input.type !== "YOUTUBE") return null;
    const id = ["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname)
      ? url.pathname === "/watch"
        ? url.searchParams.get("v")
        : url.pathname.match(/^\/(?:shorts|embed)\/([\w-]+)$/)?.[1]
      : url.hostname === "youtu.be"
        ? url.pathname.slice(1)
        : null;
    if (!id || !/^[\w-]{11}$/.test(id)) return null;
  }
  return { status: input.status as MediaRightsStatus };
}

export function safeHttpsUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}
