import { Tx, LocalizedElement } from "@/components/i18n/language-provider";
import type { MediaItem } from "@prisma/client";
import { safeHttpsUrl } from "@/lib/admin/media-rights";

export function LicensedPhotoGrid({ items }: { items: MediaItem[] }) {
  const photos = items.filter(
    (item) =>
      item.type === "IMAGE" &&
      item.publicDisplayAllowed &&
      !item.archivedAt &&
      safeHttpsUrl(item.url) &&
      safeHttpsUrl(item.sourcePageUrl) &&
      item.creditText &&
      item.copyrightOwner,
  );
  if (!photos.length)
    return (
      <p className="text-sm text-foreground/70">
        <Tx text={"No licensed photos available for this event yet."} />
      </p>
    );
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {photos.map((photo) => {
        const source = safeHttpsUrl(photo.sourcePageUrl)!;
        const license = safeHttpsUrl(photo.license);
        return (
          <figure
            key={photo.id}
            className="overflow-hidden rounded-lg border border-border bg-card"
          >
            <a
              href={source.href}
              target="_blank"
              rel="noreferrer"
              className="block bg-black"
            >
              {/* Licensed source preview; retain aspect ratio and do not generate derivatives. */}
              <LocalizedElement
                as="img"
                src={photo.url}
                alt={photo.altText ?? photo.title ?? "Hard Enduro race photo"}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-64 w-full object-contain"
              />
            </a>
            <figcaption className="grid gap-2 p-4">
              <span className="font-bold">
                <Tx text={photo.title} />
              </span>
              <span className="text-xs text-foreground/70">{photo.creditText}</span>
              <div className="flex flex-wrap gap-3 text-xs">
                <a
                  className="text-accent underline"
                  href={source.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Tx text={"Original and attribution"} />
                </a>
                {license && (
                  <a
                    className="text-accent underline"
                    href={license.href}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Tx text={"License"} />
                  </a>
                )}
              </div>
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}
