import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const root = new URL('../dist/', import.meta.url).pathname;

function htmlFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? htmlFiles(path) : entry.name.endsWith('.html') ? [path] : [];
  });
}

test('every public built page has one matching HTTPS canonical URL', () => {
  for (const file of htmlFiles(root)) {
    const route = relative(root, file);
    if (route.startsWith('preview/')) continue;
    const path = route === 'index.html' ? '/' : `/${route.replace(/index\.html$/, '')}`;
    const html = readFileSync(file, 'utf8');
    const links = [...html.matchAll(/<link\s+rel="canonical"\s+href="([^"]+)"\s*\/?>/g)];
    assert.deepEqual(links.map((link) => link[1]), [`https://oioracing.com${path}`], route);
  }
});

test('schedule preserves its current-year redirect and fallback link', () => {
  const html = readFileSync(join(root, 'schedule/index.html'), 'utf8');
  assert.match(html, new RegExp(`<a href="/${new Date().getFullYear()}/">Current year results</a>`));
  const script = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(match => match[1]).find(script => script.includes('window.location.replace'));
  assert.ok(script);
  let destination;
  runInNewContext(script, {
    Date: class extends Date { getFullYear() { return 2030; } },
    window: { location: { replace: url => { destination = url; } } },
  });
  assert.equal(destination, '/2030/');
});
