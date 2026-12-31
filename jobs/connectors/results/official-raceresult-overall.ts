import type { ResultStatus } from "@prisma/client";
import type {
  NormalizedOverallResultProposal,
  OverallResultsSourceConfig,
} from "./overall-types";

export type OfficialTimingTarget = {
  eventId: string;
  tab: string;
  listName: string;
  eventSlug: string;
  eventName: string;
  className: string | null;
  riderNameOrder: "first-last" | "last-first";
  requireFimEntry: boolean;
};

type TimingListResponse = {
  DataFields?: string[];
  data?: unknown;
  error?: string;
};

export const officialTimingTargets: OfficialTimingTarget[] = [
  {
    eventId: "385311",
    tab: "main",
    listName: "03_PM_Race|11_PM_Main_LIVE",
    eventSlug: "alestrem-2026",
    eventName: "Alestrem",
    className: null,
    riderNameOrder: "last-first",
    requireFimEntry: true,
  },
  {
    eventId: "395269",
    tab: "main",
    listName: "03_ExtremePenafiel|01_EP_LIVE_HEWC",
    eventSlug: "xl-lagares-2026",
    eventName: "XL Lagares 2026",
    className: "HEWC",
    riderNameOrder: "last-first",
    requireFimEntry: true,
  },
  {
    eventId: "402902",
    tab: "results",
    listName: "FIM|11_FIM_Points_HEWC",
    eventSlug: "silver-kings-2026",
    eventName: "Silver Kings",
    className: "HEWC",
    riderNameOrder: "last-first",
    requireFimEntry: true,
  },
  {
    eventId: "414992",
    tab: "results",
    listName: "09_GoldMain|01_GoldMain_LIVE",
    eventSlug: "forza-orza-2026",
    eventName: "Forza Orza",
    className: "HEWC",
    riderNameOrder: "first-last",
    requireFimEntry: true,
  },
];

export async function fetchOfficialTimingOverallResults(target: OfficialTimingTarget) {
  const pageUrl = `https://my.raceresult.com/${target.eventId}/${target.tab}`;
  const configResponse = await fetch(`${pageUrl}/config`, {
    headers: { "user-agent": "HardEnduroWorld/official-raceresult-overall-v1" },
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });
  if (!configResponse.ok) {
    throw new Error(`Official timing config failed: HTTP ${configResponse.status}`);
  }
  const config = (await configResponse.json()) as { key?: string };
  if (!config.key) throw new Error("Official timing config did not contain a list key.");

  const listUrl = new URL(`${pageUrl}/list`);
  listUrl.searchParams.set("key", config.key);
  listUrl.searchParams.set("listname", target.listName);
  const listResponse = await fetch(listUrl, {
    headers: { "user-agent": "HardEnduroWorld/official-raceresult-overall-v1" },
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });
  const rawContent = await listResponse.text();
  if (!listResponse.ok) {
    throw new Error(`Official timing list failed: HTTP ${listResponse.status}`);
  }

  const parsed = JSON.parse(rawContent) as TimingListResponse;
  if (parsed.error) throw new Error(`Official timing list failed: ${parsed.error}`);
  const rows = normalizeOfficialTimingRows(parsed, target, pageUrl);
  if (rows.length === 0)
    throw new Error("Official timing source returned no usable rows.");
  return {
    config: {
      sourceId: `official-raceresult-${target.eventId}`,
      sourceName: `Official race result timing - ${target.eventName}`,
      sourceUrl: pageUrl,
      eventSlug: target.eventSlug,
      seasonYear: 2026,
      inputType: "official-fetch",
    } satisfies OverallResultsSourceConfig,
    rawContent,
    contentType: listResponse.headers.get("content-type"),
    statusCode: listResponse.status,
    finalUrl: listUrl.toString(),
    fetchedAt: new Date(),
    rows,
  };
}

export function normalizeOfficialTimingRows(
  payload: TimingListResponse,
  target: OfficialTimingTarget,
  sourceUrl: string,
): NormalizedOverallResultProposal[] {
  const fields = payload.DataFields ?? [];
  const rows = flattenResultRows(payload.data);
  const seen = new Set<string>();

  return rows.flatMap((values) => {
    const row = Object.fromEntries(fields.map((field, index) => [field, values[index]]));
    const sourceRowId = stringValue(row.BIB) ?? stringValue(row.ID);
    const fimEntry = stringValueByPattern(row, /ShowFIMPri/i);
    if (!sourceRowId || (target.requireFimEntry && !fimEntry)) return [];

    const rawName = stringValueByPattern(row, /DisplayName|DisplayEventStartNr/i);
    const riderName = normalizeRiderName(rawName, target.riderNameOrder);
    const position = integerValueByPattern(row, /RANK/i);
    if (!riderName || !position) return [];

    const identity = `${target.eventId}:${target.listName}:${sourceRowId}`;
    if (seen.has(identity)) return [];
    seen.add(identity);

    const sourceClass = stringValueByPattern(row, /^Category$/i);
    const className = normalizeClassName(target.className ?? sourceClass);
    const finishMarker = stringValueByPattern(row, /TIME1219|Last CP/i);
    const status = normalizeStatus(
      stringValueByPattern(row, /Status|Info/i),
      finishMarker,
    );
    const manufacturer = normalizeManufacturer(stringValueByPattern(row, /^Bike$/i));

    return [
      {
        sourceRowId: identity,
        sourceId: `official-raceresult-${target.eventId}`,
        eventSlug: target.eventSlug,
        eventName: target.eventName,
        seasonYear: 2026,
        riderSlug: null,
        riderName,
        countryCode: normalizeCountryCode(stringValueByPattern(row, /NATION\.FLAG/i)),
        position,
        status,
        manufacturer,
        motorcycle: null,
        team: stringValueByPattern(row, /^(Club|Team)$|Club>0;Club;Team/i),
        totalTimeText: stringValueByPattern(
          row,
          /TIME1000\.TEXT|TIME4000\.TEXT|Race Time/i,
        ),
        gapToLeaderText: stringValueByPattern(row, /GapTimeTop|Gap.*P1/i),
        gapToPreviousText: null,
        className,
        officialSourceUrl: sourceUrl,
        officialRawRow: {
          timingEventId: target.eventId,
          timingTab: target.tab,
          timingListName: target.listName,
          fields,
          values,
        },
      },
    ];
  });
}

function flattenResultRows(value: unknown): string[][] {
  if (!value || typeof value !== "object") return [];
  if (Array.isArray(value)) {
    if (value.every((entry) => Array.isArray(entry))) {
      return value.filter((entry): entry is string[] =>
        entry.every((cell) => typeof cell === "string"),
      );
    }
    return value.flatMap(flattenResultRows);
  }
  return Object.values(value).flatMap(flattenResultRows);
}

function stringValue(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function stringValueByPattern(row: Record<string, string>, pattern: RegExp) {
  const entry = Object.entries(row).find(([field]) => pattern.test(field));
  return stringValue(entry?.[1]);
}

function integerValueByPattern(row: Record<string, string>, pattern: RegExp) {
  const value = stringValueByPattern(row, pattern)?.replace(/[^0-9-]/g, "");
  if (!value || !Number.isInteger(Number(value)) || Number(value) < 1) return null;
  return Number(value);
}

function normalizeRiderName(
  value: string | null,
  order: OfficialTimingTarget["riderNameOrder"],
) {
  if (!value) return null;
  const withoutBib = value.replace(/^\s*\d+\s*-\s*/, "").trim();
  const parts = withoutBib.split(",").map((part) => part.trim());
  if (parts.length !== 2) return withoutBib;
  return order === "last-first" ? `${parts[1]} ${parts[0]}` : `${parts[0]} ${parts[1]}`;
}

function normalizeClassName(value: string | null) {
  if (!value) return null;
  const normalized = value.toUpperCase();
  if (normalized === "GOLD") return "HEWC";
  return normalized;
}

function normalizeStatus(
  value: string | null,
  finishMarker: string | null,
): ResultStatus {
  const normalized = value?.toUpperCase() ?? "";
  if (normalized.includes("DNS") || normalized.includes("NOT STARTED")) return "DNS";
  if (normalized.includes("DSQ") || normalized.includes("DISQUAL")) return "DSQ";
  if (normalized.includes("DNF") || normalized.includes("DID NOT FINISH")) return "DNF";
  if (finishMarker?.toUpperCase() === "FINISH") return "FINISHED";
  return "UNKNOWN";
}

function normalizeCountryCode(value: string | null) {
  return value?.match(/flags\/([A-Z]{2})\.svg/i)?.[1]?.toUpperCase() ?? null;
}

function normalizeManufacturer(value: string | null) {
  if (!value) return null;
  const aliases: Record<string, string> = {
    HQV: "Husqvarna",
    HUSQVARNA: "Husqvarna",
    KTM: "KTM",
    GASGAS: "GASGAS",
    SHERCO: "Sherco",
    BETA: "Beta",
    RIEJU: "Rieju",
    STARK: "Stark Future",
  };
  return aliases[value.toUpperCase()] ?? value;
}
