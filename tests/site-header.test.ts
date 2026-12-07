import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { splitLegacySiteHtml } from '../src/lib/legacySiteHtml';

test('legacy pages replace exactly their old navigation and load the shared assets', () => {
  const html = readFileSync(new URL('../public/oio-site.html', import.meta.url), 'utf8');
  const [before, after] = splitLegacySiteHtml(html, '/');
  assert.match(before, /href="\/site-header\.css"/);
  assert.match(before, /src="\/site-header\.js"/);
  assert.doesNotMatch(before + after, /<nav>/);
  assert.match(after, /href="#crew">Meet the crew/);
  assert.match(after, /function showPage\(/);
});

test('legacy navigation replacement rejects missing or ambiguous markup', () => {
  assert.throws(() => splitLegacySiteHtml('<html></html>', '/'));
  assert.throws(() => splitLegacySiteHtml('<nav></nav><nav></nav>', '/'));
});
