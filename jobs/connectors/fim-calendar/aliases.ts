import { createSlug } from "@/lib/slug";
import { normalizeName } from "@/lib/source-intelligence";

export type FimCalendarEventAlias = {
  canonicalSlug: string;
  aliases: string[];
};

export const fimCalendarEventAliases: FimCalendarEventAlias[] = [
  {
    canonicalSlug: "abestone-hard-enduro-2026",
    aliases: [
      "Abestone",
      "Abestone 2026",
      "Abestone Hard Enduro",
      "Abestone Hard Enduro 2026",
      "abestone-2026",
      "abestone-hard-enduro-2026",
    ],
  },
  {
    canonicalSlug: "erzbergrodeo-2026",
    aliases: [
      "Red Bull Erzbergrodeo",
      "Red Bull Erzbergrodeo 2026",
      "Erzbergrodeo",
      "Erzbergrodeo 2026",
      "erzbergrodeo-2026",
      "red-bull-erzbergrodeo-2026",
    ],
  },
  {
    canonicalSlug: "hixpania-hard-enduro-2026",
    aliases: [
      "Hixpania",
      "Hixpania 2026",
      "Hixpania Hard Enduro",
      "Hixpania Hard Enduro 2026",
      "hixpania-2026",
      "hixpania-hard-enduro-2026",
    ],
  },
  {
    canonicalSlug: "sea-to-sky-2026",
    aliases: [
      "Sea2Sky",
      "Sea2Sky 2026",
      "Sea to Sky",
      "Sea to Sky 2026",
      "sea2sky-2026",
      "sea-to-sky-2026",
    ],
  },
];

const sponsorWords = new Set(["red", "bull", "fim", "official"]);

export function resolveExplicitEventAlias(value: string) {
  const normalized = normalizeAlias(value);
  const recurringAlias = resolveRecurringEventAlias(normalized);
  if (recurringAlias) return recurringAlias;

  return (
    fimCalendarEventAliases.find((entry) =>
      entry.aliases.some((alias) => normalizeAlias(alias) === normalized),
    )?.canonicalSlug ?? null
  );
}

export function normalizeSlug(value: string) {
  return createSlug(value);
}

export function sponsorlessEventKey(value: string, seasonYear: number) {
  return normalizeName(value)
    .split(" ")
    .filter((part) => part !== String(seasonYear))
    .filter((part) => !sponsorWords.has(part))
    .join(" ");
}

function normalizeAlias(value: string) {
  return createSlug(value.replace(/\s+/g, "-"));
}

function resolveRecurringEventAlias(normalized: string) {
  const year = normalized.match(/-(20\d{2})$/)?.[1];
  if (!year) return null;
  const base = normalized.replace(/-(20\d{2})$/, "");

  const recurringAliases: Record<string, string> = {
    abestone: "abestone-hard-enduro",
    "abestone-tbc": "abestone-hard-enduro",
    "abestone-hard-enduro": "abestone-hard-enduro",
    erzbergrodeo: "erzbergrodeo",
    "red-bull-erzbergrodeo": "erzbergrodeo",
    getzenrodeo: "getzenrodeo",
    "getzen-rodeo": "getzenrodeo",
    hixpania: "hixpania-hard-enduro",
    "24mx-hixpania-hard-enduro": "hixpania-hard-enduro",
    "hixpania-hard-enduro": "hixpania-hard-enduro",
    "red-bull-romaniacs": "red-bull-romaniacs",
    romaniacs: "red-bull-romaniacs",
    sea2sky: "sea-to-sky",
    "sea-to-sky": "sea-to-sky",
    "tennessee-knockout": "tennessee-knockout",
    "red-bull-tennessee-knockout": "tennessee-knockout",
    "valleys-extreme": "valleys-hard-enduro",
    "valleys-hard-enduro": "valleys-hard-enduro",
    "xross-hard-enduro": "xross-hard-enduro",
    "xross-hard-enduro-rally": "xross-hard-enduro",
  };

  const canonicalBase = recurringAliases[base];
  return canonicalBase ? `${canonicalBase}-${year}` : null;
}
