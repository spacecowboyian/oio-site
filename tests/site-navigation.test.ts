import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withSiteNavigation } from '../src/lib/legacySiteHtml';
import { primaryNavigation, renderSiteNavigation } from '../src/lib/siteNavigation';

test('primary destinations share the apparel-first order on every header', () => {
  assert.deepEqual(
    primaryNavigation.map(({ label }) => label),
    ['Merch', 'Videos', 'Schedule', 'Pitware', 'Sponsors', 'Contact'],
  );

  const html = renderSiteNavigation('/');
  const labels = [...html.matchAll(/<li(?: class="site-header__home-link")?><a [^>]*>([^<]+)<\/a><\/li>/g)]
    .map(([, label]) => label);

  assert.deepEqual(labels, ['Home', 'Merch', 'Videos', 'Schedule', 'Pitware', 'Sponsors', 'Contact']);
  assert.doesNotMatch(html, />Shirts<|>People<|>Watch</);
});

test('legacy pages replace their old header and homepage receives its video treatment', () => {
  const legacyHtml = '<html><head></head><body><nav><a href="#old">Old links</a></nav><main>Page</main></body></html>';

  const homepage = withSiteNavigation(legacyHtml, true);
  const merch = withSiteNavigation(legacyHtml);

  assert.match(homepage, /<nav class="site-header" data-homepage data-site-navigation/);
  assert.match(merch, /<nav class="site-header" data-site-navigation/);
  assert.doesNotMatch(merch, /data-homepage/);
  assert.doesNotMatch(homepage, /href="#old"/);
  assert.throws(() => withSiteNavigation('<main>No navigation</main>'), /Could not replace/);
});

test('mobile toggle exposes its accessible state and shift pattern without a visible label', () => {
  const html = renderSiteNavigation('/preview/');

  assert.match(html, /aria-label="Open navigation menu" aria-expanded="false" aria-controls="site-primary-menu"/);
  assert.match(html, /class="site-header__chevron"/);
  assert.match(html, /class="site-header__shift-pattern"/);
  assert.equal((html.match(/<circle /g) ?? []).length, 6);
  assert.match(html, /href="\/preview\/pitware\/"/);
  assert.doesNotMatch(html, />Menu</);
});
