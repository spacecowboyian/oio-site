import assert from 'node:assert/strict';
import { test } from 'node:test';
import { replaceLegacySiteHeader } from '../src/lib/legacySiteHtml';
import { renderSiteHeader, siteNavigation } from '../src/lib/siteNavigation';

test('primary destinations share the apparel-first order on every header', () => {
  assert.deepEqual(siteNavigation.map(({ label }) => label), [
    'Merch',
    'Videos',
    'Schedule',
    'Pitware',
    'Sponsors',
    'Contact',
  ]);
  const header = renderSiteHeader('/preview/');
  assert.match(header, /href="\/preview\/" aria-label="OIO Racing home"/);
  assert.match(header, /src="\/preview\/site-header\.js"/);
  assert.match(header, /class="site-header__mobile-home" href="\/preview\/">Home/);

  const hrefs = [...header.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)].map(([, href, label]) => [label, href]);
  assert.deepEqual(hrefs, [
    ['Merch', '/preview/merch/'],
    ['Videos', '/preview/videos'],
    ['Schedule', '/preview/schedule'],
    ['Pitware', '/preview/pitware/'],
    ['Sponsors', '/preview/sponsors'],
    ['Contact', '/preview/contact'],
  ]);
});

test('mobile toggle exposes accessible state and a six-endpoint shift pattern', () => {
  const header = renderSiteHeader();
  assert.match(header, /aria-label="Open menu" aria-expanded="false" aria-controls="primary-menu"/);
  assert.equal((header.match(/<circle /g) ?? []).length, 6);
  assert.match(header, /site-header__chevron/);
});

test('legacy pages replace their route-specific navigation with the shared header', () => {
  const html = replaceLegacySiteHeader('<html><head></head><body><nav><a href="#crew">People</a></nav><main /></body></html>');
  assert.match(html, /aria-label="Primary"/);
  assert.match(html, /href="\/pitware\/">Pitware/);
  assert.doesNotMatch(html, /href="#crew"/);
});

test('legacy header replacement rejects missing or duplicate navigation', () => {
  assert.throws(() => replaceLegacySiteHeader('<main />'), /Could not replace the legacy site navigation/);
  assert.throws(() => replaceLegacySiteHeader('<nav></nav><nav></nav>'), /Could not replace the legacy site navigation/);
});
