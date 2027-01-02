import { Tx } from "@/components/i18n/language-provider";
import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { LicensedPhotoGrid } from "@/components/media/licensed-photo-grid";
import { HistoricalResultReference } from "@/components/events/historical-result-reference";
import { EventDashboard } from "@/components/events/EventDashboard";
import { EventHero } from "@/components/events/EventHero";
import { getRaceDashboardTabs, getRaceStatus } from "@/components/events/race-status";
import { Container } from "@/components/ui/container";
import { siteConfig } from "@/config/site";
import { getEventDetail } from "@/db/events";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";

// Share the expensive event read between metadata and the page for this request.
// React cache is request-scoped, so newly approved media remains fresh.
const getPageEvent = cache(getEventDetail);

type EventDetailPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export async function generateMetadata({
  params,
}: EventDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const event = await getPageEvent(slug);
  const description =
    event.description ??
    `${event.name} event center with stages, riders, results, media, and history.`;
  const canonical = `/events/${event.slug}`;

  return {
    title: event.name,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      title: `${event.name} | Hard Enduro World`,
      description,
      url: new URL(canonical, siteConfig.url).toString(),
      siteName: siteConfig.name,
      type: "article",
      images: event.eventCover
        ? [
            {
              url: new URL(event.eventCover.url, siteConfig.url).toString(),
              alt: event.eventCover.context,
            },
          ]
        : undefined,
    },
  };
}

export default async function EventDetailPage({ params }: EventDetailPageProps) {
  const { slug } = await params;
  const event = await getPageEvent(slug);
  const raceStatus = getRaceStatus(event);
  const finalWinner = event.results.find((result) => result.overallPosition === 1)?.rider;
  const fastestStage = event.stages
    .flatMap((stage) => stage.stageResults)
    .filter((result) => result.totalTimeMs !== null)
    .sort((a, b) => (a.totalTimeMs ?? 0) - (b.totalTimeMs ?? 0))[0];
  const pageTabs = getRaceDashboardTabs();

  return (
    <main className="min-h-screen bg-surface text-foreground">
      <EventHero event={event} raceStatus={raceStatus} />

      <nav className="sticky top-16 z-30 border-y border-border bg-black/[0.94] text-white shadow-xl shadow-black/20 backdrop-blur-xl">
        <Container className="overflow-x-auto py-3">
          <div className="grid min-w-[560px] grid-cols-4 gap-2 lg:min-w-0">
            {pageTabs.map((tab, index) => (
              <Link
                key={tab}
                href={`#${getDashboardTabId(tab)}`}
                className={cn(
                  "rounded-md border px-3 py-3 text-center text-xs font-semibold uppercase tracking-[0.14em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                  "border-white/10 bg-white/[0.04] hover:border-accent hover:bg-accent/10 hover:text-accent",
                  index === 0 && "border-accent/70 bg-accent/12 text-accent",
                )}
              >
                <Tx text={tab} />
              </Link>
            ))}
          </div>
        </Container>
      </nav>

      <EventDashboard
        event={event}
        raceStatus={raceStatus}
        finalWinner={finalWinner}
        fastestStage={fastestStage}
      />
      <HistoricalResultReference slug={event.slug} imported={event.results.length > 0} />
      {event.mediaItems.some(
        (item) => item.type === "IMAGE" && item.creditText && item.sourcePageUrl,
      ) && (
        <Container className="py-10">
          <h2 className="mb-5 text-2xl font-black">
            <Tx text={"Licensed race photography"} />
          </h2>
          <LicensedPhotoGrid items={event.mediaItems} />
        </Container>
      )}
    </main>
  );
}

function getDashboardTabId(tab: string) {
  if (tab === "Route Maps") {
    return "course-maps";
  }

  return tab.toLowerCase().replaceAll(" ", "-");
}
