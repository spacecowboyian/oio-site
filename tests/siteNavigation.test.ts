import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { replaceLegacySiteHeader } from '../src/lib/legacySiteHtml';
import { renderSiteHeader, siteNavigation } from '../src/lib/siteNavigation';

function setupHeaderScript(mobile = true, legacyPages = false) {
  const attributes = new Map([['aria-expanded', 'false'], ['aria-label', 'Open menu']]);
  let focusReturns = 0;
  const toggle = Object.assign(new EventTarget(), {
    getAttribute: (name: string) => attributes.get(name),
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    focus: () => { focusReturns++; },
  });
  const menu = new EventTarget();
  const links = Array.from({ length: 6 }, () => ({}));
  const gearNode = (gear: number) => {
    const attributes = new Map<string, string>();
    const classes = new Set<string>();
    return {
      dataset: { gear: String(gear) },
      classList: { toggle: (name: string, active: boolean) => active ? classes.add(name) : classes.delete(name), contains: (name: string) => classes.has(name) },
      setAttribute: (name: string, value: string) => attributes.set(name, value),
      removeAttribute: (name: string) => attributes.delete(name),
      getAttribute: (name: string) => attributes.get(name),
    };
  };
  const gearLinks = Array.from({ length: 7 }, (_, index) => gearNode(index === 0 ? 1 : index));
  const dots = Array.from({ length: 6 }, (_, index) => gearNode(index + 1));
  const header = Object.assign(new EventTarget(), {
    dataset: { open: 'false', activeGear: '1' },
    contains: (target: unknown) => target === toggle || target === menu || links.some((link) => link === target),
    querySelector: (selector: string) => selector === '.site-header__toggle' ? toggle : menu,
    querySelectorAll: (selector: string) => selector.includes('circle') ? dots : gearLinks,
  });
  const document = Object.assign(new EventTarget(), {
    querySelector: () => header,
    getElementById: () => legacyPages ? {} : null,
  });
  const viewport = Object.assign(new EventTarget(), { matches: mobile });
  const window = Object.assign(new EventTarget(), { matchMedia: () => viewport, location: { hash: '' } });
  runInNewContext(readFileSync(new URL('../public/site-header.js', import.meta.url), 'utf8'), {
    document,
    window,
  });
  return {
    header, toggle, links, document, gearLinks, dots,
    focusReturns: () => focusReturns,
    leaveFor: (relatedTarget: unknown) =>
      header.dispatchEvent(Object.assign(new Event('focusout'), { relatedTarget })),
    setHash: (hash: string) => { window.location.hash = hash; window.dispatchEvent(new Event('hashchange')); },
  };
}

test('mobile menu preserves focus through every link and closes when focus leaves in either direction', () => {
  const { header, toggle, links, leaveFor, focusReturns } = setupHeaderScript();
  toggle.dispatchEvent(new Event('click'));
  for (const target of [...links, ...links.slice().reverse(), toggle]) {
    leaveFor(target);
    assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  }
  for (const target of [{}, null]) {
    leaveFor(target);
    assert.equal(header.dataset.open, 'false');
    assert.equal(toggle.getAttribute('aria-expanded'), 'false');
    assert.equal(toggle.getAttribute('aria-label'), 'Open menu');
    assert.equal(focusReturns(), 0);
    toggle.dispatchEvent(new Event('click'));
  }
});

test('mobile menu still supports pointer toggling and Escape with focus return', () => {
  const { toggle, document, focusReturns } = setupHeaderScript();
  toggle.dispatchEvent(new Event('click'));
  toggle.dispatchEvent(new Event('click'));
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  toggle.dispatchEvent(new Event('click'));
  document.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' }));
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  assert.equal(focusReturns(), 1);
});

test('focus leaving the desktop header does not change menu state', () => {
  const { header, leaveFor, focusReturns } = setupHeaderScript(false);
  leaveFor({});
  assert.equal(header.dataset.open, 'false');
  assert.equal(focusReturns(), 0);
});

test('primary destinations share the apparel-first order on every header', () => {
  assert.deepEqual(siteNavigation.map(({ label }) => label), [
    'Merch',
    'Videos',
    'Racing',
    'Pitware',
    'Contact',
  ]);
  const header = renderSiteHeader('/preview/');
  assert.match(header, /href="\/preview\/" aria-label="OIO Racing home"/);
  assert.match(header, /src="\/preview\/site-header\.js"/);
  assert.match(header, /class="site-header__mobile-home" href="\/preview\/" data-gear="1" aria-current="location">Home/);

  const hrefs = [...header.matchAll(/<a href="([^"]+)" data-gear="\d+"(?: aria-current="location")?>([^<]+)<\/a>/g)].map(([, href, label]) => [label, href]);
  assert.deepEqual(hrefs, [
    ['Merch', '/preview/merch/'],
    ['Videos', '/preview/videos'],
    ['Racing', '/preview/schedule'],
    ['Pitware', '/preview/pitware/'],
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
  const endpoints = [...pattern.matchAll(/<circle data-gear="\d+" class="[^"]*" cx="(\d+)" cy="(\d+)" r="3" \/>/g)]
    .map(([, x, y]) => [Number(x), Number(y)]);
  assert.deepEqual(endpoints, [[22, 8], [36, 8], [50, 8], [22, 48], [36, 48], [50, 48]]);
  assert.equal((pattern.match(/<circle\b/g) ?? []).length, 6);
});

test('each route lights its numbered gear and Sponsors is absent', () => {
  const routes = ['/', '/merch/', '/videos', '/schedule', '/pitware/', '/contact'];
  routes.forEach((route, index) => {
    const header = renderSiteHeader('/preview/', `/preview${route}`);
    const pattern = header.match(/<svg class="site-header__shift-pattern"[^>]*>([\s\S]*?)<\/svg>/)?.[1];
    assert.equal((pattern?.match(/class="is-active"/g) ?? []).length, 1, route);
    const active = [...(pattern?.matchAll(/<circle data-gear="\d+" class="is-active" cx="(\d+)" cy="(\d+)"/g) ?? [])][0];
    const positions = [[22, 8], [22, 48], [36, 8], [36, 48], [50, 8], [50, 48]];
    assert.deepEqual(active?.slice(1).map(Number), positions[index], route);
    assert.doesNotMatch(header, /Sponsors|sponsors/);
  });
  assert.match(renderSiteHeader('/', '/pitware/oio-shop-shelf/'), /<circle data-gear="5" class="is-active" cx="50" cy="8"/);
  assert.match(renderSiteHeader('/', '/schedule/'), /href="\/schedule" data-gear="4" aria-current="location">Racing/);
  assert.match(renderSiteHeader('/', '/2024/'), /data-gear="4" aria-current="location">Racing/);
  assert.match(renderSiteHeader('/', '/2024/'), /<circle data-gear="4" class="is-active"/);
});

test('hash-based home and merch views update the active dot and both menu labels', () => {
  const { header, gearLinks, dots, setHash } = setupHeaderScript(true, true);
  assert.equal(header.dataset.activeGear, '1');
  assert.equal(gearLinks[0].getAttribute('aria-current'), 'location');
  assert.equal(gearLinks[1].getAttribute('aria-current'), 'location');
  setHash('#merch');
  assert.equal(header.dataset.activeGear, '2');
  assert.equal(dots[1].classList.contains('is-active'), true);
  assert.equal(dots[0].classList.contains('is-active'), false);
  assert.equal(gearLinks[0].getAttribute('aria-current'), undefined);
  assert.equal(gearLinks[1].getAttribute('aria-current'), undefined);
  assert.equal(gearLinks[2].getAttribute('aria-current'), 'location');
  setHash('#crew');
  assert.equal(header.dataset.activeGear, '1');
  assert.equal(gearLinks[0].getAttribute('aria-current'), 'location');
});

test('legacy pages replace their route-specific navigation with the shared header', () => {
  const html = replaceLegacySiteHeader('<html><head></head><body><nav><a href="#crew">People</a></nav><main /></body></html>');
  assert.match(html, /aria-label="Primary"/);
  assert.match(html, /href="\/pitware\/" data-gear="5">Pitware/);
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
