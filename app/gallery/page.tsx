import { Tx } from "@/components/i18n/language-provider";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { PageHero } from "@/components/ui/page-hero";
import { LicensedPhotoGrid } from "@/components/media/licensed-photo-grid";
import { prisma } from "@/lib/prisma";
import { publicEventWhere, publicMediaItemWhere } from "@/lib/results/public-filters";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Photo gallery",
  description:
    "Licensed Hard Enduro race photography with artist credit and source links.",
};

export default async function GalleryPage() {
  const photos = await prisma.mediaItem.findMany({
    where: { ...publicMediaItemWhere, type: "IMAGE", event: { is: publicEventWhere } },
    orderBy: [{ event: { startDate: "desc" } }, { title: "asc" }],
    include: { event: { select: { name: true, slug: true } } },
  });
  const groups = new Map<string, typeof photos>();
  for (const photo of photos) {
    const slug = photo.event?.slug ?? "";
    groups.set(slug, [...(groups.get(slug) ?? []), photo]);
  }
  return (
    <main className="min-h-screen bg-surface text-foreground">
      <PageHero
        compact
        eyebrow="Media"
        title="Race photography"
        description="Real, licensed event imagery. Every photograph includes its creator, original source and license."
      />
      <Container className="grid gap-10 py-10">
        {groups.size ? (
          Array.from(groups).map(([slug, images]) => (
            <section key={slug} className="grid gap-4">
              <Link
                href={"/events/" + slug}
                className="text-2xl font-black hover:text-accent"
              >
                {images[0].event?.name}
              </Link>
              <LicensedPhotoGrid items={images} />
            </section>
          ))
        ) : (
          <p>
            <Tx text={"No licensed photos have been published yet."} />
          </p>
        )}
      </Container>
    </main>
  );
}
