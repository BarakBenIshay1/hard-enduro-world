# Production Media Rights Package

Generated during the production data reconciliation sprint on 2026-09-19.

This package is a manual acquisition queue. It does not grant rights, download files,
create `MediaItem` rows, or set `publicDisplayAllowed`. Every item remains
`RIGHTS_UNKNOWN` until the owner supplies a license or written permission.

## Event Hero Images

| Entity                    | Official page                       | Recommended filename                 | Destination                              | Role |
| ------------------------- | ----------------------------------- | ------------------------------------ | ---------------------------------------- | ---- |
| Alestrem 2026             | https://www.24mx-alestrem.com/      | `alestrem-2026-hero.jpg`             | `events/alestrem-2026/hero/`             | Hero |
| XL Lagares 2026           | https://extremelagares.com/         | `xl-lagares-2026-hero.jpg`           | `events/xl-lagares-2026/hero/`           | Hero |
| Silver Kings 2026         | https://silverkingshardenduro.com/  | `silver-kings-2026-hero.jpg`         | `events/silver-kings-2026/hero/`         | Hero |
| Forza Orza 2026           | https://forzaorza.com/sv/           | `forza-orza-2026-hero.jpg`           | `events/forza-orza-2026/hero/`           | Hero |
| Abestone Hard Enduro 2026 | https://www.abestone.it/en/home-en/ | `abestone-hard-enduro-2026-hero.jpg` | `events/abestone-hard-enduro-2026/hero/` | Hero |
| Roof of Africa 2026       | https://theroofofafrica.com/        | `roof-of-africa-2026-hero.jpg`       | `events/roof-of-africa-2026/hero/`       | Hero |
| Sea to Sky 2026           | https://www.seatosky.com.tr/        | `sea-to-sky-2026-hero.jpg`           | `events/sea-to-sky-2026/hero/`           | Hero |
| Hixpania Hard Enduro 2026 | https://hixpania.es/                | `hixpania-hard-enduro-2026-hero.jpg` | `events/hixpania-hard-enduro-2026/hero/` | Hero |

The FIM calendar pages stored in production remain the acquisition starting point for
2022-2025 Events. They identify the Event, but their page imagery must not be copied
without a separate rights decision.

## Rider Profile Images

The following Riders now appear in applied official 2026 result snapshots. Their timing
records establish identity and sporting context, but do not grant image rights.

| Entity               | Evidence page                            | Recommended filename               | Destination                            | Role    |
| -------------------- | ---------------------------------------- | ---------------------------------- | -------------------------------------- | ------- |
| Alfredo Gomez        | https://my.raceresult.com/414992/results | `alfredo-gomez-profile.jpg`        | `riders/alfredo-gomez/profile/`        | Profile |
| Billy Bolt           | https://my.raceresult.com/414992/results | `billy-bolt-profile.jpg`           | `riders/billy-bolt/profile/`           | Profile |
| David Cyprian        | https://my.raceresult.com/414992/results | `david-cyprian-profile.jpg`        | `riders/david-cyprian/profile/`        | Profile |
| Francesc Moret       | https://my.raceresult.com/385311/main    | `francesc-moret-profile.jpg`       | `riders/francesc-moret/profile/`       | Profile |
| Manuel Lettenbichler | https://my.raceresult.com/414992/results | `manuel-lettenbichler-profile.jpg` | `riders/manuel-lettenbichler/profile/` | Profile |
| Mario Roman          | https://my.raceresult.com/414992/results | `mario-roman-profile.jpg`          | `riders/mario-roman/profile/`          | Profile |
| Matthew Green        | https://my.raceresult.com/414992/results | `matthew-green-profile.jpg`        | `riders/matthew-green/profile/`        | Profile |
| Mitch Brightmore     | https://my.raceresult.com/414992/results | `mitch-brightmore-profile.jpg`     | `riders/mitch-brightmore/profile/`     | Profile |
| Sandra Gomez         | https://my.raceresult.com/414992/results | `sandra-gomez-profile.jpg`         | `riders/sandra-gomez/profile/`         | Profile |
| Teodor Kabakchiev    | https://my.raceresult.com/414992/results | `teodor-kabakchiev-profile.jpg`    | `riders/teodor-kabakchiev/profile/`    | Profile |
| Wade Young           | https://my.raceresult.com/414992/results | `wade-young-profile.jpg`           | `riders/wade-young/profile/`           | Profile |

## Team Logos

Official result snapshots contain these source strings. They require canonical Team
resolution before any logo is attached: `Beta AG Racing`, `Beta AG Racing Team`,
`Cyprian S.R.O`, `Cyprian, S.r.o`, `Husqvarna Factory Racing`, `KTM Factory Racing`,
`MR74 Racing Team`, `Mr74 Racing Team`, `RIEJU / Eurotek`,
`Red Bull KTM Factory Racing`, `Rigo Racing`, `Rigo Racing / Leader Tread`,
`Rigo Racing - Leader Tread`, `SHERCO RACING FACTORY`, `Sherco Factory Racing`,
`X-GRIP Racing Team`, and `X-Grip GASGAS Racing Team`.

For each canonical Team approved by an administrator, use `<team-slug>-logo.svg` in
`teams/<team-slug>/logo/`. Obtain the asset from the Team or manufacturer press office;
the timing result page is evidence of participation, not permission to reuse a logo.

## Manufacturer Logos

The applied official results identify Beta, GASGAS, Husqvarna, KTM, Rieju, and Sherco.
Use `<manufacturer-slug>-logo.svg` in `manufacturers/<slug>/logo/`, sourced from the
manufacturer's official press/media portal after permission review. Honda, Fantic, and
TM Racing remain production entities but are not supported by the newly applied result
sets and require independent official evidence before attachment.

## Motorcycle Hero Images

| Entity                       | Official model page                                                                 | Recommended filename                    | Destination                                      | Role |
| ---------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------ | ---- |
| KTM 300 EXC Hard Enduro 2026 | https://www.ktm.com/en-fi/models/enduro/2-stroke/2026-ktm-300-exchardenduro.html    | `ktm-300-exc-hard-enduro-2026-hero.png` | `motorcycles/ktm-300-exc-hard-enduro-2026/hero/` | Hero |
| Husqvarna TE 300 2026        | https://www.husqvarna-motorcycles.com/en-au/models/enduro/2-stroke/te-300-2026.html | `husqvarna-te-300-2026-hero.png`        | `motorcycles/husqvarna-te-300-2026/hero/`        | Hero |
| GASGAS EC 300 2026           | https://www.gasgas.com/es-co/models/enduro/2-tiempos/ec-300-2026.html               | `gasgas-ec-300-2026-hero.png`           | `motorcycles/gasgas-ec-300-2026/hero/`           | Hero |
| Beta RR Race 2T 300 2026     | https://www.betamotor.com/en-nl/bikes/rr-race-2t-300-my26/                          | `beta-rr-race-300-2026-hero.png`        | `motorcycles/beta-rr-300-racing-2026/hero/`      | Hero |
| Rieju MR Racing 300i 2026    | https://www.rieju-usa.com/mr-racing-300i-2026                                       | `rieju-mr-racing-300i-2026-hero.png`    | `motorcycles/rieju-mr-300-racing-2026/hero/`     | Hero |
| Sherco 300 SE Factory 2026   | https://www.sherco.com/en/                                                          | `sherco-300-se-factory-2026-hero.png`   | `motorcycles/sherco-300-se-factory-2026/hero/`   | Hero |

The pages expose official product photography, but page availability alone is not a
reuse license. Direct asset URLs are intentionally omitted until rights are confirmed.
The production models for Honda CRF450RX, Fantic XE 300, TM Racing EN 300, and KTM
300 EXC / 300 XC-W need a verified year-specific official model page before entering
the upload queue.

## Approval Checklist

For every asset, record the owner, license or permission reference, approval actor and
date, direct asset URL, checksum, dimensions, alt text, and intended entity relation.
Only then may the existing media workflow create the asset and set
`publicDisplayAllowed` when the approved rights state permits it.
