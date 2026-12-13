import type { Localized } from "../i18n";
import { distanceKm, type Place } from "../scripts/geo";
import { seconds } from "../scripts/racetime";

// The 2026 season rewind (/rewind/2026/, /en/rewind/2026/, the thank-you card and the
// Instagram series all read these facts).
//
// Sources: ranks, finish times and splits from the PTO profile, read on
// 13.12.2026; training from Leana's TrainingPeaks, 01.01.–13.12.2026; stories
// and quotes from her own Instagram captions. Distances are the formats'
// standard distances, "as the crow flies" is the great circle from Winterthur.
//
// While `draft` is true the pages are not indexed and the website does not link
// them; `stamp` adds the visible draft stamp. Since 13.12.2026 the page is
// announced: indexed, in the sitemap, and linked from the home page by a banner.
export const rewind = {
  draft: false,
  stamp: false,
  /** The banner under Leana's name on the home page; it disappears after this day. */
  banner: { until: "2027-02-28" },
  /** Photo credits under the pictures and on the card. Leana asked for them to be
   * removed on 13.12.2026; the credits stay recorded with each photo below. */
  credits: false,
  /** The thank-you cards have their own stamp: Leana approved them on 13.12.2026. */
  cardDraft: false,
  season: 2026,
  /** Date the figures were read; shown in the sources line. */
  asOf: "2026-12-13",
  home: { name: "Winterthur", lat: 47.4988, lon: 8.7237 },
  earthKm: 40075,
};

export type Format = "middle" | "long";
export const formatKm: Record<Format, { swim: number; bike: number; run: number }> = {
  middle: { swim: 1.9, bike: 90, run: 21.1 },
  long: { swim: 3.8, bike: 180, run: 42.2 },
};

export interface RewindPhoto {
  /** /assets/rewind/2026/<file>-1200.webp and -640.webp */
  file: string;
  width: number;
  height: number;
  alt: Localized;
  credit: string;
  /** CSS object-position for cropped frames. */
  focus?: string;
}

export interface RewindRace extends Place {
  id: string;
  date: string;
  name: Localized;
  city: Localized;
  country: Localized;
  /** Key into the map's highlighted countries. */
  countryCode: "ES" | "DK" | "CH" | "AT" | "FR" | "PT" | "AU";
  format: Format;
  rank: number;
  tag?: Localized;
  swim: string;
  bike: string;
  run: string;
  finish: string;
  story: Localized;
  /** Leana's own words from Instagram, kept in English. */
  quote?: string;
  photo?: RewindPhoto;
}

export const races: RewindRace[] = [
  {
    id: "valencia",
    date: "2026-04-19",
    name: "Ironman 70.3 Valencia",
    city: "Valencia",
    country: { de: "Spanien", en: "Spain" },
    countryCode: "ES",
    lat: 39.4699,
    lon: -0.3763,
    format: "middle",
    rank: 10,
    swim: "26:16",
    bike: "2:20:09",
    run: "1:23:58",
    finish: "4:15:56",
    story: {
      de: "Saisonstart, direkt aus dem Trainingslager auf Lanzarote. Rang 10 zum Auftakt.",
      en: "Season opener, straight from the training camp in Lanzarote. Tenth to get things going.",
    },
    photo: {
      file: "valencia",
      width: 1200,
      height: 800,
      alt: {
        de: "Leana in Zeitfahrposition auf der Radstrecke von Valencia, im Hintergrund eine Palme und die Stadt",
        en: "Leana in the aero position on the bike course in Valencia, a palm tree and the city behind her",
      },
      credit: "Ironman",
      focus: "42% 40%",
    },
  },
  {
    id: "elsinore",
    date: "2026-06-21",
    name: "Ironman 70.3 Elsinore",
    city: { de: "Helsingør", en: "Elsinore" },
    country: { de: "Dänemark", en: "Denmark" },
    countryCode: "DK",
    lat: 56.036,
    lon: 12.6136,
    format: "middle",
    rank: 10,
    swim: "26:01",
    bike: "2:16:28",
    run: "1:23:25",
    finish: "4:10:56",
    story: {
      de: "Ein Rennen der Ironman Pro Series, zwei Wochen vor dem Ironman-Debüt. Mit 4:10:56 meine schnellste Mitteldistanz des Jahres.",
      en: "An Ironman Pro Series race, two weeks before my Ironman debut. At 4:10:56 my fastest middle distance of the year.",
    },
    photo: {
      file: "elsinore",
      width: 1200,
      height: 800,
      alt: {
        de: "Leana läuft in Helsingør am Schloss Kronborg vorbei",
        en: "Leana runs past Kronborg Castle in Elsinore",
      },
      credit: "Nigel Roddis / Getty Images for IRONMAN",
      focus: "62% 40%",
    },
  },
  {
    id: "thun",
    date: "2026-07-05",
    name: "Ironman Switzerland",
    city: "Thun",
    country: { de: "Schweiz", en: "Switzerland" },
    countryCode: "CH",
    lat: 46.758,
    lon: 7.628,
    format: "long",
    rank: 4,
    tag: { de: "Langdistanz-Debüt", en: "Long-distance debut" },
    swim: "58:07",
    bike: "5:00:05",
    run: "3:02:36",
    finish: "9:06:17",
    story: {
      de: "Mein erster Ironman, vor Heimpublikum. Bis sechs Kilometer vor dem Ziel lag ich auf Rang 3, ab Kilometer 30 war alles Neuland.",
      en: "My first Ironman, in front of a home crowd. I was in third until six kilometres from the finish; from kilometre 30 on it was all new territory.",
    },
    quote: "Racing at home is simply on another level.",
    photo: {
      file: "thun",
      width: 1200,
      height: 1600,
      alt: {
        de: "Leana läuft im Zielkanal von Thun an jubelnden Zuschauern vorbei",
        en: "Leana runs down the finish chute in Thun past cheering spectators",
      },
      credit: "@gericallman",
      focus: "60% 40%",
    },
  },
  {
    id: "trumer",
    date: "2026-07-26",
    name: "Trumer Triathlon",
    city: "Obertrum",
    country: { de: "Österreich", en: "Austria" },
    countryCode: "AT",
    lat: 47.9372,
    lon: 13.0786,
    format: "middle",
    rank: 2,
    swim: "26:27",
    bike: "2:27:51",
    run: "1:23:45",
    finish: "4:22:43",
    story: {
      de: "Drei Wochen nach dem Ironman. Mitten im Rennen habe ich diese Idee hinterfragt, auf den letzten zehn Kilometern kamen die schnellen Beine doch noch. Die ersten Blumen des Jahres.",
      en: "Three weeks after the Ironman. Midway through I questioned the idea, then the faster legs showed up for the last ten kilometres. First flowers of the year.",
    },
    quote: "Questioned my life choice of racing a middle distance three weeks after Ironman Thun.",
    photo: {
      file: "trumer",
      width: 1200,
      height: 1515,
      alt: {
        de: "Podest des Trumer Triathlons mit Leana als Zweiter links",
        en: "Trumer Triathlon podium with Leana, second, on the left",
      },
      credit: "@trumertriathlon",
      focus: "30% 45%",
    },
  },
  {
    id: "zell",
    date: "2026-08-30",
    name: "Ironman 70.3 Zell am See",
    city: "Zell am See",
    country: { de: "Österreich", en: "Austria" },
    countryCode: "AT",
    lat: 47.3254,
    lon: 12.7945,
    format: "middle",
    rank: 5,
    swim: "26:58",
    bike: "2:28:29",
    run: "1:29:47",
    finish: "4:29:31",
    story: {
      de: "Wieder Ironman Pro Series, dreizehn Tage vor der Weltmeisterschaft. Rang 5.",
      en: "Ironman Pro Series again, thirteen days before the World Championship. Fifth.",
    },
    photo: {
      file: "zell",
      width: 1200,
      height: 800,
      alt: {
        de: "Leana in Zeitfahrposition auf dem Rad, hinter ihr die Berge bei Zell am See",
        en: "Leana in the aero position on the bike, the mountains near Zell am See behind her",
      },
      credit: "Jasmin Walter / Getty Images for IRONMAN",
      focus: "46% 45%",
    },
  },
  {
    id: "nice",
    date: "2026-09-12",
    name: { de: "Ironman 70.3 WM", en: "Ironman 70.3 World Championship" },
    city: { de: "Nizza", en: "Nice" },
    country: { de: "Frankreich", en: "France" },
    countryCode: "FR",
    lat: 43.6961,
    lon: 7.2718,
    format: "middle",
    rank: 23,
    tag: { de: "Weltmeisterschaft", en: "World Championship" },
    swim: "28:53",
    bike: "2:44:54",
    run: "1:22:25",
    finish: "4:39:40",
    story: {
      de: "Meine erste 70.3-WM. Rang 23, und mit 1:22:25 mein schnellster Halbmarathon des Jahres. Die Erinnerungen bleiben, die Lehren nehme ich mit.",
      en: "My first 70.3 Worlds. 23rd, and at 1:22:25 my fastest half marathon of the year. The memories will stay and I’ll take the learnings with me.",
    },
    photo: {
      file: "nice",
      width: 1200,
      height: 1600,
      alt: {
        de: "Leana läuft in Nizza unter dem Zielbogen der 70.3-Weltmeisterschaft durch",
        en: "Leana runs under the finish arch of the 70.3 World Championship in Nice",
      },
      credit: "@nickgoldston",
      focus: "60% 55%",
    },
  },
  {
    id: "cascais",
    date: "2026-10-17",
    name: "Ironman 70.3 Cascais",
    city: "Cascais",
    country: "Portugal",
    countryCode: "PT",
    lat: 38.6979,
    lon: -9.4215,
    format: "middle",
    rank: 3,
    tag: { de: "Ticket für die 70.3-WM 2027", en: "Slot for the 2027 70.3 Worlds" },
    swim: "28:53",
    bike: "2:27:44",
    run: "1:22:58",
    finish: "4:24:16",
    story: {
      de: "Die Velobeine wollten nicht, also habe ich den Laufbeinen vertraut. Sie trugen mich über die Hügel von Cascais auf Rang 3. Mein zweites Podest hier nach 2024.",
      en: "My bike legs didn’t want to show up, so I trusted my running legs. They carried me over the rolling hills of Cascais up to third. My second podium here after 2024.",
    },
    quote: "This place keeps being good to me.",
    photo: {
      file: "cascais",
      width: 1200,
      height: 1600,
      alt: {
        de: "Leana lacht im Abendlicht nach dem Zieleinlauf in Cascais",
        en: "Leana laughs in the evening light after finishing in Cascais",
      },
      credit: "@ironmanportugal",
      focus: "50% 30%",
    },
  },
  {
    id: "busselton",
    date: "2026-12-06",
    name: "Ironman Western Australia",
    city: "Busselton",
    country: { de: "Australien", en: "Australia" },
    countryCode: "AU",
    lat: -33.6525,
    lon: 115.3456,
    format: "long",
    rank: 2,
    tag: { de: "Kona-Qualifikation", en: "Kona qualification" },
    swim: "51:56",
    bike: "4:34:04",
    run: "3:04:54",
    finish: "8:36:13",
    story: {
      de: "Asia-Pacific Championship und mein zweiter Ironman. Als Dritte vom Rad, in der Hitze mit dem schnellsten Marathon des Feldes auf Rang 2 gelaufen. Und am Ende das Ticket für Kona.",
      en: "The Asia-Pacific Championship and my second Ironman. Third off the bike, then up to second in the heat with the fastest marathon of the field. And at the end of it, a ticket to Kona.",
    },
    quote: "Still speechless – what a day.",
    photo: {
      file: "busselton",
      width: 1200,
      height: 800,
      alt: {
        de: "Podest des Ironman Western Australia: Leana links mit Blumenstrauss",
        en: "Ironman Western Australia podium: Leana on the left with a bouquet",
      },
      credit: "@ironmanwesternaustralia",
      focus: "25% 40%",
    },
  },
];

/** The two World Championships of 2027, shown on the map as what comes next. */
export const nextStops: (Place & { id: string; date: string; name: Localized; city: string; coin: string })[] = [
  {
    id: "chattanooga",
    date: "2027-08-28",
    name: { de: "Ironman 70.3 WM", en: "Ironman 70.3 World Championship" },
    city: "Chattanooga",
    lat: 35.0456,
    lon: -85.3097,
    coin: "coin-chattanooga-2027",
  },
  {
    id: "kona",
    date: "2027-10-09",
    name: { de: "Ironman-WM", en: "Ironman World Championship" },
    city: "Kona",
    lat: 19.64,
    lon: -155.9969,
    coin: "coin-kona-2027",
  },
];

/** Title image, chosen by Leana on 13.12.2026 (variant B of six): moments after the finish. */
export const heroPhoto: RewindPhoto = {
  file: "hero-finish",
  width: 1800,
  height: 1200,
  alt: {
    de: "Leana stützt sich nach dem Zieleinlauf des Ironman Western Australia erschöpft und lachend auf die Knie",
    en: "Leana leans on her knees, exhausted and laughing, after finishing Ironman Western Australia",
  },
  credit: "@ironmanwesternaustralia",
};

/** Crossing the line in Busselton, shown with the two Ironmans. */
export const linePhoto: RewindPhoto = {
  file: "busselton-line",
  width: 1200,
  height: 800,
  alt: {
    de: "Leana läuft strahlend über die Ziellinie des Ironman Western Australia",
    en: "Leana crosses the finish line of Ironman Western Australia, beaming",
  },
  credit: "Korupt Vision",
  focus: "50% 30%",
};

/** Front of the thank-you card: the same moment, cut so the sponsor banner on its right stays outside. */
export const cardPhoto: RewindPhoto = {
  file: "card-line",
  width: 2600,
  height: 1854,
  alt: linePhoto.alt,
  credit: "Korupt Vision",
};

/** The finish carpet in Busselton with the crowd, beside the words of thanks. */
export const thanksPhoto: RewindPhoto = {
  file: "finish-crowd",
  width: 1800,
  height: 1200,
  alt: {
    de: "Leana läuft auf dem Zielteppich in Busselton an jubelnden Zuschauern vorbei",
    en: "Leana runs down the finish carpet in Busselton past cheering spectators",
  },
  credit: "Korupt Vision",
  focus: "50% 38%",
};

// Nice, five years apart: her first 70.3 and the 70.3 World Championship.
export const nice = {
  then: {
    date: "2021-09-12",
    rank: 11,
    swim: "27:39",
    bike: "3:06:59",
    run: "1:27:14",
    finish: "5:08:34",
    photo: {
      file: "nice-2021",
      width: 1200,
      height: 1600,
      alt: {
        de: "Leana 2021 mit ihrem Rennvelo auf der Promenade von Nizza",
        en: "Leana in 2021 with her road bike on the promenade in Nice",
      },
      credit: "privat",
      focus: "45% 35%",
    } as RewindPhoto,
  },
  quote: "Would I have believed this was possible five years ago? Probably not.",
};

// Training from TrainingPeaks, 01.01.–13.12.2026: every recorded session, races
// and warm-ups included. The working hours are Leana's own figure for 2026
// (given on 13.12.2026); with `hours: null` the comparison is not drawn.
export const training = {
  from: "2026-01-01",
  to: "2026-12-13",
  sessions: 804,
  hours: 1128.2,
  activeDays: 334,
  days: 347,
  elevation: 174837,
  everest: 8849,
  sports: [
    { id: "swim", hours: 284.5, km: 985.5, sessions: 244 },
    { id: "bike", hours: 563.6, km: 16254.9, sessions: 252 },
    { id: "run", hours: 239.5, km: 3024.4, sessions: 232 },
    { id: "strength", hours: 40.5, km: 0, sessions: 75 },
  ] as { id: "swim" | "bike" | "run" | "strength"; hours: number; km: number; sessions: number }[],
  /** Hours per month: swim, bike, run, strength. December runs to the 13th. */
  months: [
    [34.1, 31.7, 20.3, 6.0],
    [28.9, 44.6, 21.4, 5.3],
    [26.6, 50.4, 23.6, 3.1],
    [24.1, 47.1, 20.6, 4.3],
    [26.9, 70.5, 25.0, 4.6],
    [24.8, 46.3, 21.4, 3.2],
    [18.3, 40.2, 15.5, 0.8],
    [27.8, 57.4, 22.8, 4.1],
    [22.0, 54.5, 18.7, 2.8],
    [20.6, 57.6, 23.1, 2.9],
    [26.6, 53.4, 21.3, 3.5],
    [3.8, 9.8, 5.6, 0.0],
  ] as [number, number, number, number][],
  records: {
    longestRideKm: 184,
    longestRideTime: "6:27",
    biggestWeekHours: 31.0,
    longestStreakDays: 103,
    tripleDays: 162,
    timeTrialKm: 7714,
    virtualKm: 2354,
  },
  /** The same period of 2025 (01.01.–13.12.), for the year-on-year line. */
  lastYear: { hours: 1037.6, bikeKm: 13335, swimKm: 1002, runKm: 3032 },
  work: { percent: 50, hours: 1058.4 as number | null },
};

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/** Figures that follow from the race list. */
export const totals = (() => {
  const km = (part: "swim" | "bike" | "run") => sum(races.map((race) => formatKm[race.format][part]));
  const time = (part: "swim" | "bike" | "run" | "finish") => sum(races.map((race) => seconds(race[part])));
  const air = races.map((race) => distanceKm(rewind.home, race));
  const first = Date.parse(races[0]!.date);
  const last = Date.parse(races.at(-1)!.date);
  return {
    races: races.length,
    countries: new Set(races.map((race) => race.countryCode)).size,
    middle: races.filter((race) => race.format === "middle").length,
    long: races.filter((race) => race.format === "long").length,
    podiums: races.filter((race) => race.rank <= 3).length,
    km: { swim: km("swim"), bike: km("bike"), run: km("run"), all: km("swim") + km("bike") + km("run") },
    seconds: {
      swim: time("swim"),
      bike: time("bike"),
      run: time("run"),
      finish: time("finish"),
      transitions: time("finish") - time("swim") - time("bike") - time("run"),
    },
    spanDays: Math.round((last - first) / 864e5),
    airKm: air.map(Math.round),
    airEurope: Math.round(sum(air.slice(0, -1))),
    airFarthest: Math.round(air.at(-1)!),
    airReturn: Math.round(2 * sum(air)),
  };
})();

export const raceById = (id: string) => races.find((race) => race.id === id)!;
