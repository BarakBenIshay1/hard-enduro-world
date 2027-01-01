import { Tx } from "@/components/i18n/language-provider";
import {
  officialStandingArchive,
  official2026VisibleStandings,
  official2026Champions,
  official2026JuniorFinal,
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
        <h2 className="text-2xl font-black">
          <Tx text={"Championship archive"} />
        </h2>
        <p className="mt-2 text-sm text-foreground/70">
          <Tx
            text={
              "Published source excerpts. These standings are separate from internally reviewed calculation versions and do not represent complete classifications."
            }
          />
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
                <Tx
                  text={season.provisional ? "KTM race report" : "Championship archive"}
                />
              </a>
            </div>
            {season.provisional && (
              <p className="mt-3 text-sm text-amber-400">
                <Tx text={"Reported after eight rounds by KTM. The"} />{" "}
                <a
                  className="underline"
                  href="https://fim-hardenduro.com/standings"
                  target="_blank"
                  rel="noreferrer"
                >
                  <Tx text={"championship table"} />
                </a>{" "}
                <Tx
                  text={
                    "shows only six round columns and has different totals. Neither table is combined into a final publication."
                  }
                />
              </p>
            )}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-foreground/60">
                  <tr>
                    {["Pos.", "Rider", "Nation", "Brand", "Pts"].map((label) => (
                      <th key={label} className="p-2">
                        <Tx text={label} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {season.rows.map(([rider, country, brand, points], index) => (
                    <tr key={rider} className="border-t border-border">
                      <td className="p-2 font-bold text-accent">{index + 1}</td>
                      <td className="p-2 font-semibold">{rider}</td>
                      <td className="p-2">
                        <Tx text={country} />
                      </td>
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
                <Tx text={"2026 confirmed champions"} />
              </h3>
              <a
                className="text-sm text-accent underline"
                href="https://fim-hardenduro.com/standings/history"
                target="_blank"
                rel="noreferrer"
              >
                <Tx text={"Official history"} />
              </a>
            </div>
            <dl className="mt-4 divide-y divide-border">
              {official2026Champions.map(([category, rider, source]) => (
                <div key={category} className="flex flex-wrap justify-between gap-2 py-3">
                  <dt className="text-sm text-foreground/70">
                    <Tx text={category} />
                  </dt>
                  <dd>
                    <a
                      href={source}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold underline decoration-accent"
                    >
                      {rider}
                    </a>
                  </dd>
                </div>
              ))}
            </dl>
            <h4 className="mt-4 font-bold">
              <Tx text={"Junior final title duel"} />
            </h4>
            <p className="mt-2 text-sm text-foreground/70">
              <Tx text={"Final points explicitly reported by the"} />{" "}
              <a
                href={official2026JuniorFinal.source}
                className="underline"
                target="_blank"
                rel="noreferrer"
              >
                <Tx text={"championship organizer"} />
              </a>
              <Tx text={"; not a complete ranking."} />
            </p>
            <ol className="mt-2 divide-y divide-border">
              {official2026JuniorFinal.rows.map(([rider, points], i) => (
                <li key={rider} className="flex justify-between gap-3 py-2 text-sm">
                  <span>
                    {i + 1}. {rider}
                  </span>
                  <strong>
                    {points}
                    <Tx text={" pts"} />
                  </strong>
                </li>
              ))}
            </ol>
          </Card>
        )}
        {(year === undefined || year === 2026) && (
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl font-bold">
                <Tx text={"2026 organizer table · six visible rounds"} />
              </h3>
              <a
                className="text-sm text-accent underline"
                href={official2026VisibleStandings.source}
                target="_blank"
                rel="noreferrer"
              >
                <Tx text={"Official source"} />
              </a>
            </div>
            <p className="mt-3 text-sm text-foreground/70">
              <Tx text={"Checked "} />
              {official2026VisibleStandings.checked}
              <Tx text={". Visible columns:"} />{" "}
              {official2026VisibleStandings.rounds.join(", ")}
              <Tx text={". Not the confirmed eight-round totals."} />
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-foreground/60">
                  <tr>
                    {["Pos.", "Rider", "Nation", "Pts"].map((label) => (
                      <th className="p-2" key={label}>
                        <Tx text={label} />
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
                        <td className="p-2">
                          <Tx text={country} />
                        </td>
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
