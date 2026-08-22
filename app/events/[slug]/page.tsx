import type { Metadata } from "next";
import Link from "next/link";
import { EventDashboard } from "@/components/events/EventDashboard";
import { EventHero } from "@/components/events/EventHero";
import { buildEventDashboardPlaceholderFact } from "@/components/events/helpers";
import { getRaceDashboardTabs, getRaceStatus } from "@/components/events/race-status";
import { Container } from "@/components/ui/container";
import { siteConfig } from "@/config/site";
import { getVerifiedEventFact } from "@/data/verified/events";
import { getEventDetail } from "@/db/events";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";

type EventDetailPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export async function generateMetadata({
  params,
}: EventDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEventDetail(slug);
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
    },
  };
}

export default async function EventDetailPage({ params }: EventDetailPageProps) {
  const { slug } = await params;
  const event = await getEventDetail(slug);
  const verifiedFact = getVerifiedEventFact(event.slug);
  const dashboardFact = verifiedFact ?? buildEventDashboardPlaceholderFact(event);
  const raceStatus = getRaceStatus(event);
  const terrain = extractDescriptionField(event.description, "Terrain");
  const elevation = extractDescriptionField(event.description, "Elevation");
  const previousWinner = extractDescriptionField(
    event.description,
    "Previous winner marker",
  );
  const finalWinner = event.results.find((result) => result.overallPosition === 1)?.rider;
  const fastestStage = event.stages
    .flatMap((stage) => stage.stageResults)
    .filter((result) => result.totalTimeMs !== null)
    .sort((a, b) => (a.totalTimeMs ?? 0) - (b.totalTimeMs ?? 0))[0];
  const pageTabs = getRaceDashboardTabs();

  return (
    <main className="min-h-screen bg-surface text-foreground">
      <EventHero
        event={event}
        verifiedFact={dashboardFact}
        isVerified={Boolean(verifiedFact)}
        raceStatus={raceStatus}
        terrain={terrain}
        elevation={elevation}
      />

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
                {tab}
              </Link>
            ))}
          </div>
        </Container>
      </nav>

      <EventDashboard
        event={event}
        verifiedFact={dashboardFact}
        isVerified={Boolean(verifiedFact)}
        raceStatus={raceStatus}
        terrain={terrain}
        elevation={elevation}
        previousWinner={previousWinner}
        finalWinner={finalWinner}
        fastestStage={fastestStage}
      />
    </main>
  );
}

function getDashboardTabId(tab: string) {
  if (tab === "Route Maps") {
    return "course-maps";
  }

  return tab.toLowerCase().replaceAll(" ", "-");
}

function extractDescriptionField(description: string | null, label: string) {
  if (!description) {
    return "";
  }

  const match = description.match(new RegExp(`${label}:\\s*([^.]*)`, "i"));
  return match?.[1]?.trim() ?? "";
}
