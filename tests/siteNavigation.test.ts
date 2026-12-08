import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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
  assert.match(header, /site-header__chevron[\s\S]*site-header__shift-pattern/);
  const pattern = header.match(/<svg class="site-header__shift-pattern"[^>]*>([\s\S]*?)<\/svg>/)?.[1];
  assert.ok(pattern);
  assert.match(pattern, /<path d="M22 8v40M36 8v40M50 8v40M22 28h28" \/>/);
  const endpoints = [...pattern.matchAll(/<circle cx="(\d+)" cy="(\d+)" r="3" \/>/g)]
    .map(([, x, y]) => [Number(x), Number(y)]);
  assert.deepEqual(endpoints, [[22, 8], [36, 8], [50, 8], [22, 48], [36, 48], [50, 48]]);
  assert.equal((pattern.match(/<circle\b/g) ?? []).length, 6);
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

test('legacy template is private and can still render the shared header', () => {
  assert.equal(existsSync(new URL('../public/oio-site.html', import.meta.url)), false);
  const template = readFileSync(new URL('../src/templates/oio-site.html', import.meta.url), 'utf8');
  const html = replaceLegacySiteHeader(template);
  assert.match(html, /aria-label="Primary"/);
  assert.match(html, /id="home-page"/);
  assert.match(html, /id="merch-page"/);
});

test('mobile menu is constrained and aligned for scrolling', () => {
  const css = readFileSync(new URL('../public/site-header.css', import.meta.url), 'utf8');
  const mobileMenu = css.match(/@media \(max-width: 800px\)[\s\S]*?\.site-header__links\s*\{([^}]*)\}/)?.[1];
  assert.ok(mobileMenu);
  assert.match(mobileMenu, /justify-content:\s*flex-start/);
  assert.match(mobileMenu, /max-height:\s*calc\(100vh - 72px\)/);
  assert.match(mobileMenu, /max-height:\s*calc\(100dvh - 72px\)/);
  assert.match(mobileMenu, /overflow-y:\s*auto/);
});
