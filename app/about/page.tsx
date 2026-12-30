import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { PageHero } from "@/components/ui/page-hero";

export const metadata = { title: "About", alternates: { canonical: "/about" } };

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-surface text-foreground">
      <PageHero
        compact
        eyebrow="About"
        title="An independent Hard Enduro archive"
        description="Explore championship seasons, races, riders, machines and results in one place."
      />
      <Container className="grid gap-6 py-12">
        <Card className="p-6">
          <h2 className="text-2xl font-semibold">How the archive works</h2>
          <p className="mt-3 max-w-3xl leading-7 text-foreground/70">
            Public records are maintained through a review process. Missing results,
            timing, biographies and media are shown as unavailable rather than filled with
            estimates. Published records may be updated as more official evidence becomes
            available.
          </p>
          <p className="mt-3 max-w-3xl leading-7 text-foreground/70">
            Hard Enduro World is an independent data platform, not an official timing or
            governing-body service. For authoritative announcements, use the official
            source links on event pages.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href="/events">Browse events</ButtonLink>
            <ButtonLink href="/history" variant="secondary">
              Season archive
            </ButtonLink>
          </div>
        </Card>
      </Container>
    </main>
  );
}
