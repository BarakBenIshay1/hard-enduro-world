/**
 * Factual classification excerpts transcribed from linked FIM and organiser reports.
 * These are deliberately partial, not complete event classifications or final
 * championship tables. The review queue is the only ingestion destination.
 */
type HistoricalRow = readonly [
  rider: string,
  manufacturer: string,
  time: string | null,
  finished: boolean,
];

type HistoricalClassification = {
  slug: string;
  year: number;
  name: string;
  sourceUrl: string;
  rows: readonly HistoricalRow[];
  className?: string;
};

const fimNews = "https://www.fim-moto.com/en/news/news-detail/article/";

export const historicalClassifications: readonly HistoricalClassification[] = [
  {
    slug: "erzbergrodeo-2022",
    year: 2022,
    name: "Red Bull Erzbergrodeo",
    sourceUrl: fimNews + "manuel-lettenbichler-wins-red-bull-erzbergrodeo-2022",
    rows: [
      ["Manuel Lettenbichler", "KTM", "2:58:51", true],
      ["Mario Roman", "Sherco", "3:02:17", true],
      ["Trystan Hart", "KTM", "3:11:53", true],
      ["Billy Bolt", "Husqvarna", "3:18:25", true],
      ["Alfredo Gomez", "GASGAS", "3:20:30", true],
      ["Michael Walkner", "GASGAS", "3:40:32", true],
      ["Wade Young", "Sherco", "3:55:13", true],
      ["Matthew Green", "KTM", "3:55:54", true],
    ],
  },
  {
    slug: "hixpania-hard-enduro-2022",
    year: 2022,
    name: "Hixpania Hard Enduro",
    sourceUrl: fimNews + "manuel-lettenbichler-crowned-fim-hard-enduro-world-champion",
    rows: [
      ["Manuel Lettenbichler", "KTM", "2:39:59.624", true],
      ["Mario Roman", "Sherco", "2:44:40.569", true],
      ["Alfredo Gomez", "GASGAS", "2:52:01.206", true],
      ["Trystan Hart", "KTM", "2:56:15.121", true],
      ["Graham Jarvis", "Husqvarna", "2:56:21.395", true],
      ["Wade Young", "Sherco", "2:34:01.579", false],
      ["Michael Walkner", "GASGAS", "2:31:34.893", false],
      ["Suff Sella", "KTM", "2:32:49.159", false],
      ["Matthew Green", "KTM", "2:33:40.722", false],
      ["Francesco Moret", "GASGAS", "2:37:05.017", false],
    ],
  },
  {
    slug: "red-bull-tko-2022",
    year: 2022,
    name: "Red Bull TKO",
    sourceUrl: fimNews + "trystan-hart-wins-red-bull-tko",
    rows: [
      ["Trystan Hart", "KTM", null, true],
      ["Manuel Lettenbichler", "KTM", null, true],
      ["Mario Roman", "Sherco", null, true],
      ["Wade Young", "Sherco", null, true],
      ["Teodor Kabakchiev", "KTM", null, false],
      ["Ryder LeBlond", "KTM", null, false],
      ["Alfredo Gomez", "GASGAS", null, false],
      ["Graham Jarvis", "Husqvarna", null, false],
      ["Cody Webb", "Sherco", null, false],
      ["David Cyprian", "KTM", null, false],
    ],
  },
  {
    slug: "hixpania-hard-enduro-2023",
    year: 2023,
    name: "Hixpania Hard Enduro",
    sourceUrl:
      fimNews +
      "manuel-lettenbichler-crowned-2023-fim-hard-enduro-world-champion-with-round-five-victory",
    rows: [
      ["Manuel Lettenbichler", "KTM", "2:53:00.378", true],
      ["Mario Roman", "Sherco", "2:59:20.688", true],
      ["Billy Bolt", "Husqvarna", "3:01:52.138", true],
      ["Wade Young", "Sherco", "3:02:32.933", true],
      ["Trystan Hart", "KTM", "3:03:01.418", true],
      ["Alfredo Gomez", "Rieju", "3:11:29.692", true],
      ["Mitch Brightmore", "GASGAS", "2:45:12.033", false],
      ["Teodor Kabakchiev", "KTM", "2:32:15.875", false],
      ["Graham Jarvis", "Husqvarna", "2:32:28.044", false],
      ["Aston Brightmore", "GASGAS", "2:39:16.028", false],
    ],
  },
  {
    slug: "hixpania-hard-enduro-2024",
    year: 2024,
    name: "Hixpania Hard Enduro",
    sourceUrl:
      fimNews + "billy-bolt-dominates-hixpania-hard-enduro-to-win-fim-hewc-final-round",
    rows: [
      ["Billy Bolt", "Husqvarna", "2:08:55.93", true],
      ["Mario Roman", "Sherco", "2:15:43.89", true],
      ["Manuel Lettenbichler", "KTM", "2:25:35.65", true],
      ["Graham Jarvis", "Husqvarna", "2:35:51.34", true],
      ["Wade Young", "GASGAS", "2:38:29.98", true],
      ["Mitch Brightmore", "Husqvarna", "2:00:09.73", false],
      ["Ashton Brightmore", "Husqvarna", "2:04:30.05", false],
      ["Teodor Kabakchiev", "Sherco", "2:13:32.30", false],
      ["Matthew Green", "KTM", "2:17:29.24", false],
      ["Marc Riba", "KTM", "2:23:52.11", false],
    ],
  },
  {
    slug: "valleys-hard-enduro-2025",
    year: 2025,
    name: "Valleys Hard Enduro",
    sourceUrl:
      fimNews +
      "fim-hard-enduro-world-championship-new-points-system-and-updated-calendar",
    rows: [
      ["Manuel Lettenbichler", "", null, true],
      ["Billy Bolt", "", null, true],
      ["Teodor Kabakchiev", "", null, true],
    ],
  },
  {
    slug: "erzbergrodeo-2023",
    year: 2023,
    name: "Red Bull Erzbergrodeo",
    sourceUrl:
      fimNews + "fim-hard-enduro-manuel-lettenbichler-wins-red-bull-erzbergrodeo-2023",
    rows: [
      ["Manuel Lettenbichler", "KTM", "2:31:15", true],
      ["Billy Bolt", "Husqvarna", "2:42:15", true],
      ["Trystan Hart", "KTM", "2:57:09", true],
      ["Jonny Walker", "Beta", "2:59:30", true],
      ["Wade Young", "Sherco", "3:04:21", true],
      ["Graham Jarvis", "Husqvarna", "3:13:55", true],
      ["Michael Walkner", "GASGAS", "3:22:18", true],
      ["Alfredo Gomez", "Rieju", "3:24:30", true],
      ["Teodor Kabakchiev", "KTM", "3:25:00", true],
      ["Cody Webb", "Sherco", "3:29:09", true],
      ["Matthew Green", "KTM", "3:31:45", true],
      ["Sonny Goggia", "KTM", "3:49:21", true],
      ["Dominik Olszowy", "GASGAS", "3:51:59", true],
      ["Jack Price", "GASGAS", "3:52:08", true],
      ["Dan Peace", "Sherco", "3:55:58", true],
      ["Mitch Brightmore", "GASGAS", "3:58:39", true],
      ["Will Hoare", "GASGAS", "3:59:13", true],
    ],
  },
  {
    slug: "red-bull-romaniacs-2023",
    year: 2023,
    name: "Red Bull Romaniacs",
    className: "Gold",
    sourceUrl:
      fimNews +
      "manuel-lettenbichler-extends-fim-hewc-lead-with-red-bull-romaniacs-victory",
    rows: [
      ["Manuel Lettenbichler", "KTM", "19:45:15", true],
      ["Trystan Hart", "KTM", "20:55:14", true],
      // Organiser press report disagrees with the FIM time. Do not choose between them.
      ["Teodor Kabakchiev", "KTM", null, true],
      ["Billy Bolt", "Husqvarna", "21:25:16", true],
      ["Wade Young", "Sherco", "21:32:02", true],
      ["Michael Walkner", "GASGAS", "21:37:48", true],
      ["Mario Roman", "Sherco", "22:31:30", true],
      ["Graham Jarvis", "Husqvarna", "23:44:46", true],
      ["Sonny Goggia", "KTM", "24:19:31", true],
      ["Matthew Green", "KTM", "24:44:25", true],
    ],
  },
  {
    slug: "red-bull-romaniacs-2022",
    year: 2022,
    name: "Red Bull Romaniacs",
    className: "Gold",
    sourceUrl:
      "https://www.redbullromaniacs.com/media/competitors-hall-of-fame/gold-class-pro-class/gold-event-overall",
    rows: [
      ["Graham Jarvis", "", null, true],
      ["Teodor Kabakchiev", "", null, true],
      ["Mario Roman", "", null, true],
    ],
  },
  {
    slug: "red-bull-romaniacs-2024",
    year: 2024,
    name: "Red Bull Romaniacs",
    className: "Gold",
    sourceUrl:
      "https://www.redbullromaniacs.com/media/competitors-hall-of-fame/gold-class-pro-class/gold-event-overall",
    rows: [
      ["Manuel Lettenbichler", "", null, true],
      ["Teodor Kabakchiev", "", null, true],
      ["Mario Roman", "", null, true],
    ],
  },
  {
    slug: "red-bull-romaniacs-2025",
    year: 2025,
    name: "Red Bull Romaniacs",
    className: "Gold",
    sourceUrl:
      "https://www.redbullromaniacs.com/visitors/event-news-reports/details/en-manuel-lettenbichler-defends-his-title-winning-his-sixth-red-bull-romaniacs",
    rows: [
      ["Manuel Lettenbichler", "KTM", null, true],
      ["Billy Bolt", "Husqvarna", null, true],
      ["Mario Roman", "Sherco", null, true],
    ],
  },
];

export const officialStandingsReferences = [
  {
    year: 2022,
    label: "Round 8 – provisional top 10 and Junior Cup",
    url: historicalClassifications[1].sourceUrl,
  },
  {
    year: 2023,
    label: "Round 5 – interim top 5",
    url: historicalClassifications[3].sourceUrl,
  },
  {
    year: 2025,
    label: "2025 championship points system",
    url: historicalClassifications[5].sourceUrl,
  },
  {
    year: null,
    label: "FIM championship rankings and documents",
    url: "https://www.fim-moto.com/en/sports/view/fim-hard-enduro-world-championship-5410",
  },
];
