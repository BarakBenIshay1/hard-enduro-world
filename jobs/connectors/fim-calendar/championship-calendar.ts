import type { RawFimCalendarItem } from "./types";

export const championshipCalendarUrl = "https://fim-hardenduro.com/calendar";
export const championshipCalendarSourceId = "official-hard-enduro-world-championship";

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const countryCodes: Record<string, string> = {
  "United Kingdom": "GB",
  Portugal: "PT",
  Italy: "IT",
  "United States": "US",
  Sweden: "SE",
  Spain: "ES",
  Türkiye: "TR",
  Germany: "DE",
  France: "FR",
  Austria: "AT",
  Romania: "RO",
  Serbia: "RS",
  Canada: "CA",
  "South Africa": "ZA",
  Turkey: "TR",
  Lesotho: "LS",
};

function text(value: string) {
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&ndash;|&#8211;/g, "–")
    .trim();
}

function date(year: number, month: string, day: string) {
  const m = months.indexOf(month) + 1;
  const d = Number(day);
  const iso = `${year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  if (!m || d < 1 || d > 31 || new Date(iso).toISOString().slice(0, 10) !== iso) {
    throw new Error("Invalid calendar date.");
  }
  return iso;
}

// The visible current-season list is authoritative. The page also contains older
// JSON-LD/archives, so never infer the season from the server's current year.
export function parseChampionshipCalendar(html: string) {
  const heading = /<h1\b[^>]*>\s*The (20\d{2}) Calendar\s*<\/h1>/i.exec(html);
  if (!heading) throw new Error("Official calendar season heading not recognized.");
  const seasonYear = Number(heading[1]);
  const source = html.slice(heading.index! + heading[0].length);
  const list = /<ol\b[^>]*>([\s\S]*?)<\/ol>/i.exec(source);
  if (!list) throw new Error("Official calendar list missing.");
  const rows = [...list[1].matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)];
  if (rows.length < 1 || rows.length > 40) throw new Error("Invalid calendar list size.");

  const items = rows.map(([, row], index): RawFimCalendarItem => {
    const round =
      /<span\b[^>]*class="[^"]*\bfont-display\b[^"]*"[^>]*>\s*(\d+)\s*<\/span>/i.exec(
        row,
      );
    const name =
      /<span\b[^>]*class="[^"]*\bfont-display\b[^"]*\buppercase\b[^"]*"[^>]*>([^<]+)<\/span>/i.exec(
        row,
      );
    const country =
      /<span\b[^>]*class="[^"]*\btracking-widest\b[^"]*"[^>]*>([\s\S]*?)<\/span>/i.exec(
        row,
      );
    const range =
      /<span\b[^>]*class="[^"]*\bfont-mono\b[^"]*"[^>]*>([^<]+)<\/span>/i.exec(row);
    if (!round || Number(round[1]) !== index + 1 || !name || !country || !range) {
      throw new Error("Unrecognized calendar round; no partial import performed.");
    }
    const [countryName, location] = text(country[1]).split(/\s*·\s*/);
    const code = countryCodes[countryName];
    const dates = /^(\d{1,2})(?:\s+([A-Za-z]+))?\s*[–—-]\s*(\d{1,2})\s+([A-Za-z]+)$/.exec(
      text(range[1]),
    );
    if (!code || !dates) throw new Error("Calendar country or date range unrecognized.");
    const startDate = date(seasonYear, dates[2] ?? dates[4], dates[1]);
    const endDate = date(seasonYear, dates[4], dates[3]);
    if (endDate < startDate) throw new Error("Calendar end before start.");
    const hasLink = /<a\b[^>]*href="([^"]+)"/i.exec(row);
    const officialUrl = hasLink
      ? new URL(hasLink[1], championshipCalendarUrl)
      : new URL(championshipCalendarUrl);
    if (officialUrl.protocol !== "https:" || officialUrl.username || officialUrl.password)
      throw new Error("Invalid event URL.");
    return {
      eventName: text(name[1]),
      seasonYear,
      roundNumber: index + 1,
      country: countryName,
      countryCode: code,
      location: location || null,
      startDate,
      endDate,
      status: "scheduled",
      officialUrl: officialUrl.href,
      sourceUrl: championshipCalendarUrl,
      notes: "Announced championship calendar; date only, exact start time unverified.",
    };
  });
  if (new Set(items.map((item) => item.eventName)).size !== items.length)
    throw new Error("Duplicate calendar events.");
  return { seasonYear, items };
}
