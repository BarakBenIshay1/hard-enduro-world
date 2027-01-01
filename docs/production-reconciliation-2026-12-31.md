# Production reconciliation — 2026-12-31

## Verified changes

- Nine official 2027 calendar rounds were independently matched against the organizer calendar, reviewed and applied.
- 560 additional Result rows were applied: 87 historical excerpt rows, 71 previously unresolved RaceResult 2026 rows, and all 402 rows in three official 2026 HTML classifications (Abestone Gold 47, Roof of Africa Gold 43, Sea to Sky 312). Each result has an official SourceLink and a reviewed application trail.
- 373 minimal rider entities and two manufacturers were created from verified source identities. Country, biography, model, media and unreported status/points are not inferred. 88 official Abestone/Roof entry rows were matched by bib and name, filling 45 previously missing country fields without changing any existing country. Several shortened names were reconciled from matching official race numbers and corroborating evidence; Luke Walker is distinct from Luke John Walker.
- Hixpania 2022 position ten was preserved with an unknown manufacturer because the FIM report and the manufacturer report disagree. The original raw row and both source references are retained.
- Three Sea to Sky rows share position 44, time 4:32:59.90, checkpoint 13, and gap -3 CP in the official table; the source tie is preserved.
- 14 further individually licensed Commons photographs were approved for display with creator, source and CC BY-SA 4.0 attribution (22 licensed image records total).
- 2026 standings evidence visibly contains six round columns, although the organizer heading describes final standings. It is displayed separately from the eight-round KTM race report and stored for review; no final calculated publication was invented.
- Eight venue/location clearing proposals and four invalid zero-point standings proposals were rejected rather than damaging existing data.

## Remaining safeguards and limitations

- All known overall-result review rows above are applied or superseded. This is not a complete historical race database: full older classifications and missing race stages require additional authoritative data.
- 38 older event removal recommendations are still awaiting event-specific evidence; a championship calendar omission does not prove that an independent race was cancelled or never occurred.
- 19 point-component proposals are blocked by missing compatible stage/classification evidence.
- 20 daily review-only cron targets are configured. The standings monitor verifies and records source evidence; it does not publish a conflicting or incomplete classification. The first scheduled production run still needs observation.
- Images outside the verified Commons set require publication rights. The official videos remain outbound source links.
- Authenticated administrator acceptance and physical-device acceptance are not represented by the automated tests.

The production code preserves reviewed records and source lineage. All public pages and the protected cron route must continue to be checked following deployment.

## Follow-up — 2027-01-01

- Hixpania's organizer publishes two official Lost Road timing classifications. The adapter recognizes the published rank expression rather than the earlier hidden rank expression and retains explicitly unstarted rows.
- Caballeros is the race's main ranking; Hixpanos ranks are class-only and must never contribute to the overall podium. The public result views and controlled application pipeline support class-only positions; race-specific flags take precedence over profile nationality in result tables.
- Two previously staged immutable Hixpania archival excerpts have been replaced in the 20-slot daily cron schedule by the two current official timing lists. Their historical import remains available manually.
- All 24 non-E2E test suites, TypeScript and ESLint passed. The first observed scheduled production import on January 1 fetched Silver Kings and created no pending review rows. This confirms one scheduled run, not complete execution of every target.
