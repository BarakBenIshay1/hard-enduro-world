import { Tx, LocalizedElement } from "@/components/i18n/language-provider";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

type BreadcrumbItem = {
  label: string;
  href?: string;
};

export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <LocalizedElement
      as="nav"
      aria-label="Breadcrumb"
      className="flex flex-wrap items-center gap-2 text-sm"
    >
      {items.map((item, index) => {
        const isLast = index === items.length - 1;

        return (
          <span key={`${item.label}-${index}`} className="inline-flex items-center gap-2">
            {item.href && !isLast ? (
              <Link
                href={item.href}
                className="text-foreground/58 transition hover:text-accent"
              >
                <Tx text={item.label} />
              </Link>
            ) : (
              <span className="font-medium text-foreground">
                <Tx text={item.label} />
              </span>
            )}
            {!isLast ? (
              <ChevronRight
                className="h-3.5 w-3.5 text-foreground/36"
                aria-hidden="true"
              />
            ) : null}
          </span>
        );
      })}
    </LocalizedElement>
  );
}
