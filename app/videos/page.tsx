import type { Metadata } from "next";
import { VideoHub } from "@/components/videos/VideoHub";
import type { VideoFeedItem, VideoSource } from "@/components/videos/types";
import { siteConfig } from "@/config/site";
import { getVideosPageData } from "@/db/videos";

export const dynamic = "force-dynamic";

const canonical = "/videos";
const description =
  "Official and trusted Hard Enduro videos from riders, events, teams, manufacturers, and media creators.";

export const metadata: Metadata = {
  title: "Videos",
  description,
  alternates: {
    canonical,
  },
  openGraph: {
    title: "Videos | Hard Enduro World",
    description,
    url: new URL(canonical, siteConfig.url).toString(),
    siteName: siteConfig.name,
    type: "website",
  },
};

export default async function VideosPage() {
  const { mediaItems, events } = await getVideosPageData();
  const approvedVideos: VideoFeedItem[] = mediaItems.map((item) => ({
    id: item.id,
    title: item.title ?? null,
    sourceName: item.provider ?? "Reviewed media source",
    sourceType: classifySourceType(item.provider),
    contentType: null,
    eventName: item.event?.name ?? null,
    publishedAt: (item.publishedAt ?? item.uploadedAt)?.toISOString() ?? null,
    duration: null,
    verified: true,
    url: item.url,
    placeholder: false,
    relations: {
      event: item.event
        ? {
            id: item.event.id,
            name: item.event.name,
            slug: item.event.slug,
          }
        : null,
      season: item.event
        ? {
            year: item.event.startDate.getFullYear(),
            name: `${item.event.startDate.getFullYear()} season`,
          }
        : null,
      source: {
        id: (item.provider ?? "reviewed-media-source")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-"),
        name: item.provider ?? "Reviewed media source",
      },
    },
  }));
  const approvedSources = buildApprovedVideoSources(approvedVideos);

  return (
    <main className="min-h-screen bg-surface text-foreground">
      <VideoHub
        sources={approvedSources}
        events={events.map((event) => ({ id: event.id, name: event.name }))}
        videos={approvedVideos}
      />
    </main>
  );
}

function buildApprovedVideoSources(videos: VideoFeedItem[]): VideoSource[] {
  const sources = new Map<string, VideoSource>();

  for (const video of videos) {
    const id = video.sourceName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    if (sources.has(id)) continue;

    sources.set(id, {
      id,
      name: video.sourceName,
      type: video.sourceType,
      featured: false,
    });
  }

  return Array.from(sources.values()).sort((a, b) => a.name.localeCompare(b.name));
}

function classifySourceType(provider: string | null): VideoSource["type"] {
  const normalized = provider?.toLowerCase() ?? "";

  if (normalized.includes("red bull motorsports")) return "Official Brand";
  if (
    normalized.includes("erzberg") ||
    normalized.includes("romaniacs") ||
    normalized.includes("sea to sky")
  ) {
    return "Official Event";
  }
  if (normalized.includes("lettenbichler") || normalized.includes("billy bolt")) {
    return "Official Rider";
  }

  return "Trusted Creator";
}
