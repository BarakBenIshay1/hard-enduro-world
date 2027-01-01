import { Tx } from "@/components/i18n/language-provider";
import type { Metadata } from "next";
import Link from "next/link";
import {
  officialRecaps,
  officialRecapsSource,
  officialVideoChannel,
  officialVideoSource,
} from "@/data/verified/official-video-links";
import { Container } from "@/components/ui/container";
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
  const officialLinks: VideoFeedItem[] = officialRecaps.map((recap) => ({
    id: "official-link-" + recap.id,
    title: recap.title,
    sourceName: officialVideoSource,
    sourceType: "Official Event",
    contentType: null,
    eventName: events.find((event) => event.slug === recap.eventSlug)?.name ?? null,
    publishedAt: null,
    duration: null,
    verified: true,
    url: "https://www.youtube.com/watch?v=" + recap.id,
    placeholder: false,
    relations: {
      event: events.find((event) => event.slug === recap.eventSlug) ?? null,
      season: { year: 2026, name: "2026 season" },
      source: { id: "fim-hard-enduro-world-championship", name: officialVideoSource },
    },
  }));
  const allVideos = [
    ...approvedVideos,
    ...officialLinks.filter(
      (link) => !approvedVideos.some((item) => item.url === link.url),
    ),
  ];
  const approvedSources = buildApprovedVideoSources(allVideos);

  return (
    <main className="min-h-screen bg-surface text-foreground">
      <Container className="pt-10">
        <h1 className="text-3xl font-black">
          <Tx text={"Hard Enduro channels"} />
        </h1>
        <p className="mt-2 text-sm text-foreground/70">
          <Tx text={"Watch directly on the official creators’ YouTube channels."} />
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {[
            { name: officialVideoSource, url: officialVideoChannel },
            {
              name: "Red Bull Motorsports",
              url: "https://www.youtube.com/channel/UC0mJA1lqKjB4Qaaa2PNf0zg",
            },
          ].map((channel) => (
            <a
              key={channel.url}
              href={channel.url}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-border bg-card p-4 font-semibold hover:border-accent"
            >
              {channel.name}{" "}
              <span className="block text-sm font-normal text-accent">
                <Tx text={"Open channel on YouTube"} />
              </span>
            </a>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-sm">
          <a
            href={officialRecapsSource}
            className="text-accent underline"
            target="_blank"
            rel="noreferrer"
          >
            <Tx text={"Official recap source"} />
          </a>
          <Link href="/gallery" className="text-accent underline">
            <Tx text={"Licensed race photos"} />
          </Link>
        </div>
      </Container>
      <VideoHub
        sources={approvedSources}
        events={events.map((event) => ({ id: event.id, name: event.name }))}
        videos={allVideos}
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
