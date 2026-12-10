import archive from '../data/racing-results.json';
import results2026 from '../data/racing-results-2026.json';
import currentStandings from '../data/racing-current-standings.json';
import review from '../data/racing-verification.json';

export const seriesNames = {
  autocross: 'KC Region Autocross',
  rallycross: 'KC Region RallyCross',
  ksrallycross: 'Kansas Region RallyCross',
  ksautocross: 'Kansas Region Autocross',
};
type Series = keyof typeof seriesNames;
type DriverResult = {
  driver?: string;
  name?: string;
  class: string;
  position: number | null;
  position_in_class?: number | null;
  car?: string;
  trophy_eligible?: boolean;
  notes?: string;
};
type Event = {
  event_number: number | string;
  date: string;
  title?: string;
  event_name?: string;
  url?: string;
  source_url?: string;
  results?: DriverResult[];
  oio_drivers?: DriverResult[];
};
type UpcomingEvent = {
  year: string;
  date: string;
  title: string;
  location: string;
  calendar: string;
  eventUrl: string;
};
type Standing = {
  driver: string;
  class: string;
  class_name?: string;
  class_full?: string;
  position: number;
};
type Season = { source_url?: string; oio_drivers?: Standing[] };
type SeriesData = Record<string, { events?: Event[] }> & {
  season_standings?: Record<string, Season | string>;
};

const data = { ...archive, ksautocross: {} } as unknown as Record<Series, SeriesData>;
const members: Record<string, string | undefined> = review.members;
const reviewedAwards = review.season_awards as Record<string, Record<string, string[][]>>;
const reviewedEvents = review.reviewed_events as Record<Series, Record<string, (number | string)[]>>;
const classFullNames = new Map<string, string>();
for (const series of Object.keys(seriesNames) as Series[]) {
  for (const season of Object.values(data[series].season_standings ?? {})) {
    if (typeof season === 'string') continue;
    for (const standing of season.oio_drivers ?? []) {
      const code = standing.class.trim().toUpperCase();
      const fullName = [standing.class_full, standing.class_name]
        .filter((name): name is string =>
          typeof name === 'string' && name.trim() !== '' && name.trim().toUpperCase() !== code)
        .sort((a, b) => b.length - a.length)[0];
      if (fullName && fullName.length > (classFullNames.get(code)?.length ?? 0)) {
        classFullNames.set(code, fullName);
      }
    }
  }
}
for (const [code, fullName] of Object.entries({
  CAMT: 'Classic American Muscle Traditional',
  EST: 'E Street Touring',
  FP: 'F Prepared',
  O4: 'Open All Wheel Drive',
  RX: 'Rallycross',
  SA: 'Stock All Wheel Drive',
  STF: 'Street Touring FWD',
  XA: 'Xtreme Street A',
  XB: 'Xtreme Street B',
  XP: 'X Prepared',
})) {
  classFullNames.set(code, fullName);
}
classFullNames.set('N', 'Novice');
classFullNames.set('NOVICE', 'Novice');
for (const [compound, component] of Object.entries({
  'EP (NOVICE)': 'EP',
  'NOVICE/HS': 'HS',
  'NOVICE/STS': 'STS',
})) {
  const componentName = classFullNames.get(component);
  if (componentName) {
    classFullNames.set(compound, compound === 'EP (NOVICE)' ? `${componentName} (Novice)` : `Novice / ${componentName}`);
  }
}
const homepageDrivers = ['Ian Jennings', 'Ryan Redenbaugh', 'Richard Thompson'];
export const currentYear = String(new Date().getFullYear());
const upcomingEvents: UpcomingEvent[] = [{
  year: '2026',
  date: '2026-12-12',
  title: 'Kansas Region RallyCross',
  location: "McCain's Offroad Park, Carbondale, KS",
  calendar: 'https://www.ksscca.org/rallycross-schedule-and-results/',
  eventUrl: 'https://www.scca.com/event/kansas-region-rallycross-december-12-2026/',
}];
export const resultYears = [...new Set(
  [
    currentYear,
    ...Object.keys(seriesNames).flatMap(series =>
      Object.keys(data[series as Series]).filter(year => /^\d{4}$/.test(year))),
  ],
)].sort((a, b) => Number(b) - Number(a));

export function officialSource(url: string) {
  const parsed = new URL(url);
  if (!['kcrscca.org', 'www.kcrscca.org', 'www.ksscca.org', 'ksscca.org'].includes(parsed.hostname)) {
    throw new Error('Unexpected racing results source');
  }
  parsed.protocol = 'https:';
  parsed.hostname = parsed.hostname.includes('kcrscca') ? 'www.kcrscca.org' : 'www.ksscca.org';
  return parsed.href;
}

export function getClassFullName(classCode: string): string | undefined {
  return classFullNames.get(classCode.trim().toUpperCase());
}

export function displayClassCode(classCode: string): string {
  return classCode.replace(/\bNOVICE\b/gi, 'N');
}

function displayLabel(label: string) {
  return label.replace(/\bKCRSCCA\b/g, 'KC Region');
}

function isExcludedSeasonClass(series: string, classCode: string) {
  return /autocross/i.test(series) && classCode.trim().toUpperCase() === 'RX';
}

function compareRegionAndPlace(a: { source: string; position: number }, b: { source: string; position: number }) {
  const region = (source: string) => new URL(source).hostname === 'www.kcrscca.org' ? 0 : 1;
  return region(a.source) - region(b.source) || a.position - b.position;
}

export function placeWords(position: number): string {
  const cardinal = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const ordinal = ['zeroth', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth'];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const scales: [number, string][] = [[1e15, 'quadrillion'], [1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1000, 'thousand'], [100, 'hundred']];
  const words = (value: number, asOrdinal: boolean): string => {
    if (value < 20) return (asOrdinal ? ordinal : cardinal)[value];
    if (value < 100) {
      const remainder = value % 10;
      return remainder ? `${tens[Math.floor(value / 10)]}-${words(remainder, asOrdinal)}`
        : asOrdinal ? `${tens[value / 10].slice(0, -1)}ieth` : tens[value / 10];
    }
    const [scale, label] = scales.find(([size]) => value >= size)!;
    const remainder = value % scale;
    return `${words(Math.floor(value / scale), false)} ${label}${remainder ? ` ${words(remainder, asOrdinal)}` : asOrdinal ? 'th' : ''}`;
  };
  if (!Number.isSafeInteger(position) || position < 1) return 'Unclassified';
  const place = words(position, true);
  return `${place[0].toUpperCase()}${place.slice(1)} place`;
}

export function getUpcomingEvents(year: string, today = new Date(), activeYear = currentYear) {
  const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  return year === activeYear
    ? upcomingEvents.filter(event => event.year === year && event.date >= date)
      .map(event => ({ ...event, title: displayLabel(event.title) }))
    : [];
}

export function getCurrentSeasonStandings(year: string, activeYear = currentYear) {
  if (year !== currentStandings.year || year !== activeYear) return undefined;

  const drivers = new Map<string, {
    driver: string;
    image: string | undefined;
    standings: {
      series: string;
      classCode: string;
      classFullName?: string;
      position: number;
      tied: boolean;
      points: number;
      snapshot: string;
      source: string;
    }[];
  }>();

  for (const series of currentStandings.series) {
    for (const standing of series.standings) {
      if (isExcludedSeasonClass(series.name, standing.class)) continue;
      const reviewedPlaces = series.range_review.classes as Record<string, number | undefined>;
      const limit = reviewedPlaces[standing.class];
      if (!Object.hasOwn(members, standing.driver) || limit === undefined || standing.position < 1 || standing.position > limit) continue;
      let driver = drivers.get(standing.driver);
      if (!driver) {
        driver = { driver: standing.driver, image: members[standing.driver], standings: [] };
        drivers.set(standing.driver, driver);
      }
      driver.standings.push({
        series: displayLabel(series.name),
        classCode: standing.class.toUpperCase(),
        classFullName: getClassFullName(standing.class),
        position: standing.position,
        tied: 'tied' in standing && standing.tied === true,
        points: standing.points,
        snapshot: series.snapshot,
        source: officialSource(series.source_url),
      });
    }
  }

  const orderedDrivers = [...drivers.values()].sort((a, b) => {
    const aIndex = homepageDrivers.indexOf(a.driver);
    const bIndex = homepageDrivers.indexOf(b.driver);
    if (aIndex !== -1 || bIndex !== -1) return (aIndex === -1 ? homepageDrivers.length : aIndex) - (bIndex === -1 ? homepageDrivers.length : bIndex);
    return a.driver.localeCompare(b.driver);
  });
  orderedDrivers.forEach(driver => driver.standings.sort(compareRegionAndPlace));

  return {
    asOf: currentStandings.as_of,
    notice: currentStandings.notice,
    withheldNote: currentStandings.withheld_note,
    drivers: orderedDrivers,
  };
}

export function getYearResults(year: string, activeYear = currentYear) {
  const ownerPreviewAwards = review.owner_preview_awards
    .filter(row => row.year === year && Object.hasOwn(members, row.driver)
      && !isExcludedSeasonClass(row.series, row.class))
    .map(row => {
      const season = data[row.series as Series].season_standings?.[year];
      if (!season || typeof season === 'string' || !season.source_url) {
        throw new Error(`Missing interim source: ${row.series}/${year}`);
      }
      return {
        ...row, series: seriesNames[row.series as Series], image: members[row.driver],
        classCode: row.class, classFullName: getClassFullName(row.class),
        source: officialSource(season.source_url),
      };
    });
  const awards = (Object.keys(seriesNames) as Series[]).flatMap(series => {
    const season = data[series].season_standings?.[year] as Season | undefined;
    return (reviewedAwards[series]?.[year] ?? [])
      .filter(([, classCode]) => !isExcludedSeasonClass(series, classCode))
      .map(([driver, classCode, marker]) => {
        const position = Number.parseInt(marker, 10);
        const standing = season?.oio_drivers?.find(row =>
          row.driver === driver && row.class === classCode && row.position === position);
        if (!standing || !season?.source_url || !Object.hasOwn(members, driver)) {
          throw new Error(`Reviewed season result no longer matches archive: ${series}/${year}/${driver}`);
        }
        return {
          driver, series: seriesNames[series], classCode: classCode.toUpperCase(),
          classFullName: getClassFullName(classCode),
          position, marker, trophy: marker.endsWith('T'), champion: position === 1,
          image: members[driver], source: officialSource(season.source_url),
        };
      });
  });
  const driverAwards = [...new Set(awards.map(award => award.driver))]
    .sort((a, b) => {
      const aIndex = homepageDrivers.indexOf(a);
      const bIndex = homepageDrivers.indexOf(b);
      if (aIndex !== -1 || bIndex !== -1) return (aIndex === -1 ? homepageDrivers.length : aIndex) - (bIndex === -1 ? homepageDrivers.length : bIndex);
      return a.localeCompare(b);
    })
    .map(driver => ({
      driver,
      image: members[driver],
      awards: awards.filter(award => award.driver === driver)
        .sort(compareRegionAndPlace),
    }));

  let withheldEvents = 0;
  const events = (Object.keys(seriesNames) as Series[]).flatMap(series =>
    [...(data[series][year]?.events ?? []), ...(year === '2026' ? results2026[series] as Event[] : [])].flatMap(event => {
      const rawResults = event.results ?? event.oio_drivers ?? [];
      if (!rawResults.some(result => Object.hasOwn(members, result.driver ?? result.name ?? ''))) return [];
      if (!reviewedEvents[series][year]?.includes(event.event_number)) {
        withheldEvents++;
        return [];
      }
      const reviewedDrivers = review.reviewed_event_drivers.find(([s, y, n]) =>
        s === series && y === year && n === event.event_number)?.[3] as string[] | undefined;
      const results = rawResults.flatMap(result => {
        const driver = result.driver ?? result.name ?? '';
        if (!Object.hasOwn(members, driver) || (reviewedDrivers && !reviewedDrivers.includes(driver))) return [];
        const correction = review.event_corrections.find(([s, y, n, d]) =>
          s === series && y === year && n === event.event_number && d === driver);
        const marker = correction?.[4];
        if (correction && marker === null) return [];
        const position = typeof marker === 'string'
          ? Number.parseInt(marker, 10) : result.position_in_class ?? result.position;
        const trophy = typeof marker === 'string' ? marker.endsWith('T') : result.trophy_eligible;
        const classCode = typeof correction?.[5] === 'string' ? correction[5] : result.class.toUpperCase();
        return [{
          driver, classCode, position,
          classFullName: getClassFullName(classCode),
          ...(result.car?.trim() ? { car: result.car.trim() } : {}),
          trophy: trophy ?? null,
          finish: position === null ? (/DNS/i.test(result.notes ?? '') ? 'DNS' : 'Unclassified') : String(position),
        }];
      });
      const url = event.source_url || event.url;
      if (!results.length || !url) return [];
      return [{
        series: seriesNames[series], title: displayLabel(event.title ?? event.event_name ?? `Event ${event.event_number}`),
        date: event.date, source: officialSource(url), results,
      }];
    }),
  ).map((event, index) => ({ event, index }))
    .sort((a, b) => {
      const aDate = Date.parse(a.event.date);
      const bDate = Date.parse(b.event.date);
      if (Number.isNaN(aDate) || Number.isNaN(bDate)) {
        return Number.isNaN(aDate) === Number.isNaN(bDate) ? a.index - b.index : Number.isNaN(aDate) ? 1 : -1;
      }
      const byDate = aDate - bDate;
      return (year === activeYear ? -byDate : byDate) || a.index - b.index;
    })
    .map(({ event }) => event);

  const sources = (Object.keys(seriesNames) as Series[]).flatMap(series => {
    const season = data[series].season_standings?.[year] as Season | undefined;
    if (!season?.source_url) return [];
    return [{
      series: seriesNames[series], source: officialSource(season.source_url),
      provisional: series === 'rallycross' && year === '2024',
    }];
  });
  return { awards, driverAwards, ownerPreviewAwards, events, sources, withheldEvents };
}
