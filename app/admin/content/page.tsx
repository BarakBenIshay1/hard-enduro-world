import type { Metadata } from "next";
import Link from "next/link";
import { Bike, CalendarDays, Factory, Image, Users, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { getAdminAccessContext } from "@/lib/admin/access";
import { canManageEvents } from "@/lib/admin/event-cms";

export const metadata: Metadata = {
  title: "Site content editor",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

const sections = [
  {
    title: "Events",
    hebrew: "תחרויות",
    description:
      "Edit dates, details, posters and gallery photos. Create or archive events.",
    href: "/admin/events",
    icon: CalendarDays,
  },
  {
    title: "Riders",
    hebrew: "רוכבים",
    description: "Edit profiles, portraits and gallery images. Add or archive riders.",
    href: "/admin/riders",
    icon: Users,
  },
  {
    title: "Teams",
    hebrew: "קבוצות",
    description: "Manage team details, logos and records.",
    href: "/admin/teams",
    icon: ShieldCheck,
  },
  {
    title: "Manufacturers",
    hebrew: "יצרנים",
    description: "Manage brands, logos and manufacturer profiles.",
    href: "/admin/manufacturers",
    icon: Factory,
  },
  {
    title: "Motorcycles",
    hebrew: "אופנועים",
    description: "Manage motorcycle images, specifications and models.",
    href: "/admin/motorcycles",
    icon: Bike,
  },
  {
    title: "Media rights",
    hebrew: "מדיה והרשאות פרסום",
    description:
      "Review credits, sources and public-display permissions for shared media.",
    href: "/admin/media",
    icon: Image,
  },
];

export default async function ContentEditor() {
  const access = await getAdminAccessContext();
  const manage = canManageEvents(access.role);
  return (
    <section className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">
            Content management
          </p>
          <h1 className="mt-2 text-3xl font-black lg:text-5xl">Site content editor</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-foreground/70">
            Choose a section to update website records and images. Content changes use the
            existing permission and audit system.
          </p>
          <p
            lang="he"
            dir="rtl"
            className="mt-3 max-w-2xl text-sm leading-6 text-foreground/70 text-left"
          >
            בחר קטגוריה, פתח רשומה, הוסף או החלף תמונה ושמור. אפשר גם להסתיר תמונה מקושרת
            או להעביר רשומה לארכיון. שינויי עיצוב ומבנה האתר אינם חלק מעורך התוכן.
          </p>
        </div>
        <Link
          href="/"
          className="rounded-md border border-border bg-card px-4 py-2 text-sm font-bold"
        >
          View public site
        </Link>
      </div>
      {!manage && (
        <Card className="p-4 text-sm">
          Your current role is read-only for content edits.
        </Card>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {sections.map(({ icon: Icon, ...section }) => (
          <Link
            key={section.href}
            href={section.href}
            className="group grid gap-3 rounded-md border border-border bg-card p-5 transition hover:border-accent"
          >
            <Icon className="h-6 w-6 text-accent" aria-hidden="true" />
            <h2 className="text-xl font-black">
              {section.title}{" "}
              <span className="text-sm font-semibold text-foreground/60" lang="he">
                {section.hebrew}
              </span>
            </h2>
            <p className="text-sm leading-6 text-foreground/70">{section.description}</p>
            <span className="text-sm font-bold text-accent group-hover:underline">
              Open editor
            </span>
          </Link>
        ))}
      </div>
      <Card className="p-5">
        <h2 className="text-lg font-black">How to update a photo</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-foreground/75">
          <li>Open Events or Riders and select a record.</li>
          <li>
            Use the image upload field to replace its main photo, then save the record.
          </li>
          <li>
            Use the Linked photos panel to add an approved source image, or hide and
            restore a linked photo for that specific record.
          </li>
        </ol>
      </Card>
    </section>
  );
}
