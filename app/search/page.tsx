import { Tx, LocalizedElement } from "@/components/i18n/language-provider";
import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";
import { normalizeSearchQuery, searchPublicArchive } from "@/db/search";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Search",
  robots: { index: false, follow: true },
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const query = normalizeSearchQuery((await searchParams).q);
  const hits = await searchPublicArchive(query);
  return (
    <main className="min-h-screen bg-surface text-foreground">
      <PageHero
        compact
        eyebrow="Archive"
        title="Search Hard Enduro"
        description="Find public events, riders, teams, manufacturers and motorcycles."
      />
      <Container className="grid gap-6 py-12">
        <form
          action="/search"
          method="get"
          role="search"
          className="flex flex-wrap gap-3"
        >
          <label htmlFor="archive-search" className="sr-only">
            <Tx text={"Search archive"} />
          </label>
          <LocalizedElement
            as="input"
            id="archive-search"
            name="q"
            type="search"
            defaultValue={query}
            maxLength={100}
            minLength={2}
            required
            placeholder="Try Erzbergrodeo or a rider name"
            className="min-w-0 flex-1 rounded-md border border-border bg-surface-muted px-4 py-3 text-foreground focus:outline-accent"
          />
          <Button type="submit">
            <Search className="mr-2 h-4 w-4" />
            <Tx text={" Search"} />
          </Button>
        </form>
        {query.length < 2 ? (
          <EmptyState
            title="Find your next result"
            description="Enter at least two characters to search the public archive."
          />
        ) : hits.length === 0 ? (
          <EmptyState
            title="No matching entries"
            description="Try a different term or a shorter name."
          />
        ) : (
          <LocalizedElement
            as="section"
            aria-label="Search results"
            className="grid gap-3"
          >
            <p className="text-sm text-foreground/60">
              {hits.length}
              <Tx text={" matching entries (up to 12 per category)"} />
            </p>
            {hits.map((hit) => (
              <Link key={hit.href} href={hit.href} className="group">
                <Card className="flex items-center justify-between gap-3 p-4 transition group-hover:border-accent">
                  <h2 className="font-semibold group-hover:text-accent">
                    <Tx text={hit.label} />
                  </h2>
                  <span className="text-sm text-foreground/60">{hit.type}</span>
                </Card>
              </Link>
            ))}
          </LocalizedElement>
        )}
      </Container>
    </main>
  );
}
