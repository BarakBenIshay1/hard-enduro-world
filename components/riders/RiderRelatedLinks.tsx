import { Tx } from "@/components/i18n/language-provider";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/section-title";

export type RiderRelatedLink = {
  label: string;
  href: string;
  type: string;
};

export function RiderRelatedLinks({ links }: { links: RiderRelatedLink[] }) {
  if (links.length === 0) {
    return (
      <section>
        <SectionTitle
          eyebrow="Related Links"
          title="Connected records"
          description="Team, manufacturer, motorcycle, and event links connected to this rider."
        />
        <Card className="mt-6 p-4 text-sm font-semibold text-foreground/[0.62]">
          <Tx text={"Verified data coming soon."} />
        </Card>
      </section>
    );
  }

  return (
    <section>
      <SectionTitle
        eyebrow="Related Links"
        title="Connected records"
        description="Team, manufacturer, motorcycle, and event links connected to this rider."
      />
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {links.map((link) => (
          <Link
            key={`${link.type}-${link.href}`}
            href={link.href}
            className="group rounded-md border border-border bg-surface-muted p-4 transition hover:border-accent hover:bg-accent/10"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground/[0.48]">
              {link.type}
            </p>
            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="font-semibold">
                <Tx text={link.label} />
              </span>
              <ArrowRight
                className="h-4 w-4 text-accent transition group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
