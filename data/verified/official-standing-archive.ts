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
