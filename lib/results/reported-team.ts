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
