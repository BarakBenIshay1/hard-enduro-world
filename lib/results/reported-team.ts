// The team in a classification is not necessarily the rider's current team.
export function getReportedResultTeam(raw: unknown): string | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const source = raw as Record<string, unknown>;
  const value = source.Team ?? source.team;
  if (typeof value === "string" && value.trim() && value.trim() !== "-")
    return value.trim();
  if (Array.isArray(source.fields) && Array.isArray(source.values)) {
    const index = source.fields.findIndex((field) => field === "Team");
    const team = source.values[index];
    if (typeof team === "string" && team.trim() && team.trim() !== "-")
      return team.trim();
  }
  return null;
}

// The entrant's race flag may differ from the profile country. Prefer the
// official timing row when rendering a race result, without rewriting profiles.
export function getReportedResultCountryCode(raw: unknown): string | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const source = raw as Record<string, unknown>;
  if (!Array.isArray(source.fields) || !Array.isArray(source.values)) return null;
  const index = source.fields.findIndex((field) => field === "NATION.FLAG");
  const flag = source.values[index];
  return typeof flag === "string"
    ? (flag.match(/flags\/([A-Z]{2})\.svg/i)?.[1]?.toUpperCase() ?? null)
    : null;
}
