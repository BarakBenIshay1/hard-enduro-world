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
import { Countdown } from "@/components/home/countdown";
import { Reveal } from "@/components/home/reveal";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { SectionTitle } from "@/components/ui/section-title";
import { getHomeNextEvent, getHomeSummary } from "@/db/events";
import { formatDateRange } from "@/lib/format";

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
        {label}
      </div>
    </div>
  );
}

export default async function HomePage() {
  const [nextEventResult, summary] = await Promise.all([
    getHomeNextEvent(),
    getHomeSummary(),
  ]);
  const nextEvent = nextEventResult
    ? {
        name: nextEventResult.event.name,
        country: nextEventResult.event.country?.name ?? "Country not verified",
        dateLabel: formatDateRange(
          nextEventResult.event.startDate,
          nextEventResult.event.endDate,
        ),
        targetDate: nextEventResult.event.startDate.toISOString(),
        href: `/events/${nextEventResult.event.slug}`,
        label:
          nextEventResult.raceStatus.phase === "live-now"
            ? "Current Event"
            : "Next Event",
      }
    : null;
  const stats = [
    { label: "Public Events", value: String(summary.eventCount), icon: CalendarDays },
    { label: "Riders", value: String(summary.riderCount), icon: Users },
    { label: "Motorcycles", value: String(summary.motorcycleCount), icon: Mountain },
    { label: "Stage Results", value: String(summary.stageResultCount), icon: Trophy },
    { label: "Seasons", value: String(summary.seasonCount), icon: Globe2 },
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
              Hard Enduro World Championship
            </Badge>
            <h1 className="mt-6 max-w-6xl text-5xl font-black uppercase leading-[0.9] tracking-tight sm:text-7xl lg:text-8xl xl:text-9xl">
              The global home of Hard Enduro.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-white/[0.72] sm:text-xl">
              Events, riders, machines, timing, records, and stories built into one
              definitive championship platform.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/championship">Explore Championship</ButtonLink>
              <ButtonLink href={nextEvent?.href ?? "/events"} variant="secondary">
                {nextEvent?.label ?? "Browse Events"}
              </ButtonLink>
            </div>
          </Reveal>

          <div className="mt-14 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.24em] text-white/[0.48]">
            <span className="h-px w-10 bg-accent" />
            Scroll
            <span className="h-8 w-px animate-pulse bg-white/30" />
          </div>
        </Container>
      </section>

      <section className="border-y border-border bg-black text-white">
        <Container className="grid gap-8 py-10 lg:grid-cols-[1fr_520px] lg:items-center">
          <Reveal>
            <Badge>{nextEvent?.label ?? "Events"}</Badge>
            <h2 className="mt-4 text-3xl font-semibold sm:text-5xl">
              {nextEvent?.name ?? "No live or upcoming public event"}
            </h2>
            <div className="mt-5 flex flex-wrap gap-4 text-sm text-white/[0.64]">
              <span className="inline-flex items-center gap-2">
                <Flag className="h-4 w-4 text-accent" />
                {nextEvent?.country ?? "Public calendar"}
              </span>
              <span className="inline-flex items-center gap-2">
                <Clock className="h-4 w-4 text-accent" />
                {nextEvent?.dateLabel ?? "No date available"}
              </span>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            {nextEvent ? (
              <Countdown targetDate={nextEvent.targetDate} />
            ) : (
              <Card className="bg-white/[0.045] p-6 text-white">
                <p className="text-sm leading-6 text-white/[0.68]">
                  The public calendar is available, but no live or upcoming public event
                  is currently eligible for a featured event card.
                </p>
              </Card>
            )}
            <ButtonLink href={nextEvent?.href ?? "/events"} className="mt-5 w-full">
              {nextEvent ? "Open Event" : "Browse Events"}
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
              {nextEvent?.country ?? "Location pending verified event data"}
            </span>
            <span className="inline-flex items-center gap-2">
              <Trophy className="h-4 w-4 text-accent" />
              Official results appear only after review and apply
            </span>
          </div>
          <ButtonLink href={nextEvent?.href ?? "/events"} className="mt-8">
            Explore Event
          </ButtonLink>
        </Reveal>
      </Container>

      <section className="border-y border-border bg-surface-muted">
        <Container className="py-16">
          <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <SectionTitle
              eyebrow="Standings"
              title="Controlled standings will appear after official results are applied and published."
              description="No public standings table is shown until the reviewed calculation and publication workflow has produced an active version."
            />
            <ButtonLink href="/standings" variant="secondary">
              View Standings
            </ButtonLink>
          </div>
          <Reveal>
            <Card className="p-6">
              <p className="text-sm leading-6 text-foreground/[0.68]">
                The standings publication boundary is active. The public table remains
                empty until reviewed Results, component points, rollups, and standings are
                explicitly applied and published.
              </p>
            </Card>
          </Reveal>
        </Container>
      </section>

      <Container className="grid gap-12 py-16 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <Reveal>
          <VisualPlaceholder label="Rider Archive" className="aspect-[4/5]" />
        </Reveal>
        <Reveal delay={0.08}>
          <SectionTitle
            eyebrow="Riders"
            title={`${summary.riderCount} rider profiles are available.`}
            description="Profiles display persisted production data. Missing official biographies or media remain empty until verified evidence and rights are approved."
          />
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              ["Profiles", String(summary.riderCount)],
              ["Public Events", String(summary.eventCount)],
              ["Applied Stage Results", String(summary.stageResultCount)],
            ].map(([label, value]) => (
              <Card key={label} className="p-5">
                <p className="text-sm text-foreground/[0.58]">{label}</p>
                <p className="mt-1 text-3xl font-black">{value}</p>
              </Card>
            ))}
          </div>
          <ButtonLink href="/riders" className="mt-8">
            Explore Riders
          </ButtonLink>
        </Reveal>
      </Container>

      <section className="border-y border-border bg-black text-white">
        <Container className="py-16">
          <SectionTitle
            eyebrow="Editorial"
            title="News articles will appear after verified publishing is enabled."
            description="No fabricated articles are displayed on the production homepage."
          />
          <Card className="mt-8 bg-white/[0.045] p-6 text-white">
            <p className="text-sm leading-6 text-white/[0.62]">
              The editorial archive is empty until source-backed articles are approved.
            </p>
          </Card>
        </Container>
      </section>

      <Container className="py-16">
        <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <SectionTitle
            eyebrow="Videos"
            title="Official videos are rights-gated."
            description="The public video surface only displays approved media records."
          />
          <ButtonLink href="/videos" variant="secondary">
            View Videos
          </ButtonLink>
        </div>
        <Card className="p-6">
          <p className="text-sm leading-6 text-foreground/[0.68]">
            No public videos are available until approved MediaItem records pass rights
            checks.
          </p>
        </Card>
      </Container>

      <section className="border-y border-border bg-surface-muted">
        <Container className="py-16">
          <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <SectionTitle
              eyebrow="Gallery"
              title="The gallery opens when approved media is available."
              description="Rights-unapproved media remains hidden from public pages."
            />
            <ButtonLink href="/gallery" variant="secondary">
              Full Gallery
            </ButtonLink>
          </div>
          <Card className="p-6">
            <p className="text-sm leading-6 text-foreground/[0.68]">
              No public gallery items are available yet.
            </p>
          </Card>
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
                  <p className="mt-8 text-3xl font-black">{stat.value}</p>
                  <p className="mt-1 text-sm text-foreground/60">{stat.label}</p>
                </Card>
              </Reveal>
            );
          })}
        </div>
      </Container>

      <section className="bg-black text-white">
        <Container className="grid gap-10 py-16 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <Reveal>
            <SectionTitle
              eyebrow="Interactive World"
              title="A future map for the global Hard Enduro landscape."
              description="The world map module will connect countries, venues, events, riders, and historical results in a later approved step."
            />
            <ButtonLink href="/interactive-map" className="mt-8">
              Preview Map Module
            </ButtonLink>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="relative min-h-[360px] overflow-hidden rounded-md border border-white/[0.12] bg-white/[0.045]">
              <div className="absolute inset-8 rounded-md border border-white/10" />
              <div className="absolute left-[18%] top-[34%] h-3 w-3 rounded-full bg-accent shadow-[0_0_34px_hsl(var(--accent))]" />
              <div className="absolute left-[52%] top-[44%] h-3 w-3 rounded-full bg-gold shadow-[0_0_34px_hsl(var(--gold))]" />
              <div className="absolute left-[70%] top-[28%] h-3 w-3 rounded-full bg-redline shadow-[0_0_34px_hsl(var(--redline))]" />
              <p className="absolute bottom-6 left-6 text-xs font-semibold uppercase tracking-[0.22em] text-white/50">
                Map module
              </p>
            </div>
          </Reveal>
        </Container>
      </section>

      <Container className="py-16">
        <Card className="overflow-hidden bg-black text-white">
          <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1fr_520px] lg:items-center lg:p-10">
            <div>
              <Badge>Newsletter</Badge>
              <h2 className="mt-5 text-3xl font-semibold sm:text-5xl">
                Race alerts, records, and stories from the hard line.
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-white/[0.58]">
                Sign-up handling will be enabled after the approved email workflow is
                connected.
              </p>
            </div>
            <form
              className="grid gap-3 sm:grid-cols-[1fr_auto]"
              aria-label="Newsletter signup"
            >
              <input
                type="email"
                placeholder="Email address"
                className="h-12 rounded-md border border-white/[0.14] bg-white/[0.08] px-4 text-sm text-white placeholder:text-white/[0.42] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              />
              <button
                type="button"
                className="h-12 rounded-md bg-accent px-6 text-sm font-semibold text-white transition hover:bg-accent-hot focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Subscribe
              </button>
            </form>
          </div>
        </Card>
      </Container>

      <section className="border-t border-border bg-hero text-white">
        <Container className="py-20 text-center">
          <Medal className="mx-auto h-8 w-8 text-accent" />
          <h2 className="mx-auto mt-6 max-w-4xl text-4xl font-black uppercase leading-tight sm:text-6xl">
            Enter the championship archive.
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-white/60">
            Start with the first event slice, then expand toward the definitive global
            Hard Enduro platform.
          </p>
          <div className="mt-8 flex justify-center">
            <ButtonLink href="/events">
              Explore Championship <Zap className="ml-2 h-4 w-4" />
            </ButtonLink>
          </div>
        </Container>
      </section>
    </main>
  );
}
