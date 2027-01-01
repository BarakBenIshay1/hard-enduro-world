"use client";

import { Tx } from "@/components/i18n/language-provider";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/logo";
import { Container } from "@/components/ui/container";

const footerGroups = [
  {
    title: "Platform",
    links: [
      { label: "About", href: "/about" },
      { label: "Search", href: "/search" },
    ],
  },
  {
    title: "Championship",
    links: [
      { label: "Race Live Center", href: "/future-events" },
      { label: "Events", href: "/events" },
      { label: "Riders", href: "/riders" },
      { label: "History", href: "/history" },
      { label: "Results", href: "/results" },
      { label: "Standings", href: "/standings" },
      { label: "Records", href: "/records" },
      { label: "Statistics", href: "/statistics" },
      { label: "Motorcycles", href: "/motorcycles" },
    ],
  },
  {
    title: "Media",
    links: [{ label: "Media", href: "/videos" }],
  },
];

export function SiteFooter() {
  const pathname = usePathname();

  if (pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <footer className="border-t border-border bg-black text-white">
      <Container className="grid gap-10 py-12 lg:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-5 max-w-md text-sm leading-6 text-white/58">
            <Tx
              text={
                "A premium data foundation for Hard Enduro seasons, events, timing, and championship history."
              }
            />
          </p>
        </div>

        <div className="grid gap-8 sm:grid-cols-3 lg:col-span-2">
          {footerGroups.map((group) => (
            <div key={group.title}>
              <h2 className="text-sm font-semibold uppercase tracking-[0.22em] text-accent">
                <Tx text={group.title} />
              </h2>
              <div className="mt-4 grid gap-2">
                {group.links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="text-sm text-white/58 transition hover:text-white"
                  >
                    <Tx text={link.label} />
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Container>

      <Container className="border-t border-white/10 py-8">
        <p className="text-xs text-white/42">
          © {new Date().getFullYear()}
          <Tx text={" Hard Enduro World. Independent data platform."} />
        </p>
      </Container>
    </footer>
  );
}
