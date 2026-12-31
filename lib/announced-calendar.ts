import { official2027Calendar } from "@/data/verified/official-2027-calendar";
import { resolveExplicitEventAlias } from "@/jobs/connectors/fim-calendar/aliases";
import { createSlug } from "@/lib/slug";

export type AnnouncedRound = (typeof official2027Calendar)[number];
type ExistingEvent = { name: string; slug: string; startDate: Date };
function nameKey(value: string) {
  const slug = createSlug(value).replace(/-2027$/, "");
  return resolveExplicitEventAlias(slug + "-2027") ?? slug + "-2027";
}

export function getUnlistedAnnouncedRounds(events: ExistingEvent[], now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  return official2027Calendar.filter(
    (round) =>
      round.endDate >= today &&
      !events.some(
        (event) =>
          event.startDate.getUTCFullYear() === 2027 &&
          [nameKey(event.slug), nameKey(event.name)].includes(nameKey(round.eventName)),
      ),
  );
}

export function formatAnnouncedRoundDates(round: AnnouncedRound) {
  const formatter = new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return formatter.formatRange(new Date(round.startDate), new Date(round.endDate));
}
