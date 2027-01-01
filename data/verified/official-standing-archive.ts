// Source-reported positions and points, not a computed or published Standing version.
type ArchiveRow = readonly [
  rider: string,
  country: string,
  manufacturer: string,
  points: number,
];
type Archive = {
  year: number;
  source: string;
  provisional?: boolean;
  rows: readonly ArchiveRow[];
};
const history = "https://fim-hardenduro.com/standings/history";
const final2026 =
  "https://www.ktm.com/en-int/racing/racing-news/mani-lettenbichler-crowned-five-time-consecutive-fim-hard-enduro.html";
export const officialStandingArchive: readonly Archive[] = [
  {
    year: 2026,
    source: final2026,
    provisional: true,
    rows: [
      ["Manuel Lettenbichler", "GER", "KTM", 223],
      ["Mitch Brightmore", "GBR", "GASGAS", 183],
      ["Teodor Kabakchiev", "BUL", "Sherco", 149],
      ["Ashton Brightmore", "GBR", "GASGAS", 143],
      ["James Moore", "RSA", "Beta", 138],
    ],
  },
  {
    year: 2025,
    source: history,
    rows: [
      ["Manuel Lettenbichler", "GER", "KTM", 199],
      ["Billy Bolt", "GBR", "Husqvarna", 153],
      ["Mitch Brightmore", "GBR", "GASGAS", 142],
      ["Mario Román", "ESP", "Sherco", 131],
      ["Wade Young", "RSA", "GASGAS", 97],
    ],
  },
  {
    year: 2024,
    source: history,
    rows: [
      ["Manuel Lettenbichler", "GER", "KTM", 127],
      ["Wade Young", "RSA", "GASGAS", 109],
      ["Mario Román", "ESP", "Sherco", 108],
      ["Teodor Kabakchiev", "BUL", "Sherco", 91],
      ["Mitch Brightmore", "GBR", "Husqvarna", 79],
    ],
  },
  {
    year: 2023,
    source: history,
    rows: [
      ["Manuel Lettenbichler", "GER", "KTM", 130],
      ["Billy Bolt", "GBR", "Husqvarna", 99],
      ["Trystan Hart", "CAN", "KTM", 73],
      ["Mario Román", "ESP", "Sherco", 71],
      ["Teodor Kabakchiev", "BUL", "KTM", 70],
    ],
  },
  {
    year: 2022,
    source: history,
    rows: [
      ["Manuel Lettenbichler", "GER", "KTM", 127],
      ["Mario Román", "ESP", "Sherco", 120],
      ["Graham Jarvis", "GBR", "Husqvarna", 93],
    ],
  },
  {
    year: 2021,
    source: history,
    rows: [
      ["Billy Bolt", "GBR", "Husqvarna", 104],
      ["Manuel Lettenbichler", "GER", "KTM", 104],
      ["Wade Young", "RSA", "Sherco", 83],
      ["Mario Román", "ESP", "Sherco", 76],
      ["Jonny Walker", "GBR", "Beta", 66],
    ],
  },
];
export const getOfficialStandingArchive = (year: number) =>
  officialStandingArchive.find((item) => item.year === year);

// Verified 2026 organizer table visibly contains six round columns despite its
// final-standings heading. Keep it separate from the eight-round race report.
export const official2026VisibleStandings = {
  source: "https://fim-hardenduro.com/standings",
  checked: "2027-01-01",
  rounds: [
    "Alestrem",
    "Lagares",
    "Silver Kings",
    "Abestone",
    "Roof of Africa",
    "Hixpania",
  ],
  rows: [
    ["Manuel Lettenbichler", "GER", 172],
    ["Mitch Brightmore", "GBR", 134],
    ["Teodor Kabakchiev", "BUL", 130],
    ["Ashton Brightmore", "GBR", 102],
    ["James Moore", "RSA", 95],
    ["Mario Roman", "ESP", 86],
    ["Billy Bolt", "GBR", 83],
    ["Wade Young", "RSA", 63],
    ["Lorenzo Gandola", "ITA", 54],
    ["Matthew Green", "RSA", 46],
  ],
} as const;

// Official championship history confirms the winners even when the full
// eight-round standings table is incomplete.
export const official2026Champions = [
  [
    "World Championship",
    "Manuel Lettenbichler",
    "https://fim-hardenduro.com/news/manuel-lettenbichler-2026-fim-hard-enduro-world-champion",
  ],
  [
    "Junior World Championship",
    "James Moore",
    "https://fim-hardenduro.com/news/james-moore-does-it-again",
  ],
  [
    "Women's World Cup",
    "Sandra Gómez",
    "https://fim-hardenduro.com/news/sandra-gomez-wins-the-first-fim-hard-enduro-women-s-world-cup",
  ],
  [
    "Senior World Cup",
    "Roberto de Matos",
    "https://fim-hardenduro.com/news/roberto-de-matos-wins-the-first-fim-hard-enduro-senior-world-cup",
  ],
  [
    "Youth World Cup",
    "Damon Garrell",
    "https://fim-hardenduro.com/news/damon-garrell-wins-the-2026-fim-hard-enduro-youth-world-cup",
  ],
] as const;
export const official2026JuniorFinal = {
  source: "https://fim-hardenduro.com/news/james-moore-does-it-again",
  rows: [
    ["James Moore", 188],
    ["Ashton Brightmore", 184],
  ],
} as const;
