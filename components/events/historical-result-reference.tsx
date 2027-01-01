import { Tx } from "@/components/i18n/language-provider";
import { officialCurrentResultLinks } from "@/data/verified/official-result-links";
import { historicalClassifications } from "@/data/verified/fim-historical-results";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";

export function HistoricalResultReference({
  slug,
  imported = false,
}: {
  slug: string;
  imported?: boolean;
}) {
  const reference = historicalClassifications.find((item) => item.slug === slug);
  const recent = officialCurrentResultLinks[slug];
  if (!reference && recent)
    return (
      <Container className="py-8">
        <Card className="grid gap-2 p-5">
          <h2 className="text-2xl font-black">
            <Tx text={"Published race classification"} />
          </h2>
          <p className="text-sm text-foreground/70">
            <Tx
              text={
                imported
                  ? "Reviewed rows are shown on this page. Open the timing source for the complete classification and any subsequent corrections."
                  : "The external source has a race classification. Its internal import and review are still pending."
              }
            />
          </p>
          <a
            className="text-accent underline"
            href={recent.url}
            target="_blank"
            rel="noreferrer"
          >
            <Tx text={recent.label} />
          </a>
          {recent.timing && (
            <a
              className="text-accent underline"
              href={recent.timing}
              target="_blank"
              rel="noreferrer"
            >
              <Tx text={"Full timing system"} />
            </a>
          )}
        </Card>
      </Container>
    );
  if (!reference) return null;
  return (
    <Container className="py-8">
      <Card className="p-5">
        <h2 className="text-2xl font-black">
          <Tx text={"Official result excerpt"} />
          {reference.className ? " · " + reference.className : ""}
        </h2>
        <p className="mt-2 text-sm text-foreground/70">
          <Tx
            text={
              imported
                ? "Reviewed classification rows are shown on this page. The source is a partial excerpt, not the complete field; unreported finish status, points and times are not inferred."
                : "The source reports these positions. This is a partial classification, not an approved full result set. Unresolved times and statuses are not guessed."
            }
          />
        </p>
        <a
          className="mt-3 inline-block text-sm text-accent underline"
          href={reference.sourceUrl}
          target="_blank"
          rel="noreferrer"
        >
          <Tx text={"Read the original classification"} />
        </a>
        {!imported && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-foreground/60">
                <tr>
                  {["Pos.", "Rider", "Brand", "Reported time", "Finish"].map((label) => (
                    <th className="p-2" key={label}>
                      <Tx text={label} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {reference.rows.map(([rider, brand, time, finished], i) => (
                  <tr className="border-t border-border" key={rider}>
                    <td className="p-2 font-bold text-accent">{i + 1}</td>
                    <td className="p-2 font-semibold">{rider}</td>
                    <td className="p-2">{brand || "—"}</td>
                    <td className="p-2 tabular-nums">{time ?? "—"}</td>
                    <td className="p-2">
                      <Tx text={finished ? "Finished" : "Not verified"} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </Container>
  );
}
