import {
  officialStandingArchive,
  official2026VisibleStandings,
} from "@/data/verified/official-standing-archive";
import { Card } from "@/components/ui/card";

export function OfficialStandingsArchive({ year }: { year?: number }) {
  const archive = officialStandingArchive.filter(
    (item) => year === undefined || year === item.year,
  );
  if (!archive.length) return null;
  return (
    <section className="mt-8 grid gap-4">
      <div>
        <h2 className="text-2xl font-black">Championship archive</h2>
        <p className="mt-2 text-sm text-foreground/70">
          Published source excerpts. These standings are separate from internally reviewed
          calculation versions and do not represent complete classifications.
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {archive.map((season) => (
          <Card key={season.year} className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl font-bold">{season.year}</h3>
              <a
                className="text-sm text-accent underline"
                href={season.source}
                target="_blank"
                rel="noreferrer"
              >
                {season.provisional ? "KTM race report" : "Championship archive"}
              </a>
            </div>
            {season.provisional && (
              <p className="mt-3 text-sm text-amber-400">
                Reported after eight rounds by KTM. The{" "}
                <a
                  className="underline"
                  href="https://fim-hardenduro.com/standings"
                  target="_blank"
                  rel="noreferrer"
                >
                  championship table
                </a>{" "}
                shows only six round columns and has different totals. Neither table is
                combined into a final publication.
              </p>
            )}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-foreground/60">
                  <tr>
                    {["Pos.", "Rider", "Nation", "Brand", "Pts"].map((label) => (
                      <th key={label} className="p-2">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {season.rows.map(([rider, country, brand, points], index) => (
                    <tr key={rider} className="border-t border-border">
                      <td className="p-2 font-bold text-accent">{index + 1}</td>
                      <td className="p-2 font-semibold">{rider}</td>
                      <td className="p-2">{country}</td>
                      <td className="p-2">{brand}</td>
                      <td className="p-2 tabular-nums">{points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ))}
        {(year === undefined || year === 2026) && (
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl font-bold">
                2026 organizer table · six visible rounds
              </h3>
              <a
                className="text-sm text-accent underline"
                href={official2026VisibleStandings.source}
                target="_blank"
                rel="noreferrer"
              >
                Official source
              </a>
            </div>
            <p className="mt-3 text-sm text-foreground/70">
              Checked {official2026VisibleStandings.checked}. Visible columns:{" "}
              {official2026VisibleStandings.rounds.join(", ")}. Not the confirmed
              eight-round totals.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-foreground/60">
                  <tr>
                    {["Pos.", "Rider", "Nation", "Pts"].map((label) => (
                      <th className="p-2" key={label}>
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {official2026VisibleStandings.rows.map(
                    ([rider, country, points], i) => (
                      <tr key={rider} className="border-t border-border">
                        <td className="p-2 font-bold text-accent">{i + 1}</td>
                        <td className="p-2 font-semibold">{rider}</td>
                        <td className="p-2">{country}</td>
                        <td className="p-2 tabular-nums">{points}</td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </section>
  );
}
