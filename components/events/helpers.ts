import { getReportedResultTeam } from "@/lib/results/reported-team";
import { ClipboardList, Download, Trophy, Users } from "lucide-react";
import type { StageTimingResult } from "@/components/stage-timing-table";
import type { VerifiedEventFact } from "@/data/verified/types";
import { formatOptional } from "@/lib/format";
import type {
  CrossLink,
  EventDetail,
  EventResult,
  EventStage,
  OfficialLinkItem,
} from "./types";

export const UNKNOWN_VERIFIED_VALUE = "Verified data coming soon";
export const VERIFIED_DATA_UNAVAILABLE = "Verified data not available";

export function mapTimingResults(
  results: EventStage["stageResults"],
): StageTimingResult[] {
  return results.map((result) => ({
    id: result.id,
    overallPosition: result.overallPosition,
    classPosition: result.classPosition,
    className: result.className,
    riderName: `${result.rider.firstName} ${result.rider.lastName}`,
    countryCode: result.rider.country?.isoCode ?? null,
    teamName: getReportedResultTeam(result.officialRawRow),
    manufacturerName:
      result.manufacturer?.name ?? result.motorcycle?.manufacturer.name ?? null,
    motorcycleName: result.motorcycle
      ? `${result.motorcycle.manufacturer.name} ${result.motorcycle.model}${
          result.motorcycle.year ? ` ${result.motorcycle.year}` : ""
        }`
      : null,
    totalTimeText: result.totalTimeText,
    totalTimeMs: result.totalTimeMs,
    gapToLeaderText: result.gapToLeaderText,
    gapToLeaderMs: result.gapToLeaderMs,
    penaltiesText: result.penaltiesText,
    penaltiesMs: result.penaltiesMs,
    status: result.status,
  }));
}

export function buildStageCard(stage: EventStage) {
  const finishedResults = stage.stageResults.filter(
    (result) => result.status === "FINISHED",
  );
  const winner = finishedResults.find((result) => result.overallPosition === 1);
  const bestTime = finishedResults
    .filter((result) => result.totalTimeMs !== null)
    .sort((a, b) => (a.totalTimeMs ?? 0) - (b.totalTimeMs ?? 0))[0];
  const dnfCount = stage.stageResults.filter((result) => result.status === "DNF").length;

  return {
    id: stage.id,
    slug: stage.slug,
    order: stage.stageOrder,
    type: stage.stageType,
    name: stage.name,
    distance: stage.distanceKm ? `${stage.distanceKm.toString()} km` : null,
    terrain: null,
    elevation: null,
    winner: winner ? winnerName(winner.rider) : null,
    bestTime: bestTime?.totalTimeText ?? null,
    dnfCount: String(dnfCount),
    resultCount: stage.stageResults.length,
  };
}

export function buildRiderCards(event: EventDetail) {
  return event.results.slice(0, 24).map((result) => {
    const standing = result.rider.standings.find(
      (item) => item.seasonId === event.seasonId,
    );

    return {
      slug: result.rider.slug,
      name: winnerName(result.rider),
      country: result.rider.country?.name ?? "Country TBC",
      team: getReportedResultTeam(result.officialRawRow) ?? "Not reported",
      manufacturer:
        result.manufacturer?.name ?? result.motorcycle?.manufacturer.name ?? "TBC",
      motorcycle: result.motorcycle
        ? `${result.motorcycle.manufacturer.name} ${result.motorcycle.model}`
        : "TBC",
      championshipPosition: standing?.position ? `P${standing.position}` : "Unranked",
    };
  });
}

export function buildCrossNavigation(event: EventDetail) {
  const riders: CrossLink[] = [];
  const manufacturers: CrossLink[] = [];
  const teams: CrossLink[] = [];
  const motorcycles: CrossLink[] = [];
  const seen = new Set<string>();

  event.results.forEach((result) => {
    addCrossLink(seen, riders, {
      label: winnerName(result.rider),
      href: `/riders/${result.rider.slug}`,
      detail: `Verified row: ${formatOptional(result.overallPosition)}`,
    });

    const manufacturer = result.manufacturer ?? result.motorcycle?.manufacturer ?? null;
    if (manufacturer) {
      addCrossLink(seen, manufacturers, {
        label: manufacturer.name,
        href: `/manufacturers/${manufacturer.slug}`,
        detail: "Linked from verified result row",
      });
    }

    const reportedTeam = getReportedResultTeam(result.officialRawRow);
    const team = result.rider.teamMemberships.find(
      (membership) => membership.team.name.toLowerCase() === reportedTeam?.toLowerCase(),
    )?.team;
    if (team) {
      addCrossLink(seen, teams, {
        label: team.name,
        href: `/teams/${team.slug}`,
        detail: "Team reported in the race classification",
      });
    }

    if (result.motorcycle) {
      addCrossLink(seen, motorcycles, {
        label: `${result.motorcycle.manufacturer.name} ${result.motorcycle.model}`,
        href: `/motorcycles/${result.motorcycle.slug}`,
        detail: result.motorcycle.year
          ? `${result.motorcycle.year} model`
          : "Linked from verified result row",
      });
    }
  });

  return { riders, manufacturers, teams, motorcycles };
}

function addCrossLink(seen: Set<string>, links: CrossLink[], link: CrossLink) {
  if (seen.has(link.href)) {
    return;
  }

  seen.add(link.href);
  links.push(link);
}

export function buildManufacturerRows(results: EventResult[]) {
  const map = new Map<
    string,
    { name: string; entries: number; best: number; wins: number; podiums: number }
  >();

  results.forEach((result) => {
    const name =
      result.manufacturer?.name ?? result.motorcycle?.manufacturer.name ?? "TBC";
    const current = map.get(name) ?? {
      name,
      entries: 0,
      best: 999,
      wins: 0,
      podiums: 0,
    };
    current.entries += 1;
    current.best = Math.min(current.best, result.overallPosition ?? 999);
    current.wins += result.overallPosition === 1 ? 1 : 0;
    current.podiums += result.overallPosition && result.overallPosition <= 3 ? 1 : 0;
    map.set(name, current);
  });

  return Array.from(map.values())
    .sort((a, b) => a.best - b.best)
    .map((row) => ({
      ...row,
      bestResult: row.best === 999 ? "TBC" : `P${row.best}`,
    }));
}

export function buildTeamRows(results: EventResult[]) {
  const map = new Map<
    string,
    { name: string; entries: number; best: number; wins: number; podiums: number }
  >();

  results.forEach((result) => {
    const name = getReportedResultTeam(result.officialRawRow);
    if (!name) return;
    const current = map.get(name) ?? {
      name,
      entries: 0,
      best: 999,
      wins: 0,
      podiums: 0,
    };
    current.entries += 1;
    current.best = Math.min(current.best, result.overallPosition ?? 999);
    current.wins += result.overallPosition === 1 ? 1 : 0;
    current.podiums += result.overallPosition && result.overallPosition <= 3 ? 1 : 0;
    map.set(name, current);
  });

  return Array.from(map.values())
    .sort((a, b) => a.best - b.best)
    .map((row) => ({
      ...row,
      bestResult: row.best === 999 ? "TBC" : `P${row.best}`,
    }));
}

export function buildDocuments(event: EventDetail) {
  return [
    {
      icon: ClipboardList,
      title: "Regulations",
      description: "Regulations document link pending approved source tracking.",
      status: "Pending",
    },
    {
      icon: Users,
      title: "Entry list",
      description: `${event.results.length} rider entries available from published results.`,
      status: event.results.length ? "Available" : "Pending",
    },
    {
      icon: Trophy,
      title: "Final results",
      description: event.results.length
        ? "Reviewed classification rows are available."
        : "Final classification pending.",
      status: event.results.length ? "Available" : "Pending",
    },
    {
      icon: Download,
      title: "Download pack",
      description: "Approved document bundle pending.",
      status: "Pending",
    },
  ];
}

export function buildOfficialLinks(
  eventFact: VerifiedEventFact | null,
): OfficialLinkItem[] {
  if (!eventFact) {
    return [];
  }

  return [
    eventFact.officialWebsite ? { ...eventFact.officialWebsite, group: "Website" } : null,
    ...(eventFact.officialSocialLinks ?? []).map((link) => ({
      ...link,
      group: "Social",
    })),
    ...(eventFact.officialYoutubeLinks ?? []).map((link) => ({
      ...link,
      group: "YouTube",
    })),
    ...(eventFact.officialDocumentPlaceholders ?? []).map((link) => ({
      ...link,
      group: "Documents",
    })),
  ].filter((link) => link !== null);
}

export function calculateVerifiedCoverage(eventFact: VerifiedEventFact) {
  const trackedValues: Array<string | number | null | undefined> = [
    eventFact.verifiedWinner,
    eventFact.verifiedFinisherCount,
    eventFact.eventDescription?.value,
    eventFact.historySummary?.value,
    eventFact.terrainDescription?.value,
    eventFact.elevation?.value,
    eventFact.distance?.value,
    eventFact.checkpointCount?.value,
    eventFact.eventFormat?.value,
    eventFact.prologueExplanation?.value,
    eventFact.mainRaceExplanation?.value,
    eventFact.finishRate?.value,
    eventFact.weather?.value,
    eventFact.officialOrganizer?.value,
    eventFact.officialWebsite?.url,
    eventFact.participants?.registeredRiders.value,
    eventFact.participants?.confirmedStarters.value,
    eventFact.participants?.verifiedFinishers.value,
    eventFact.participants?.dnf.value,
    eventFact.participants?.dns.value,
    eventFact.participants?.dsq.value,
    eventFact.raceStatistics?.starters.value,
    eventFact.raceStatistics?.finishers.value,
    eventFact.raceStatistics?.finishRate.value,
    eventFact.raceStatistics?.longestStage.value,
    eventFact.raceStatistics?.totalDistance.value,
    eventFact.raceStatistics?.elevationGain.value,
    eventFact.raceStatistics?.checkpointCount.value,
  ];
  const verified = trackedValues.filter(
    (value) => value !== null && value !== undefined && value !== "",
  ).length;
  const total = trackedValues.length;

  return {
    verified,
    total,
    percentage: Math.round((verified / total) * 100),
  };
}

export function buildMediaStats(mediaItems: EventDetail["mediaItems"]) {
  return {
    images: mediaItems.filter((item) => item.type === "IMAGE").length,
    videos: mediaItems.filter((item) => item.type === "VIDEO" || item.type === "YOUTUBE")
      .length,
    documents: mediaItems.filter((item) => item.type === "DOCUMENT").length,
  };
}

export function getTeamName(rider: EventResult["rider"]) {
  return rider.teamMemberships[0]?.team.name ?? "Not reported";
}

export function winnerName(
  rider: { firstName: string; lastName: string } | null | undefined,
) {
  return rider ? `${rider.firstName} ${rider.lastName}` : "Pending";
}

export function buildOverview(event: EventDetail) {
  if (event.description) {
    return event.description;
  }

  const location = [event.city ?? event.venue, event.country?.name]
    .filter(Boolean)
    .join(", ");

  return location
    ? `${event.name} takes place in ${location}. Official overview text has not been published in this database yet.`
    : "Official overview text has not been published in this database yet.";
}

export function extractDescriptionField(description: string | null, label: string) {
  if (!description) {
    return "";
  }

  const match = description.match(new RegExp(`${label}:\\s*([^.]*)`, "i"));
  return match?.[1]?.trim() ?? "";
}

export function parseOptionalInt(value: string) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export function getTotalDistance(stages: EventStage[]) {
  const total = stages.reduce((sum, stage) => sum + Number(stage.distanceKm ?? 0), 0);
  return total > 0 ? `${Math.round(total)} km` : "Distance TBC";
}

export function getPodiumSweep(rows: Array<{ name: string; podiums: number }>) {
  const row = rows.find((item) => item.podiums >= 3);
  return row ? `${row.name} podium sweep` : "No podium sweep";
}
