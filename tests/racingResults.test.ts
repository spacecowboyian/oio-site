import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import archive from '../src/data/racing-results.json';
import review from '../src/data/racing-verification.json';
import { getYearResults, officialSource, resultYears } from '../src/lib/racingResults';

test('all existing year URLs remain available, including years without season awards', () => {
  assert.deepEqual(resultYears, ['2026', '2025', '2024', '2023', '2022', '2021', '2020', '2019', '2018', '2017']);
  for (const year of ['2017', '2020', '2024', '2026']) {
    assert.equal(getYearResults(year).awards.length, 0, year);
  }
});

test('only individually reviewed season standings become awards', () => {
  const expected = { 2018: 2, 2019: 3, 2021: 5, 2022: 1, 2023: 1, 2025: 3 };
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
    const winner = getYearResults(year).awards.find(row => row.series === 'KCRSCCA RallyCross')!;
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
  assert.equal(sources.find(source => source.series === 'KCRSCCA RallyCross')?.provisional, true);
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
      assert.match(award.source, /^https:\/\/www\.kcrscca\.org\//);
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
    driver: 'Ryan Redenbaugh', classCode: 'PF', position: 2, trophy: true, finish: '2',
  });
  assert.ok(!getYearResults('2023').events.some(event => event.title === 'Event 06'));
  const dns = getYearResults('2023').events.find(event => event.title === 'Event 02')!
    .results.find(row => row.driver === 'Ian Jennings')!;
  assert.equal(dns.finish, 'DNS');
  assert.equal(dns.trophy, false);
});

test('later event schema retains explicit trophies without inferring one from a win', () => {
  const events = getYearResults('2025').events;
  assert.equal(events.find(event => event.source.endsWith('kcrx_event_1_fin.htm'))?.results[0].trophy, true);
  const event8 = events.find(event => event.source.endsWith('kcrx_event_8_fin.htm'))!;
  assert.ok(event8.results.every(row => row.trophy === false));
  assert.equal(events.find(event => event.source.endsWith('ksrx-december-2025_fin.htm'))?.results
    .find(row => row.driver === 'Richard Thompson')?.trophy, true);
});

test('unavailable sources stay unpublished, and missing years stay empty', () => {
  const year = getYearResults('2026');
  assert.equal(year.withheldEvents, 1);
  assert.deepEqual(year.events, []);
  assert.equal(getYearResults('2020').withheldEvents, 7);
  assert.deepEqual(getYearResults('2016').awards, []);
  assert.deepEqual(getYearResults('2016').events, []);
});

test('source links use checked HTTPS regional hosts and reject unrelated hosts', () => {
  assert.equal(officialSource('http://www.ksscca.org/results.htm'), 'https://www.ksscca.org/results.htm');
  assert.equal(officialSource('https://kcrscca.org/results.htm'), 'https://www.kcrscca.org/results.htm');
  assert.throws(() => officialSource('https://example.com/results.htm'), /Unexpected/);
  assert.throws(() => officialSource('javascript:alert(1)'), /Unexpected/);
});
