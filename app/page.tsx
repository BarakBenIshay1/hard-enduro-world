import { Tx } from "@/components/i18n/language-provider";
import type { Metadata } from "next";
import {
  CalendarDays,
  Clock,
  Flag,
  Globe2,
  MapPin,
  Medal,
  Mountain,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { hasVerifiedStartTime } from "@/components/events/race-status";
import { Countdown } from "@/components/home/countdown";
import { Reveal } from "@/components/home/reveal";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { SectionTitle } from "@/components/ui/section-title";
import {
  formatAnnouncedRoundDates,
  getUnlistedAnnouncedRounds,
} from "@/lib/announced-calendar";
import { getHomeAnnouncedRounds, getHomeNextEvent, getHomeSummary } from "@/db/events";
import { getStandingsPageData } from "@/db/standings";
import { getVideosPageData } from "@/db/videos";
import { formatDateRange } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Hard Enduro World Championship",
  description:
    "The premium global home for Hard Enduro championship events, riders, timing, stories, videos, and records.",
  alternates: {
    canonical: "/",
  },
};

function VisualPlaceholder({ label, className }: { label: string; className?: string }) {
  return (
    <div
      className={`relative overflow-hidden rounded-md border border-white/10 bg-black ${className ?? ""}`}
    >
      <div className="absolute inset-0 bg-[linear-gradient(135deg,hsl(0_0%_8%),hsl(24_92%_18%)_48%,hsl(42_70%_28%))]" />
      <div className="absolute inset-0 bg-[linear-gradient(120deg,transparent,rgba(255,255,255,0.16),transparent)] opacity-[0.45]" />
      <div className="absolute bottom-4 left-4 rounded-sm border border-white/[0.14] bg-black/[0.42] px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-white/[0.72] backdrop-blur">
        <Tx text={label} />
      </div>
    </div>
  );
}

export default async function HomePage() {
  const [nextEventQuery, summaryQuery, standingsQuery, videosQuery, announcedQuery] =
    await Promise.allSettled([
      getHomeNextEvent(),
      getHomeSummary(),
      getStandingsPageData(),
      getVideosPageData(),
      getHomeAnnouncedRounds(),
    ]);
  const nextEventResult =
    nextEventQuery.status === "fulfilled" ? nextEventQuery.value : null;
  const summary = summaryQuery.status === "fulfilled" ? summaryQuery.value : null;
  const standings =
    standingsQuery.status === "fulfilled" ? standingsQuery.value.publications : null;
  const videos = videosQuery.status === "fulfilled" ? videosQuery.value.mediaItems : null;
  const archiveUnavailable = summary === null || nextEventQuery.status === "rejected";
  if (archiveUnavailable)
    console.warn("[homepage] Public archive temporarily unavailable");
  const publishedStandingsCount = standings?.reduce(
    (total, publication) => total + publication.rows.length,
    0,
  );

  const announced =
    announcedQuery.status === "fulfilled"
      ? getUnlistedAnnouncedRounds(announcedQuery.value)[0]
      : null;
  const preferAnnounced =
    announced &&
    (!nextEventResult ||
      (nextEventResult.raceStatus.phase !== "live-now" &&
        new Date(announced.startDate).getTime() <
          nextEventResult.event.startDate.getTime()));
  const nextEvent =
    nextEventResult && !preferAnnounced
      ? {
          name: nextEventResult.event.name,
          country: nextEventResult.event.country?.name ?? "Country not verified",
          dateLabel: formatDateRange(
            nextEventResult.event.startDate,
            nextEventResult.event.endDate,
          ),
          targetDate: hasVerifiedStartTime(nextEventResult.event.startDate)
            ? nextEventResult.event.startDate.toISOString()
            : null,
          href: `/events/${nextEventResult.event.slug}`,
          label:
            nextEventResult.raceStatus.phase === "live-now"
              ? "Current Event"
              : "Next Event",
        }
      : announced
        ? {
            name: announced.eventName,
            country: announced.country,
            dateLabel: formatAnnouncedRoundDates(announced),
            targetDate: null,
            href: "/future-events",
            label: "Next Announced Race",
          }
        : null;
  const stats = [
    {
      label: "Public Events",
      value: summary ? String(summary.eventCount) : "—",
      icon: CalendarDays,
    },
    { label: "Riders", value: summary ? String(summary.riderCount) : "—", icon: Users },
    {
      label: "Motorcycles",
      value: summary ? String(summary.motorcycleCount) : "—",
      icon: Mountain,
    },
    {
      label: "Stage Results",
      value: summary ? String(summary.stageResultCount) : "—",
      icon: Trophy,
    },
    {
      label: "Seasons",
      value: summary ? String(summary.seasonCount) : "—",
      icon: Globe2,
    },
  ];

  return (
    <main className="bg-surface text-foreground">
      <section className="relative flex min-h-screen items-end overflow-hidden bg-black text-white">
        <div className="absolute inset-0 bg-[linear-gradient(135deg,hsl(0_0%_3%),hsl(220_11%_9%)_38%,hsl(24_92%_16%)_70%,hsl(0_0%_2%))]" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.82),rgba(0,0,0,0.28)_48%,rgba(0,0,0,0.72))]" />
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black to-transparent" />
        <div className="absolute right-[8vw] top-[22vh] hidden h-[52vh] w-[28vw] skew-x-[-10deg] border border-white/10 bg-white/[0.035] lg:block" />

        <Container className="relative z-10 pb-12 pt-36 sm:pb-16 lg:pb-20">
          <Reveal>
            <Badge className="border-white/[0.18] bg-white/10 text-white">
              <Tx text={"Hard Enduro World Championship"} />
            </Badge>
            <h1 className="mt-6 max-w-6xl text-5xl font-black uppercase leading-[0.9] tracking-tight sm:text-7xl lg:text-8xl xl:text-9xl">
              <Tx text={"The global home of Hard Enduro."} />
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-white/[0.72] sm:text-xl">
              <Tx
                text={
                  "Events, riders, machines, timing, records, and stories built into one definitive championship platform."
                }
              />
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/championship">
                <Tx text={"Explore Championship"} />
              </ButtonLink>
              <ButtonLink href={nextEvent?.href ?? "/events"} variant="secondary">
                <Tx text={nextEvent?.label ?? "Browse Events"} />
              </ButtonLink>
            </div>
          </Reveal>

          <div className="mt-14 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.24em] text-white/[0.48]">
            <span className="h-px w-10 bg-accent" />
            <Tx text={"Scroll"} />
            <span className="h-8 w-px animate-pulse bg-white/30" />
          </div>
        </Container>
      </section>

      {archiveUnavailable && (
        <Container className="py-6">
          <Card className="border-amber-500/50 p-5" role="status">
            <Tx
              text={
                "The archive is temporarily unavailable. Live event details and totals will return when the data service is restored."
              }
            />
          </Card>
        </Container>
      )}
      <section className="border-y border-border bg-black text-white">
        <Container className="grid gap-8 py-10 lg:grid-cols-[1fr_520px] lg:items-center">
          <Reveal>
            <Badge>
              <Tx text={nextEvent?.label ?? "Events"} />
            </Badge>
            <h2 className="mt-4 text-3xl font-semibold sm:text-5xl">
              {nextEvent?.name ??
                (archiveUnavailable
                  ? "Calendar temporarily unavailable"
                  : "No live or upcoming public event")}
            </h2>
            <div className="mt-5 flex flex-wrap gap-4 text-sm text-white/[0.64]">
              <span className="inline-flex items-center gap-2">
                <Flag className="h-4 w-4 text-accent" />
                <Tx text={nextEvent?.country ?? "Public calendar"} />
              </span>
              <span className="inline-flex items-center gap-2">
                <Clock className="h-4 w-4 text-accent" />
                <Tx text={nextEvent?.dateLabel ?? "No date available"} />
              </span>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            {nextEvent && nextEvent.label === "Next Event" && nextEvent.targetDate ? (
              <Countdown targetDate={nextEvent.targetDate} />
            ) : (
              <Card className="bg-white/[0.045] p-6 text-white">
                <p className="text-sm leading-6 text-white/[0.68]">
                  <Tx
                    text={
                      nextEvent
                        ? nextEvent.label !== "Current Event"
                          ? "Official calendar announced. Exact race start time is not yet confirmed."
                          : "Follow the active event in the Race Live Center."
                        : archiveUnavailable
                          ? "Please try again later."
                          : "Browse completed rounds in the event archive."
                    }
                  />
                </p>
              </Card>
            )}
            <ButtonLink href={nextEvent?.href ?? "/events"} className="mt-5 w-full">
              <Tx
                text={
                  nextEvent
                    ? nextEvent.href === "/future-events"
                      ? "View Race Calendar"
                      : "Open Event"
                    : "Browse Events"
                }
              />
            </ButtonLink>
          </Reveal>
        </Container>
      </section>

      <Container className="grid gap-14 py-16 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
        <Reveal>
          <VisualPlaceholder label="Featured Event" className="aspect-[16/11]" />
        </Reveal>
        <Reveal delay={0.08}>
          <SectionTitle
            eyebrow="Featured Event"
            title={
              nextEvent
                ? `${nextEvent.name} is the current public event focus.`
                : "Browse the public championship calendar."
            }
            description="Event detail pages use reviewed database records. Missing official timing, source, and media fields remain empty until verified evidence is approved."
          />
          <div className="mt-6 grid gap-3 text-sm text-foreground/[0.68]">
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4 text-accent" />
              <Tx text={nextEvent?.country ?? "Location pending verified event data"} />
            </span>
            <span className="inline-flex items-center gap-2">
              <Trophy className="h-4 w-4 text-accent" />
              <Tx text={"Official results appear only after review and apply"} />
            </span>
          </div>
          <ButtonLink href={nextEvent?.href ?? "/events"} className="mt-8">
            <Tx
              text={
                nextEvent?.href === "/future-events"
                  ? "View Race Calendar"
                  : "Explore Event"
              }
            />
          </ButtonLink>
        </Reveal>
      </Container>

      <section className="border-y border-border bg-surface-muted">
        <Container className="py-16">
          <SectionTitle eyebrow="Championship" title="Results and rider archive" />
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <Card className="flex flex-col gap-4 p-6">
              <Trophy className="h-6 w-6 text-accent" />
              <h3 className="text-xl font-semibold">
                <Tx text={"Standings"} />
              </h3>
              <p className="flex-1 text-sm leading-6 text-foreground/70">
                <Tx
                  text={
                    publishedStandingsCount === undefined
                      ? "Standings temporarily unavailable."
                      : publishedStandingsCount > 0
                        ? `${publishedStandingsCount} published classification rows.`
                        : "Official standings will appear after review and publication."
                  }
                />
              </p>
              <ButtonLink href="/standings" variant="secondary">
                <Tx text={"View Standings"} />
              </ButtonLink>
            </Card>
            <Card className="flex flex-col gap-4 p-6">
              <Users className="h-6 w-6 text-accent" />
              <h3 className="text-xl font-semibold">
                <Tx text={"Riders"} />
              </h3>
              <p className="flex-1 text-sm leading-6 text-foreground/70">
                <Tx
                  text={
                    summary
                      ? `${summary.riderCount} public rider profiles.`
                      : "Rider totals temporarily unavailable."
                  }
                />
              </p>
              <ButtonLink href="/riders" variant="secondary">
                <Tx text={"Explore Riders"} />
              </ButtonLink>
            </Card>
            <Card className="flex flex-col gap-4 p-6">
              <Mountain className="h-6 w-6 text-accent" />
              <h3 className="text-xl font-semibold">
                <Tx text={"Official and approved videos"} />
              </h3>
              <p className="flex-1 text-sm leading-6 text-foreground/70">
                <Tx
                  text={
                    videos === null
                      ? "Videos temporarily unavailable."
                      : videos.length > 0
                        ? `${videos.length} approved videos in the media archive.`
                        : "No approved videos available yet."
                  }
                />
              </p>
              <ButtonLink href="/videos" variant="secondary">
                <Tx text={"View Videos"} />
              </ButtonLink>
            </Card>
          </div>
        </Container>
      </section>

      <Container className="py-16">
        <SectionTitle
          eyebrow="Statistics"
          title="The archive starts small, and is built to scale for decades."
        />
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <Reveal key={stat.label} delay={index * 0.04}>
                <Card className="p-5">
                  <Icon className="h-5 w-5 text-accent" />
                  <p className="mt-8 text-3xl font-black">
                    <Tx text={stat.value} />
                  </p>
                  <p className="mt-1 text-sm text-foreground/60">
                    <Tx text={stat.label} />
                  </p>
                </Card>
              </Reveal>
            );
          })}
        </div>
      </Container>

      <Container className="py-16">
        <SectionTitle eyebrow="Explore" title="Championship archive" />
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["Race results", "/results"],
            ["Manufacturers", "/manufacturers"],
            ["Teams", "/teams"],
            ["Motorcycles", "/motorcycles"],
            ["Statistics", "/statistics"],
            ["Records", "/records"],
          ].map(([label, href]) => (
            <ButtonLink key={href} href={href} variant="secondary">
              <Tx text={label} />
            </ButtonLink>
          ))}
        </div>
      </Container>

      <section className="border-t border-border bg-hero text-white">
        <Container className="py-20 text-center">
          <Medal className="mx-auto h-8 w-8 text-accent" />
          <h2 className="mx-auto mt-6 max-w-4xl text-4xl font-black uppercase leading-tight sm:text-6xl">
            <Tx text={"Enter the championship archive."} />
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-white/60">
            <Tx text={"Browse recorded events, championship results and past seasons."} />
          </p>
          <div className="mt-8 flex justify-center">
            <ButtonLink href="/events">
              <Tx text={"Explore Championship "} />
              <Zap className="ml-2 h-4 w-4" />
            </ButtonLink>
          </div>
        </Container>
      </section>
    </main>
  );
}
