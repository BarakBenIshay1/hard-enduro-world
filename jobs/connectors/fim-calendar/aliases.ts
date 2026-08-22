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
