// Official source references and geographic context only. No inferred race lines.
// Edition-specific course information must never be reused as the current route.
type Location = {
  name: string;
  lat: number;
  lon: number;
  source: string;
  previousEdition?: boolean;
};

type ResourceKind = "course" | "spectator" | "guide";
export type CourseResource = {
  year: number;
  kind: ResourceKind;
  title: string;
  href: string;
};

type PublicMapMedia = {
  id: string;
  title: string | null;
  type: string;
  url: string;
  sourcePageUrl: string | null;
  creditText: string | null;
  photographer: string | null;
  license: string | null;
  altText: string | null;
  tags: string[];
  publicDisplayAllowed: boolean;
};

export type CourseMapData = {
  year: number;
  location: Location | null;
  maps: CourseResource[];
  archives: CourseResource[];
  media: PublicMapMedia[];
  organizerUrl: string | null;
};

function area(name: string, lat: number, lon: number, source: string): Location {
  return { name, lat, lon, source };
}

const locations: Record<string, Location> = {
  Arad: area(
    "Arad, Israel",
    31.261,
    35.215,
    "https://en.wikipedia.org/wiki/Arad%2C_Israel",
  ),
  Monterrey: area(
    "Monterrey region, Mexico",
    25.8294,
    -100.6359,
    "https://www.gml.noaa.gov/dv/site/index.php?stacode=MON",
  ),
  "Saint Martin de Valgalgues": area(
    "Saint-Martin-de-Valgalgues, France",
    44.163,
    4.082,
    "https://www.geonames.org/6431426/saint-martin-de-valgalgues.html",
  ),
  Penafiel: area(
    "Penafiel, Portugal",
    41.204,
    -8.278,
    "https://www.geonames.org/12573408/penafiel.html",
  ),
  "South Wales": area(
    "Walters Arena, Wales",
    51.769,
    -3.615,
    "https://dawntoduskenduro.co.uk/find-us/",
  ),
  Eisenerz: area(
    "Erzberg mine, Austria",
    47.529,
    14.911,
    "https://www.gem.wiki/Erzberg_Mine",
  ),
  Zlatibor: area(
    "Zlatibor, Serbia",
    43.729,
    19.7,
    "https://www.geonames.org/3302765/zlatibor.html",
  ),
  Kellogg: area(
    "Silver Mountain, Idaho, USA",
    47.495,
    -116.135,
    "https://en.wikipedia.org/wiki/Silver_Mountain_%28Idaho%29",
  ),
  Sibiu: area(
    "Sibiu, Romania",
    45.8,
    24.15,
    "https://ungegn.un.org/dashboard/cities/details?id=1884",
  ),
  Sequatchie: area(
    "Sequatchie, Tennessee, USA",
    35.116,
    -85.594,
    "https://edits.nationalmap.gov/apps/gaz-domestic/public/search/names/1314155",
  ),
  Orsa: area("Orsa Grönklitt, Sweden", 61.212, 14.538, "https://mapcarta.com/26249032"),
  Calgary: area(
    "Calgary, Canada",
    51.046,
    -114.058,
    "https://geonames.nrcan.gc.ca/search-place-names/unique?id=IAKID",
  ),
  Arezzo: area("Arezzo, Italy", 43.463, 11.878, "https://en.wikipedia.org/wiki/Arezzo"),
  Maseru: area(
    "Maseru, Lesotho",
    -29.324,
    27.541,
    "https://ungegn.un.org/dashboard/cities/details?id=41",
  ),
  Kemer: area("Kemer, Türkiye", 36.598, 30.561, "https://www.geonames.org/308220"),
  "Aguilar de Campoo": area(
    "Aguilar de Campoo, Spain",
    42.8,
    -4.267,
    "https://en.wikipedia.org/wiki/Aguilar_de_Campoo",
  ),
  Griesbach: area(
    "Grießbach, Drebach, Germany",
    50.714,
    13.043,
    "https://de.wikipedia.org/wiki/Grie%C3%9Fbach_%28Drebach%29",
  ),
  Melbourne: area(
    "Wildwood, Victoria, Australia",
    -37.565,
    144.801,
    "https://mapcarta.com/32290512",
  ),
  "Johnson Valley": area(
    "Johnson Valley, California, USA",
    34.359,
    -116.538,
    "https://www.ncdc.noaa.gov/cdo-web/datasets/GHCND/stations/GHCND%3AUSC00044394/detail",
  ),
  Porto: area(
    "Porto, Portugal",
    41.1596,
    -8.6111,
    "https://ungegn.un.org/dashboard/cities/details?id=3429",
  ),
  Abetone: area(
    "Abetone, Italy",
    44.146,
    10.664,
    "https://www.geodatos.net/en/coordinates/italy/abetone",
  ),
  Karlskoga: area(
    "Karlskoga, Sweden",
    59.333,
    14.517,
    "https://en.wikipedia.org/wiki/Karlskoga",
  ),
  Ales: area("Alès, France", 44.125, 4.081, "https://www.geonames.org/3038224"),
  Brasov: area(
    "Brașov, Romania",
    45.649,
    25.606,
    "https://www.geonames.org/683844/brasov.html",
  ),
  "Ein Bokek": area(
    "Ein Bokek, Israel",
    31.201,
    35.364,
    "https://www.geonames.org/6692274/ein-bokek.html",
  ),
  Meteora: area(
    "Meteora, Greece",
    39.714,
    21.631,
    "https://en.wikipedia.org/wiki/Meteora",
  ),
  Kosice: area(
    "Košice, Slovakia",
    48.717,
    21.25,
    "https://ungegn.un.org/dashboard/cities/details?id=1512",
  ),
  "Serre di Rapolano, Siena": area(
    "Serre di Rapolano, Italy",
    43.258,
    11.617,
    "https://en.wikipedia.org/wiki/Serre_di_Rapolano",
  ),
};

const aliases: Record<string, string> = {
  "xl-lagares": "extreme-xl-lagares",
  "silver-kings": "silver-kings-hard-enduro",
  getzenrodeo: "getzen-rodeo",
  xross: "xross-hard-enduro",
  "red-bull-abestone": "abestone-hard-enduro",
  "red-bull-tko": "tennessee-knockout",
};

function seriesKey(slug: string) {
  const base = slug.replace(/-\d{4}$/, "");
  return aliases[base] ?? base;
}

// Only use these fallbacks when the public event location is not populated.
// Previous edition areas are explicitly distinguished from announced venues.
const upcomingAreas: Record<string, Location> = {
  "tong-hard-enduro": area(
    "Parkwood Tong, United Kingdom",
    53.773,
    -1.676,
    "https://www.parkwoodoutdoorsltd.com/",
  ),
  "silver-kings-hard-enduro": {
    ...locations.Kellogg,
    source: "https://silverkingshardenduro.com/for-spectators/",
  },
  "getzen-rodeo": {
    ...locations.Griesbach,
    source: "https://www.getzenrodeo.net/wo-where/",
  },
  "extreme-xl-lagares": { ...locations.Penafiel, previousEdition: true },
  "forza-orza": { ...locations.Orsa, previousEdition: true },
  "abestone-hard-enduro": { ...locations.Abetone, previousEdition: true },
  "hixpania-hard-enduro": { ...locations["Aguilar de Campoo"], previousEdition: true },
  "sea-to-sky": { ...locations.Kemer, previousEdition: true },
  "wildwoods-stone-extreme": locations["Serre di Rapolano, Siena"],
};
const cityAliases: Record<string, string> = {
  "Kellogg (ID)": "Kellogg",
  "Ramada Hotel Sibiu - Race Headquarters": "Sibiu",
  "Sequatchie, TN": "Sequatchie",
};

function resource(
  year: number,
  kind: ResourceKind,
  title: string,
  href: string,
): CourseResource {
  return { year, kind, title, href };
}

const officialResources: Record<string, CourseResource[]> = {
  erzbergrodeo: [
    resource(
      2026,
      "spectator",
      "Friday – Iron Road Prolog and visitor map",
      "https://www.redbullerzbergrodeo.com/en/_files/ugd/99f05a_5dfdaaa6f39c454ebff1f948913f932a.pdf",
    ),
    resource(
      2026,
      "spectator",
      "Saturday – visitor map",
      "https://www.redbullerzbergrodeo.com/en/_files/ugd/99f05a_821df9a5d7404514a724ef20697d818a.pdf",
    ),
    resource(
      2026,
      "spectator",
      "Sunday – race viewing map",
      "https://www.redbullerzbergrodeo.com/en/_files/ugd/99f05a_a9dd61d97ca04a6eb58f0b3bc7e1885b.pdf",
    ),
    resource(
      2025,
      "spectator",
      "Sunday – course sections and spectator map",
      "https://www.redbullerzbergrodeo.com/en/_files/ugd/99f05a_6cf523b12f8c49e4b246d287dc8859fd.pdf#page=2",
    ),
    resource(
      2024,
      "spectator",
      "Sunday – course sections and spectator map",
      "https://www.motorradreporter.com/sites/default/files/2024-05/RBE24_besucherplan_SO.pdf#page=3",
    ),
  ],
  "getzen-rodeo": [
    resource(
      2023,
      "course",
      "FIM official race track – pages 5 and 8",
      "https://www.fim-moto.com/fileadmin/user_upload/Documents/2023/SR_-_2023_FIM_Hard_Enduro_World_Championship_-_24MXGetzenRodeo_-_Drebach__GER_.pdf?t=1714109802#page=5",
    ),
    resource(
      2025,
      "guide",
      "Getzenwald spectator information",
      "https://www.getzenrodeo.net/2025/10/22/the-getzenwald-shakes-again-countdown-to-getzenrodeo-2025/",
    ),
  ],
  "hixpania-hard-enduro": [
    resource(
      2025,
      "course",
      "Hixpania course and spectator map – page 35",
      "https://hixpania.es/wp-content/uploads/2025/09/Plan_Sustentabilidade_Hispania_25.pdf#page=35",
    ),
  ],
  "tennessee-knockout": [
    resource(
      2025,
      "spectator",
      "TKO spectator and race area map",
      "https://tennesseeknockoutenduro.com/wp-content/uploads/2025/08/TKO-2025-Spectator-map_website_1200x800.jpg",
    ),
  ],
  "xross-hard-enduro": [
    resource(
      2024,
      "spectator",
      "Day 1 – spectator and media points",
      "https://www.xross.rs/en/news/news/spectator-and-media-points-day-1-thursday-20-06-2024",
    ),
    resource(
      2024,
      "spectator",
      "Day 2 – spectator and media points",
      "https://www.xross.rs/en/news/news/spectator-and-media-points-day-2-friday-21-06-2024",
    ),
    resource(
      2024,
      "spectator",
      "Day 3 – spectator and media points",
      "https://www.xross.rs/en/news/news/spectator-and-media-points-day-3-saturday-22-06-2024",
    ),
    resource(
      2023,
      "spectator",
      "Thursday – spectator and media points",
      "https://www.xross.rs/en/news/news/spectator-and-media-points-for-thursday-18-may",
    ),
    resource(
      2023,
      "spectator",
      "Saturday – spectator and media points",
      "https://www.xross.rs/en/news/news/spectators-and-media-points-saturday-20-may",
    ),
    resource(
      2022,
      "spectator",
      "Saturday – spectator and media points",
      "https://www.xross.rs/news/news/spectator-and-media-points-for-saturday-21-may",
    ),
  ],
  "red-bull-romaniacs": [
    resource(
      2026,
      "spectator",
      "Final hill climbs – spectator location and GPS points",
      "https://www.redbullromaniacs.com/visitors/puncte-spectatori-romana/1-august-sambata-sibiu-final-hill-climbs-arena",
    ),
    resource(
      2018,
      "guide",
      "Event brochure – off-road spectator GPS points",
      "https://www.redbullromaniacs.com/fileadmin/tlg/RBR2018/media/Romaniacs_2018_Event_Brochure_V5.pdf#page=10",
    ),
  ],
  "roof-of-africa": [
    resource(
      2025,
      "guide",
      "Silver class – route distances and GPS points",
      "https://theroofofafrica.com/wp-content/uploads/2025/11/ROOF25_SILVER_Schedule.pdf#page=2",
    ),
    resource(
      2025,
      "guide",
      "Bronze class – route distances and GPS points",
      "https://theroofofafrica.com/wp-content/uploads/2025/11/ROOF25_BRONZE_Schedule.pdf#page=2",
    ),
    resource(
      2025,
      "guide",
      "Iron class – route distances and GPS points",
      "https://theroofofafrica.com/wp-content/uploads/2025/11/ROOF25_IRON_Schedule.pdf#page=2",
    ),
  ],
  "wildwood-rock-extreme": [
    resource(
      2019,
      "course",
      "Wildwood Rock Extreme – track information",
      "https://www.wildwoodrockextreme.com/track-information",
    ),
  ],
  "abestone-hard-enduro": [
    resource(
      2021,
      "course",
      "Abestone – official course maps",
      "https://www.abestone.it/mappa-percorso/",
    ),
  ],
  "silver-kings-hard-enduro": [
    resource(
      2027,
      "guide",
      "Silver Mountain – official spectator information",
      "https://silverkingshardenduro.com/for-spectators/",
    ),
  ],
};

function validUrl(value: string | null | undefined) {
  if (!value) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export function getEventCourseMaps(event: {
  slug: string;
  year: number;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  officialUrl: string | null;
  mediaItems?: PublicMapMedia[];
}): CourseMapData {
  const key = seriesKey(event.slug);
  const { latitude, longitude, city, year } = event;
  const hasCoords =
    latitude !== null &&
    longitude !== null &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180;
  const location = hasCoords
    ? area(
        city ?? "Race area",
        latitude,
        longitude,
        validUrl(event.officialUrl) ? event.officialUrl! : "",
      )
    : ((city ? locations[cityAliases[city] ?? city] : undefined) ??
      (year === 2027 ? upcomingAreas[key] : undefined) ??
      null);
  const resources = officialResources[key] ?? [];
  const media = (event.mediaItems ?? []).filter(
    (item) =>
      item.publicDisplayAllowed &&
      item.tags.includes("course-map") &&
      item.tags.includes(`course-map-year:${year}`) &&
      (item.type === "IMAGE" || item.type === "DOCUMENT") &&
      validUrl(item.url),
  );
  return {
    year,
    location,
    maps: resources.filter((item) => item.year === year),
    archives: resources
      .filter((item) => item.year !== year)
      .sort((a, b) => b.year - a.year),
    media,
    organizerUrl: validUrl(event.officialUrl) ? event.officialUrl : null,
  };
}

export function locationMapUrls(location: Location) {
  const { lat, lon } = location;
  const latSpan = 0.045;
  const lonSpan = 0.065 / Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const bbox = [
    Math.max(-180, lon - lonSpan),
    Math.max(-90, lat - latSpan),
    Math.min(180, lon + lonSpan),
    Math.min(90, lat + latSpan),
  ]
    .map((number) => number.toFixed(5))
    .join(",");
  const query = new URLSearchParams({ bbox, layer: "mapnik", marker: `${lat},${lon}` });
  return {
    embed: `https://www.openstreetmap.org/export/embed.html?${query}`,
    open: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=12/${lat}/${lon}`,
  };
}
