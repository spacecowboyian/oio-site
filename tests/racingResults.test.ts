import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { dev } from 'astro';
import { transpileModule, ModuleKind } from 'typescript';
import archive from '../src/data/racing-results.json';
import currentStandings from '../src/data/racing-current-standings.json';
import review from '../src/data/racing-verification.json';
import tokens from '../src/styles/apex/tokens.json';
import { createYearChangeHandler } from '../src/lib/calendarYear';
import { currentYear, displayClassCode, getClassFullName, getCurrentSeasonStandings, getUpcomingEvents, getYearResults, officialSource, placeWords, resultYears } from '../src/lib/racingResults';

test('results ordering preserves focused links on same-year ticks and refreshes on rollover', () => {
  let focusedLink = '';
  let currentYearHref = '/2025/';
  const yearLinks = ['2025', '2024'];
  const eventDates = ['2025-01-01', '2025-12-01'];
  const updateOrder = createYearChangeHandler(year => {
    focusedLink = '';
    currentYearHref = `/${year}/`;
    if (!yearLinks.includes(year)) yearLinks.push(year);
    yearLinks.sort((a, b) => Number(b) - Number(a));
    eventDates.sort((a, b) => year === '2025' ? b.localeCompare(a) : a.localeCompare(b));
  });

  updateOrder('2025');
  focusedLink = 'year-link';
  updateOrder('2025');
  assert.equal(focusedLink, 'year-link');
  assert.deepEqual(yearLinks, ['2025', '2024']);

  focusedLink = 'result-source-link';
  updateOrder('2025');
  assert.equal(focusedLink, 'result-source-link');
  assert.deepEqual(eventDates, ['2025-12-01', '2025-01-01']);

  updateOrder('2026');
  assert.equal(focusedLink, '');
  assert.equal(currentYearHref, '/2026/');
  assert.deepEqual(yearLinks, ['2026', '2025', '2024']);
  assert.deepEqual(eventDates, ['2025-01-01', '2025-12-01']);
});

test('current standings follow the local year on load, rollover, and restoration', () => {
  const page = readFileSync(new URL('../src/pages/[year].astro', import.meta.url), 'utf8');
  const script = page.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script);
  const js = transpileModule(script.replace(/import \{ createYearChangeHandler \} from '[^']+';/, ''), {
    compilerOptions: { module: ModuleKind.None },
  }).outputText;

  for (const initialYear of [2026, 2027]) {
    let year = initialYear;
    let tick = () => {};
    const standings = { hidden: false };
    const document = {
      querySelector: (selector: string) => {
        if (selector === '.past-event-results') return { dataset: { year: '2026' } };
        if (selector === '[data-current-season-standings]') return standings;
        return null;
      },
      querySelectorAll: () => [],
    };
    class LocalDate extends Date {
      constructor() { super(year, 0, 1); }
    }
    runInNewContext(js, {
      createYearChangeHandler, document, Date: LocalDate,
      window: { setInterval: (callback: () => void) => { tick = callback; } },
    });
    assert.equal(standings.hidden, initialYear !== 2026);
    year = 2027;
    tick();
    assert.equal(standings.hidden, true);
    year = 2026;
    tick();
    assert.equal(standings.hidden, false);
  }
});

test('all existing year URLs remain available, including years without season awards', () => {
  assert.ok(resultYears.includes(currentYear));
  assert.deepEqual(resultYears, [...resultYears].sort((a, b) => Number(b) - Number(a)));
  for (const year of ['2025', '2024', '2023', '2022', '2021', '2020', '2019', '2018', '2017']) {
    assert.ok(resultYears.includes(year), year);
  }
  for (const year of ['2017', '2024', '2026']) {
    assert.equal(getYearResults(year).awards.length, 0, year);
  }
});

test('season awards follow homepage order, then alphabetical order, with region and placement grouped', () => {
  assert.deepEqual(getYearResults('2025').driverAwards.map(driver => driver.driver),
    ['Ian Jennings', 'Ryan Redenbaugh', 'Richard Thompson', 'Miles Smith']);
  assert.deepEqual(getYearResults('2019').driverAwards.map(driver => driver.driver),
    ['Ian Jennings', 'Ryan Redenbaugh', 'Richard Thompson', 'Keegan Wilhelm']);
  const { awards, driverAwards } = getYearResults('2021');
  assert.deepEqual(driverAwards.map(driver => driver.driver), ['Ian Jennings', 'Ryan Redenbaugh']);
  assert.equal(new Set(driverAwards.map(driver => driver.driver)).size, driverAwards.length);
  assert.deepEqual(driverAwards[0].awards.map(award => [award.series, award.position]), [
    ['KC Region Autocross', 1], ['KC Region Autocross', 3], ['KC Region Autocross', 5],
  ]);
  assert.deepEqual(driverAwards[1].awards.map(award => [award.series, award.position]), [
    ['KC Region Autocross', 1], ['KC Region RallyCross', 1],
  ]);
  assert.equal(driverAwards.reduce((count, driver) => count + driver.awards.length, 0), awards.length);
  assert.deepEqual(getYearResults('2025').driverAwards.find(driver => driver.driver === 'Ian Jennings')!
    .awards.map(award => [award.series, award.position]), [
      ['KC Region RallyCross', 2], ['Kansas Region RallyCross', 1],
    ]);
});

test('KC Region display labels cover awards, sources, events, and source-supplied event titles', () => {
  const results = getYearResults('2019');
  assert.ok(results.awards.some(award => award.series === 'KC Region Autocross'));
  assert.ok(results.awards.some(award => award.series === 'KC Region RallyCross'));
  assert.ok(results.sources.some(source => source.series === 'KC Region RallyCross'));
  assert.ok(results.events.some(event => event.series === 'KC Region RallyCross'));
  const rawEvent = archive.rallycross['2025'].events[0];
  const originalTitle = rawEvent.event_name;
  rawEvent.event_name = 'KCRSCCA Event 1';
  try {
    const event = getYearResults('2025').events.find(row => row.source === officialSource(rawEvent.source_url))!;
    assert.equal(event.title, 'KC Region Event 1');
    assert.equal(rawEvent.event_name, 'KCRSCCA Event 1');
    assert.equal(event.source, officialSource(rawEvent.source_url));
  } finally {
    rawEvent.event_name = originalTitle;
  }
});

test('additional reviewed drivers follow the homepage drivers alphabetically', () => {
  const standings = archive.ksrallycross.season_standings['2025'].oio_drivers;
  const reviewed = review.season_awards.ksrallycross['2025'];
  standings.push({ ...standings[0], driver: 'Keegan Wilhelm' }, { ...standings[0], driver: 'Hudson Smith' });
  reviewed.push(['Keegan Wilhelm', 'sr', '1T'], ['Hudson Smith', 'sr', '1T']);
  try {
    assert.deepEqual(getYearResults('2025').driverAwards.map(driver => driver.driver),
      ['Ian Jennings', 'Ryan Redenbaugh', 'Richard Thompson', 'Hudson Smith', 'Keegan Wilhelm', 'Miles Smith']);
  } finally {
    standings.splice(-2);
    reviewed.splice(-2);
  }
});

test('place wording handles podium, later and unclassified results', () => {
  for (const [position, expected] of [
    [1, 'First place'], [2, 'Second place'], [3, 'Third place'], [4, 'Fourth place'],
    [11, 'Eleventh place'], [12, 'Twelfth place'], [20, 'Twentieth place'],
    [21, 'Twenty-first place'], [41, 'Forty-first place'], [100, 'One hundredth place'],
    [101, 'One hundred first place'], [1000, 'One thousandth place'],
  ] as const) {
    assert.equal(placeWords(position), expected);
  }
  assert.equal(placeWords(0), 'Unclassified');
});

test('podium marker numeral colors meet normal-text contrast against Apex black', () => {
  const luminance = (hex: string) => {
    const channels = hex.match(/[0-9a-f]{2}/gi)!.map(channel => {
      const value = parseInt(channel, 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  const black = luminance(tokens.color.base.black);
  for (const color of [tokens.color.core.spark.ramp['500'], tokens.color.base.muted, tokens.color.support.rust.ramp['500']]) {
    assert.ok((luminance(color) + 0.05) / (black + 0.05) >= 4.5, color);
  }
});

test('current-year events are newest-first while archived years are oldest-first', () => {
  const events = getYearResults('2025', '2025').events;
  assert.ok(events.length > 1);
  assert.deepEqual(events.map(event => event.date), [...events.map(event => event.date)].sort().reverse());
  const archived = getYearResults('2025', '2026').events;
  assert.deepEqual(archived.map(event => event.date), [...archived.map(event => event.date)].sort());
  const rawEvents = archive.rallycross['2025'].events;
  const [first, second] = rawEvents;
  const secondDate = second.date;
  second.date = first.date;
  try {
    const sameDateTitles = rawEvents.slice(0, 2).map(event => event.event_name);
    for (const activeYear of ['2025', '2026']) {
      const tied = getYearResults('2025', activeYear).events
        .filter(event => sameDateTitles.includes(event.title));
      assert.deepEqual(tied.map(event => event.title), sameDateTitles);
    }
  } finally {
    second.date = secondDate;
  }
});

test('the verified Kansas Region event is upcoming only before its date and while in the active year', () => {
  const before = getUpcomingEvents('2026', new Date(2026, 11, 11), '2026');
  assert.equal(before.length, 1);
  assert.deepEqual(before[0], {
    year: '2026',
    date: '2026-12-12',
    title: 'Kansas Region RallyCross',
    location: "McCain's Offroad Park, Carbondale, KS",
    calendar: 'https://www.ksscca.org/rallycross-schedule-and-results/',
    eventUrl: 'https://www.scca.com/event/kansas-region-rallycross-december-12-2026/',
  });
  assert.deepEqual(getUpcomingEvents('2026', new Date(2026, 11, 13), '2026'), []);
  assert.deepEqual(getUpcomingEvents('2026', new Date(2026, 11, 11), '2027'), []);
});

test('2026 current standings are provisional, source-linked, grouped, and membership-gated', () => {
  const current = getCurrentSeasonStandings('2026', '2026')!;
  assert.equal(current.asOf, '2026-12-09');
  assert.deepEqual(current.drivers.map(driver => driver.driver),
    ['Ian Jennings', 'Ryan Redenbaugh', 'Hudson Smith']);
  const rows = current.drivers.flatMap(driver =>
    driver.standings.map(standing => ({ driver: driver.driver, ...standing })));
  assert.deepEqual(rows.map(row => [row.driver, row.series, row.classCode, row.position, row.tied, row.points]), [
    ['Ian Jennings', 'Kansas Region RallyCross', 'MF', 1, true, 100],
    ['Ryan Redenbaugh', 'KC Region RallyCross', 'MR', 2, false, 430],
    ['Ryan Redenbaugh', 'Kansas Region RallyCross', 'MR', 1, false, 300],
    ['Hudson Smith', 'KC Region RallyCross', 'NOVICE', 1, false, 400],
    ['Hudson Smith', 'Kansas Region RallyCross', 'N', 1, false, 200],
  ]);
  assert.ok(rows.filter(row => row.driver === 'Hudson Smith').every(row => row.classFullName === 'Novice'));
  assert.ok(rows.every(row => Object.hasOwn(review.members, row.driver)));
  assert.ok(current.drivers.every(driver => driver.image));
  assert.deepEqual([...new Set(rows.map(row => row.source))].sort(), [
    'https://www.kcrscca.org/results/rallyx/2026/RXFINAL26.html',
    'https://www.ksscca.org/rallycross-season-points/',
  ].sort());
  assert.ok(!rows.some(row =>
    row.driver === 'Ian Jennings' && row.series === 'KC Region RallyCross' && row.classCode === 'MR'));
  assert.match(current.withheldNote, /Ian Jennings.*MR fourth-place, 340-point line is withheld/);
  assert.match(current.notice, /not year-end certified.*eligibility remain unconfirmed/);

  for (const driver of current.drivers) {
    assert.ok(existsSync(new URL(`../public/${driver.image}`, import.meta.url)));
  }
  assert.equal(getCurrentSeasonStandings('2025', '2025'), undefined);
  assert.equal(getCurrentSeasonStandings('2026', '2027'), undefined);
  assert.deepEqual(getYearResults('2026', '2026').awards, []);
});

test('Autocross RX is excluded from season displays but retained in the archive and event finishes', () => {
  const raw = currentStandings.series.find(series => series.name === 'Kansas Region Autocross')!;
  assert.ok(raw.standings.some(row => row.driver === 'Ryan Redenbaugh' && row.class === 'RX'));
  assert.ok(!getCurrentSeasonStandings('2026', '2026')!.drivers
    .flatMap(driver => driver.standings).some(row => /Autocross/.test(row.series) && row.classCode === 'RX'));
  const event = getYearResults('2026').events.find(row =>
    row.series === 'Kansas Region Autocross' && row.date === '2026-06-27');
  assert.ok(event?.results.some(row => row.driver === 'Ryan Redenbaugh' && row.classCode === 'RX' && row.position === 1));

  const awards = review.season_awards.autocross['2022'];
  const standings = archive.autocross.season_standings['2022'].oio_drivers;
  const preview = review.owner_preview_awards;
  const originalArchive = JSON.stringify(archive);
  awards.push(['Ryan Redenbaugh', 'rx', '1T']);
  standings.push({ ...standings[0], driver: 'Ryan Redenbaugh', class: 'rx', position: 1 });
  preview.push({ ...preview[0], series: 'ksautocross', class: 'RX' });
  try {
    const results = getYearResults('2022');
    assert.ok(!results.awards.some(row => row.classCode === 'RX'));
    assert.ok(!results.driverAwards.flatMap(driver => driver.awards).some(row => row.classCode === 'RX'));
    assert.equal(results.awards[0].driver, 'Ian Jennings');
    assert.equal(results.awards[0].classCode, 'STX');
    assert.ok(!getYearResults('2024').ownerPreviewAwards.some(row => row.classCode === 'RX'));
  } finally {
    awards.pop();
    standings.pop();
    preview.pop();
  }
  assert.equal(JSON.stringify(archive), originalArchive);
});

test('unreviewed classes and empty drivers are withheld before grouping', () => {
  const classes = currentStandings.series[0].range_review.classes;
  const original = classes.MR;
  const rows = currentStandings.series[0].standings;
  rows.push({ driver: 'Richard Thompson', class: 'Unreviewed', position: 1, points: 100 });
  try {
    classes.MR = 1;
    const drivers = getCurrentSeasonStandings('2026', '2026')!.drivers;
    assert.ok(!drivers.flatMap(driver => driver.standings).some(row =>
      row.series === 'KC Region RallyCross' && row.classCode === 'MR'));
    assert.ok(!drivers.some(driver => driver.driver === 'Miles Smith'));
    assert.ok(!drivers.some(driver => driver.driver === 'Richard Thompson'));
  } finally {
    classes.MR = original;
    rows.pop();
  }
});

test('current standings appear between upcoming events and past results with grouped accessible links', () => {
  const page = readFileSync(new URL('../src/pages/[year].astro', import.meta.url), 'utf8');
  const upcoming = page.indexOf('<section aria-labelledby="upcoming-events"');
  const standings = page.indexOf('data-current-season-standings');
  const past = page.indexOf('<section aria-labelledby="event-results"');
  assert.ok(upcoming >= 0 && upcoming < standings && standings < past);
  const section = page.slice(standings, past);
  assert.match(section, /Current Season Standings/);
  assert.match(section, /Region-reported provisional standings/);
  assert.doesNotMatch(section, /champion|troph|final results|standing\.snapshot/i);
  assert.match(section, /regionGroups\(driver\.standings\)/);
  assert.match(section, /aria-label=\{`\$\{standing\.series\} official standings`\}/);
  assert.match(section, /medal-\$\{standing\.position\}/);
  assert.match(page, /\.standings-source:focus-visible/);
  assert.match(page, /grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
});

test('class abbreviations resolve reviewed names for awards, current standings, and event results', () => {
  assert.equal(getClassFullName('MR'), 'Modified Rear Wheel Drive');
  assert.equal(getClassFullName('N'), 'Novice');
  assert.equal(getClassFullName('EST'), 'E Street Touring');
  assert.equal(getClassFullName('RX'), 'Rallycross');
  assert.equal(getClassFullName('unreviewed'), undefined);

  const award = getYearResults('2025').awards.find(row => row.classCode === 'MR')!;
  assert.equal(award.classFullName, 'Modified Rear Wheel Drive');
  const standings = getCurrentSeasonStandings('2026', '2026')!.drivers
    .flatMap(driver => driver.standings);
  assert.ok(standings.some(row => row.classCode === 'N' && row.classFullName === 'Novice'));
  const events = getYearResults('2026').events.flatMap(event => event.results);
  assert.ok(events.some(row => row.classCode === 'NOVICE' && row.classFullName === 'Novice'));

  const page = readFileSync(new URL('../src/pages/[year].astro', import.meta.url), 'utf8');
  assert.equal((page.match(/<RacingClass /g) ?? []).length, 4);
  const component = readFileSync(new URL('../src/components/RacingClass.astro', import.meta.url), 'utf8');
  assert.match(component, /<summary aria-label=\{`\$\{displayCode\}: \$\{fullName\}`\}>\s*<abbr title=\{fullName\}>\{displayCode\}<\/abbr>\s*<span class="class-tooltip" role="tooltip">\{fullName\}<\/span>\s*<\/summary>/);
  assert.match(component, /\.class-definition:hover \.class-tooltip/);
  assert.match(component, /\.class-definition:focus-within \.class-tooltip/);
  assert.match(component, /\.class-definition\[open\] \.class-tooltip/);
  assert.match(component, /summary:focus-visible/);
});

test('Novice display codes do not change source codes or their definitions', () => {
  for (const [source, display, name] of [
    ['NOVICE', 'N', 'Novice'],
    ['N', 'N', 'Novice'],
    ['NOVICE/HS', 'N/HS', 'Novice / H Street'],
    ['NOVICE/STS', 'N/STS', 'Novice / Street Touring S'],
    ['EP (NOVICE)', 'EP (N)', 'E Prepared (Novice)'],
    ['MR', 'MR', 'Modified Rear Wheel Drive'],
  ]) {
    assert.equal(displayClassCode(source), display);
    assert.equal(getClassFullName(source), name);
  }
  assert.equal(displayClassCode('NOVICEPLUS'), 'NOVICEPLUS');
  assert.ok(getCurrentSeasonStandings('2026', '2026')!.drivers
    .flatMap(driver => driver.standings).some(row => row.classCode === 'NOVICE'));
  assert.ok(getYearResults('2026').events.flatMap(event => event.results)
    .some(row => row.classCode === 'NOVICE'));
});

test('visitor pages render Novice codes and definitions in standings and event results', async () => {
  const server = await dev({ root: process.cwd(), server: { host: '127.0.0.1', port: 0 }, logLevel: 'silent' });
  try {
    for (const [year, section, code, name] of [
      ['2026', 'past-event-results', 'N', 'Novice'],
      ['2017', 'past-event-results', 'N/HS', 'Novice / H Street'],
      ['2019', 'past-event-results', 'EP (N)', 'E Prepared (Novice)'],
      ['2024', 'past-event-results', 'N/STS', 'Novice / Street Touring S'],
      ['2025', 'award-card', 'MR', 'Modified Rear Wheel Drive'],
      ...(currentYear === '2026' ? [['2026', 'current-season-standings', 'N', 'Novice']] : []),
    ]) {
      const response = await fetch(`http://127.0.0.1:${server.address.port}/${year}/`);
      assert.equal(response.status, 200);
      const html = await response.text();
      const sectionStart = html.search(new RegExp(`class="[^"]*\\b${section}\\b`));
      assert.notEqual(sectionStart, -1, `${year}: ${section}`);
      const content = html.slice(sectionStart, html.indexOf(section === 'award-card' ? '</article>' : '</section>', sectionStart));
      const label = `${code}: ${name}`;
      const summaryStart = content.indexOf(`aria-label="${label}"`);
      assert.notEqual(summaryStart, -1, `${year}: ${label}`);
      const summary = content.slice(summaryStart, content.indexOf('</summary>', summaryStart));
      assert.ok(summary.includes(`title="${name}"`), label);
      assert.match(summary, new RegExp(`>${code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</abbr>`));
      assert.ok(summary.includes(`>${name}</span>`), label);
    }
  } finally {
    await server.stop();
  }
});

test('every rendered result class has a full-name definition', () => {
  const codes = new Set<string>();
  for (const year of resultYears) {
    const results = getYearResults(year);
    for (const row of [...results.awards, ...results.events.flatMap(event => event.results)]) {
      codes.add(row.classCode);
    }
  }
  const standings = getCurrentSeasonStandings('2026', '2026');
  for (const row of standings?.drivers.flatMap(driver => driver.standings) ?? []) {
    codes.add(row.classCode);
  }

  for (const code of codes) {
    assert.ok(getClassFullName(code)?.trim(), `Missing full-name definition for ${code}`);
  }
  assert.equal(getClassFullName('CAMT'), 'Classic American Muscle Traditional');
  assert.equal(getClassFullName('EST'), 'E Street Touring');
  assert.equal(getClassFullName('RX'), 'Rallycross');
  assert.equal(getClassFullName('O4'), 'Open All Wheel Drive');
  assert.equal(getClassFullName('EP'), 'E Prepared');
  assert.equal(getClassFullName('HS'), 'H Street');
  assert.equal(getClassFullName('STS'), 'Street Touring S');
  assert.equal(getClassFullName('EP (NOVICE)'), 'E Prepared (Novice)');
  assert.equal(getClassFullName('NOVICE/HS'), 'Novice / H Street');
  assert.equal(getClassFullName('NOVICE/STS'), 'Novice / Street Touring S');

  const component = readFileSync(new URL('../src/components/RacingClass.astro', import.meta.url), 'utf8');
  assert.match(component, /<span>\{displayCode\}<\/span>/);
  assert.match(component, /summary \{[^}]*text-decoration: underline dashed; text-decoration-thickness: 1px/);
  assert.doesNotMatch(component, /span \{[^}]*text-decoration: underline/);
});

test('season award and current standings cards put the driver name beside the illustration', () => {
  const page = readFileSync(new URL('../src/pages/[year].astro', import.meta.url), 'utf8');
  for (const card of ['award-card', 'standing-card']) {
    const markup = page.slice(page.indexOf(`<article class="${card}">`), page.indexOf('</article>', page.indexOf(`<article class="${card}">`)));
    assert.match(markup, /<div class="driver-stage">[\s\S]*?<img [\s\S]*?<h3>\{driver\.driver\}<\/h3>\s*<\/div>\s*<div class="driver-body">/);
    assert.doesNotMatch(markup, /<div class="driver-body">\s*<h3>/);
  }
  assert.match(page, /\.driver-stage \{[^}]*min-height: 5\.5rem/);
  assert.match(page, /\.driver-stage img \{[^}]*align-self: flex-end;[^}]*margin-top: -1\.75rem/);
  assert.match(page, /\.driver-stage h3 \{[^}]*overflow-wrap: anywhere/);
});

test('medallions and placement text share a wrapping unit before the source link', () => {
  const page = readFileSync(new URL('../src/pages/[year].astro', import.meta.url), 'utf8');
  assert.match(page, /<span class="placement">\s*\{\(award\.position <= 3 \|\| award\.trophy\) && <span class=\{[\s\S]*?<span>\{[^<]*placeWords\(award\.position\)[^<]*<\/span>\s*<\/span>\s*<a class="standings-source"/);
  assert.match(page, /<span class="placement">\s*\{standing\.position <= 3 && <span class=\{[\s\S]*?<span>\{[^<]*placeWords\(standing\.position\)[^<]*<\/span>\s*<\/span>\s*<a class="standings-source"/);
  assert.match(page, /\(award\.position <= 3 \|\| award\.trophy\) && <span class=\{`medal medal-\$\{award\.position <= 3 \? award\.position : 'later'\}`\}/);
  assert.match(page, /\.medal-later \{ background: var\(--apex-black\); color: var\(--apex-steel-light\); \}/);
  assert.match(page, /\.medal \{[^}]*display: inline-grid; place-items: center/);
  assert.doesNotMatch(page, /\.medal > span \{[^}]*transform/);
  assert.match(page, /\.placement \{[^}]*min-width: 0;[^}]*overflow-wrap: anywhere/);
  assert.match(page, /\.standings-source \{[^}]*flex-shrink: 0/);
});

test('only explicit season trophy markers add a fourth-place season circle', () => {
  const milesAward = getYearResults('2025').awards.find(award =>
    award.driver === 'Miles Smith' && award.series === 'KC Region RallyCross')!;
  assert.deepEqual([milesAward.position, milesAward.marker, milesAward.trophy], [4, '4T', true]);

  const reviewedRows = review.season_awards.rallycross['2025'];
  const milesMarker = reviewedRows.find(row => row[0] === 'Miles Smith' && row[1] === 'mr')!;
  const originalMarker = milesMarker[2];
  milesMarker[2] = '4';
  try {
    const unmarkedFourth = getYearResults('2025').awards.find(award =>
      award.driver === 'Miles Smith' && award.series === 'KC Region RallyCross')!;
    assert.deepEqual([unmarkedFourth.position, unmarkedFourth.marker, unmarkedFourth.trophy], [4, '4', false]);
  } finally {
    milesMarker[2] = originalMarker;
  }
});

test('visitor-facing event results omit trophy markers and cars without source support', () => {
  const page = readFileSync(new URL('../src/pages/[year].astro', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /Event trophy|No T marker|event trophy/i);
  const results = getYearResults('2025').events.flatMap(event => event.results);
  assert.ok(results.some(result => result.car));
  const rawEvent = archive.rallycross['2025'].events[0];
  const rawResult = rawEvent.oio_drivers[0] as { name?: string; car?: string };
  const originalCar = rawResult.car;
  rawResult.car = undefined;
  try {
    const event = getYearResults('2025').events.find(event =>
      event.source === officialSource(rawEvent.source_url))!;
    const row = event.results.find(result => result.driver === rawResult.name)!;
    assert.equal(Object.hasOwn(row, 'car'), false);
  } finally {
    rawResult.car = originalCar;
  }
});

test('only individually reviewed season standings become awards', () => {
  const expected = { 2018: 5, 2019: 7, 2020: 5, 2021: 5, 2022: 1, 2023: 1, 2025: 6 };
  for (const [year, count] of Object.entries(expected)) {
    assert.equal(getYearResults(year).awards.length, count, year);
  }
  assert.deepEqual(getYearResults('2023').awards.map(({ driver, classCode, position, marker }) =>
    [driver, classCode, position, marker]), [['Ryan Redenbaugh', 'MR', 1, '1T']]);
  assert.equal(getYearResults('2022').awards[0].champion, false);
  assert.equal(getYearResults('2022').awards[0].marker, '3T');
});

test('championship positions without T markers do not invent physical trophies', () => {
  for (const year of ['2018', '2021']) {
    const winner = getYearResults(year).awards.find(row => row.series === 'KC Region RallyCross')!;
    assert.equal(winner.position, 1);
    assert.equal(winner.champion, true);
    assert.equal(winner.trophy, false);
    assert.equal(winner.marker, '1');
  }
});

test('event trophies never create season awards, including provisional 2024 standings', () => {
  const { awards, events, sources } = getYearResults('2024');
  assert.equal(awards.length, 0);
  assert.ok(events.some(event => event.results.some(row => row.trophy)));
  assert.equal(sources.find(source => source.series === 'KC Region RallyCross')?.provisional, true);
});

test('2024 owner-attested preview remains separate from verified standings', () => {
  const { awards, ownerPreviewAwards } = getYearResults('2024');
  assert.deepEqual(awards, []);
  assert.deepEqual(ownerPreviewAwards.map(row => [row.driver, row.classCode, row.position]), [
    ['Ian Jennings', 'MR', 2], ['Ryan Redenbaugh', 'PF', 2],
  ]);
  assert.match(ownerPreviewAwards[1].class_note, /interim table and recollection/);
  assert.ok(ownerPreviewAwards.every(row => row.source.endsWith('/2024/kcr_rallyx_championship_points.htm')));
  assert.equal(getYearResults('2023').ownerPreviewAwards.length, 0);
});

test('2024 visitor page qualifies owner-attested cards and links both sources', async () => {
  const server = await dev({ root: process.cwd(), server: { host: '127.0.0.1', port: 0 }, logLevel: 'silent' });
  try {
    const response = await fetch(`http://127.0.0.1:${server.address.port}/2024/`);
    assert.equal(response.status, 200);
    const html = await response.text();
    const start = html.indexOf('id="owner-awards"');
    const section = html.slice(start, html.indexOf('</section>', start));
    assert.ok(start >= 0);
    assert.match(section, /Ian Jennings/);
    assert.match(section, /Ryan Redenbaugh/);
    assert.match(section, /PF supported by the interim table and recollection/);
    assert.match(section, /October 11 interim snapshot, not final standings/);
    assert.match(section, /issuecomment-7568987293/);
    assert.equal((section.match(/kcr_rallyx_championship_points\.htm/g) ?? []).length, 2);
    assert.doesNotMatch(section, /450 points|270 points|2T/);
  } finally {
    await server.stop();
  }
});

test('2023 reviewed Ian finishes retain chronology without DNS starts', () => {
  const events = getYearResults('2023').events.filter(event => event.series === 'KC Region Autocross');
  const ian = events.flatMap(event => event.results.filter(row => row.driver === 'Ian Jennings')
    .map(row => [event.date, row.classCode, row.position, row.car]));
  assert.deepEqual(ian, [
    ['2023-04-30', 'DS', 3, '2022 Toyota GR86'],
    ['2023-06-18', 'DS', 2, '2022 Toyota GR86'],
    ['2023-08-27', 'DS', 1, '2022 Toyota GR86'],
    ['2023-09-24', 'DS', 1, '2022 Toyota GR86'],
    ['2023-11-05', 'HCS', 2, '1972 Toyota Celica'],
  ]);
  assert.equal(events.at(-1)?.source, 'https://www.kcrscca.org/results/solo/2023/2023Halloweenie_fin.htm');
  const rally = getYearResults('2023').events.filter(event => event.series === 'KC Region RallyCross')
    .flatMap(event => event.results.filter(row => row.driver === 'Ian Jennings').map(row => [event.date, row.classCode, row.position]));
  assert.deepEqual(rally, [['2023-04-02', 'MF', 2], ['2023-05-07', 'MR', 2], ['2023-11-12', 'MF', 1]]);
});

test('all public results use the confirmed roster and exclude Hitchcock', () => {
  assert.ok(!archive.metadata.drivers.some(driver => /Hitchcock/.test(driver)));
  assert.ok(!Object.keys(review.members).some(driver => /Hitchcock/.test(driver)));
  for (const year of resultYears) {
    const results = getYearResults(year);
    assert.doesNotMatch(JSON.stringify(results), /Hitchcock/);
    for (const row of [...results.awards, ...results.events.flatMap(event => event.results)]) {
      assert.ok(Object.hasOwn(review.members, row.driver));
    }
  }
  assert.ok(getYearResults('2019').events.some(event =>
    event.results.some(row => row.driver === 'Parker Jennings')));
});

test('each season award has its cited official source and an already-public roster image', () => {
  const roster = readFileSync(new URL('../public/preview/team/index.html', import.meta.url), 'utf8');
  for (const year of resultYears) {
    for (const award of getYearResults(year).awards) {
      assert.match(award.source, /^https:\/\/www\.(?:kcrscca|ksscca)\.org\//);
      assert.ok(award.image);
      assert.ok(existsSync(new URL(`../public/${award.image}`, import.meta.url)));
      assert.ok(roster.includes(award.image.replace('preview/', '../')));
    }
  }
});

test('source-supported event corrections preserve class, position, and trophy separately', () => {
  const midiv = getYearResults('2024').events.find(event => event.title === 'MiDiv Day 1')!;
  assert.equal(midiv.results.find(row => row.driver === 'Ian Jennings')?.trophy, true);
  const enduro = getYearResults('2024').events.find(event =>
    event.source.endsWith('/ksrx-nov24-endurocross_fin.htm'))!;
  assert.deepEqual(enduro.results[0], {
    driver: 'Ryan Redenbaugh', classCode: 'PF', position: 2, classFullName: 'Prepared Front Wheel Drive',
    car: '2007 Honda Fit', trophy: true, finish: '2',
  });
  assert.ok(!getYearResults('2023').events.some(event => event.title === 'Event 06'));
  assert.ok(!getYearResults('2023').events.find(event => event.title === 'Event 02')!
    .results.some(row => row.driver === 'Ian Jennings'));
});

test('later event schema retains explicit trophies without inferring one from a win', () => {
  const events = getYearResults('2025').events;
  assert.equal(events.find(event => event.source.endsWith('kcrx_event_1_fin.htm'))?.results[0].trophy, true);
  const event8 = events.find(event => event.source.endsWith('kcrx_event_8_fin.htm'))!;
  assert.ok(event8.results.every(row => row.trophy === false));
  assert.equal(events.find(event => event.source.endsWith('ksrx-december-2025_fin.htm'))?.results
    .find(row => row.driver === 'Richard Thompson')?.trophy, true);
  assert.equal(events.find(event => event.source.endsWith('kcrx_event_1_fin.htm'))?.results
    .find(row => row.driver === 'Ryan Redenbaugh')?.car, '2007 Honda Fit');
});

test('recovered Kansas final standings are independent of event trophies', () => {
  const awards = getYearResults('2020').awards.filter(award => award.series === 'Kansas Region RallyCross');
  assert.equal(awards.length, 3);
  assert.ok(awards.every(award => award.series === 'Kansas Region RallyCross'));
  assert.deepEqual(awards.map(award => [award.driver, award.classCode, award.marker]), [
    ['Ian Jennings', 'PF', '1T'],
    ['Ryan Redenbaugh', 'MR', '1T'],
    ['Richard Thompson', 'MA', '4T'],
  ]);
  assert.ok(awards.every(award => award.source.endsWith('/2020rx__points.htm')));
  const genesis = getYearResults('2018').events.find(event => event.title === 'Genesis')!;
  assert.ok(genesis.source.endsWith('/2018/03/genesis_fin.htm'));
  assert.equal(genesis.results[0].trophy, true);
});

test('reviewed KC championships retain source markers and 2022 points do not create awards', () => {
  for (const [year, expected] of [
    ['2019', [['Ryan Redenbaugh', 'MR', '1T']]],
    ['2020', [['Ian Jennings', 'PF', '1T'], ['Ryan Redenbaugh', 'MR', '1T']]],
  ] as const) {
    const awards = getYearResults(year).awards.filter(award => award.series === 'KC Region RallyCross');
    assert.deepEqual(awards.map(({ driver, classCode, marker }) => [driver, classCode, marker]), expected);
    assert.ok(awards.every(award => award.source === `https://www.kcrscca.org/${year}-rallycross-season-points/` && award.champion && award.trophy));
  }
  const result = getYearResults('2022');
  assert.ok(result.sources.some(source => source.source === 'https://www.kcrscca.org/2022-rallycross-season-points/'));
  assert.ok(!result.awards.some(award => award.series === 'KC Region RallyCross'));
});

test('unavailable sources stay unpublished, and missing years stay empty', () => {
  const year = getYearResults('2026');
  assert.equal(year.withheldEvents, 0);
  assert.equal(year.events.length, 19);
  assert.equal(getYearResults('2020').withheldEvents, 7);
  assert.deepEqual(getYearResults('2016').awards, []);
  assert.deepEqual(getYearResults('2016').events, []);
});

test('new archive events cannot silently bypass source review', () => {
  const events = archive.rallycross['2026'].events;
  events.push({ ...events[0], event_number: 99 });
  try {
    assert.equal(getYearResults('2026').events.length, 19);
    assert.equal(getYearResults('2026').withheldEvents, 1);
  } finally {
    events.pop();
  }
});

test('2026 source-reviewed class results remain separate from season awards', () => {
  const { events, awards } = getYearResults('2026', '2026');
  assert.deepEqual(awards, []);
  assert.deepEqual(events.map(event => event.date), events.map(event => event.date).sort().reverse());
  assert.deepEqual(getYearResults('2026', '2027').events.map(event => event.date),
    events.map(event => event.date).sort());
  const expected: Record<string, string[]> = {
    '2026-03-22': ['Ryan Redenbaugh|MR|3|1990 Mazda Miata', 'Miles Smith|MR|4|1985 Toyota MR2', 'Hudson Smith|NOVICE|1|2009 Honda Fit Sport'],
    '2026-04-12': ['Hudson Smith|EST|3|2009 Honda Fit Sport', 'Miles Smith|EST|6|2009 Honda Fit Sport', 'Ian Jennings|FSP|2|1976 BMW 2002'],
    '2026-05-02': ['Ryan Redenbaugh|MF|2|1973 MG GTS'],
    '2026-05-03': ['Ryan Redenbaugh|SA|3|'],
    '2026-05-17': ['Hudson Smith|EST|4|2009 Honda Fit Sport', 'Miles Smith|EST|8|2009 Honda Fit Sport', 'Ian Jennings|FSP|2|1976 BMW 2002'],
    '2026-06-20': ['Ryan Redenbaugh|MR|1|1973 MG GTS'],
    '2026-06-27': ['Ryan Redenbaugh|RX|1|2007 Honda Fit'],
    '2026-07-12': ['Ryan Redenbaugh|MR|1|1973 MG GTS'],
    '2026-07-19': ['Ian Jennings|MR|1|1990 Mazda Miata', 'Ryan Redenbaugh|MR|4|1973 MG GTS'],
    '2026-08-02': ['Miles Smith|MF|1|2009 Honda Fit Sport', 'Ryan Redenbaugh|MR|1|1973 MG GTS', 'Ian Jennings|MR|2|1972 MG MGB-GTS', 'Hudson Smith|NOVICE|1|1972 MG MGB-GTS'],
    '2026-08-16': ['Hudson Smith|EST|10|2009 Honda Fit Sport', 'Ian Jennings|FSP|1|1976 BMW 2002'],
    '2026-08-23': ['Ian Jennings|MF|1|2009 Honda Fit Sport', 'Ryan Redenbaugh|MR|1|1973 MG GTS', 'Hudson Smith|NOVICE|1|2009 Honda Fit Sport'],
    '2026-09-19': ['Ryan Redenbaugh|EST|2|1990 Mazda Miata'],
    '2026-10-17': ['Ryan Redenbaugh|EST|2|1990 Mazda Miata', 'Keegan Wilhelm|XB|2|1982 Honda Prelude'],
    '2026-10-18': ['Ryan Redenbaugh|EST|3|1990 Mazda Miata'],
    '2026-10-25': ['Hudson Smith|HCS|3|1972 Toyota Celica', 'Ian Jennings|HCS|4|1972 Toyota Celica', 'Miles Smith|EST|9|2009 Honda Fit Sport'],
    '2026-11-01': ['Ian Jennings|MF|1|1972 MG MGB-GTS', 'Ryan Redenbaugh|MR|1|1973 MG GTS', 'Hudson Smith|NOVICE|1|2009 Honda Fit Sport'],
    '2026-11-07': ['Ian Jennings|SF|4|', 'Ryan Redenbaugh|MR|2|1973 MG GTS', 'Hudson Smith|MR|1|1990 Mazda Miata'],
    '2026-11-15': ['Ian Jennings|MR|4|1979 Ford Mustang', 'Hudson Smith|NOVICE|1|1990 Mazda Miata'],
  };
  assert.deepEqual(Object.keys(expected).sort(), events.map(event => event.date).sort());
  for (const event of events) {
    assert.deepEqual(event.results.map(row => [row.driver, row.classCode, row.position, row.car ?? ''].join('|')), expected[event.date]);
    assert.match(event.source, /^https:\/\/www\.(?:kcrscca|ksscca)\.org\//);
  }
  assert.equal(events.find(event => event.date === '2026-06-27')?.series, 'Kansas Region Autocross');
  assert.ok(events.find(event => event.date === '2026-11-01')?.source.endsWith('/RXE8%20HTML%20FINAL.html'));
  const march = archive.rallycross['2026'].events[0];
  assert.equal(march.oio_drivers[0].position, 7);
  assert.equal(march.oio_drivers[0].official_position_before_dnf_correction, 1);
  assert.equal(events.find(event => event.date === '2026-03-22')?.source, 'https://www.kcrscca.org/results/rallyx/2026/kcrx_event_1.html');
});

test('March partial review does not permit newly added or disputed rows', () => {
  const event = archive.rallycross['2026'].events[0];
  event.oio_drivers.push({ ...event.oio_drivers[1], name: 'Richard Thompson' });
  try {
    const rows = getYearResults('2026').events.find(row => row.date === '2026-03-22')!.results;
    assert.deepEqual(rows.map(row => row.driver), ['Ryan Redenbaugh', 'Miles Smith', 'Hudson Smith']);
  } finally {
    event.oio_drivers.pop();
  }
});

test('2026 source brief rows still require event review', () => {
  const reviewed = review.reviewed_events.ksautocross['2026'];
  const id = reviewed.shift()!;
  try {
    const result = getYearResults('2026');
    assert.equal(result.events.length, 18);
    assert.equal(result.withheldEvents, 1);
    assert.ok(!result.events.some(event => event.date === id));
  } finally {
    reviewed.unshift(id);
  }
});

test('source links use checked HTTPS regional hosts and reject unrelated hosts', () => {
  assert.equal(officialSource('http://www.ksscca.org/results.htm'), 'https://www.ksscca.org/results.htm');
  assert.equal(officialSource('https://kcrscca.org/results.htm'), 'https://www.kcrscca.org/results.htm');
  assert.throws(() => officialSource('https://example.com/results.htm'), /Unexpected/);
  assert.throws(() => officialSource('javascript:alert(1)'), /Unexpected/);
});
