import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const script = fileURLToPath(new URL('../scripts/review-robots.mjs', import.meta.url));
const productionRobots = readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8');

test('production robots advertises the configured canonical sitemap', () => {
  const config = readFileSync(new URL('../astro.config.mjs', import.meta.url), 'utf8');
  assert.match(config, /site:\s*['"]https:\/\/oioracing\.com['"]/);
  assert.match(productionRobots, /Sitemap: https:\/\/oioracing\.com\/sitemap-index\.xml/);
  assert.match(productionRobots, /Allow: \//);
  assert.doesNotMatch(productionRobots, /Disallow:/);
});

test('the normal build applies the context-specific rules after Astro builds', () => {
  const { scripts } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.match(scripts.build, /astro build && node scripts\/review-robots\.mjs/);
});

for (const context of ['production', '', 'deploy-preview', 'branch-deploy']) {
  test(`indexing rules for ${context || 'a normal local build'}`, () => {
    const dir = mkdtempSync(join(tmpdir(), 'oio-robots-'));
    try {
      mkdirSync(join(dir, 'dist'));
      execFileSync(process.execPath, [script], { cwd: dir, env: { ...process.env, CONTEXT: context } });
      if (context === 'deploy-preview' || context === 'branch-deploy') {
        assert.equal(readFileSync(join(dir, 'dist/robots.txt'), 'utf8'), 'User-agent: *\nDisallow: /\n');
        assert.equal(readFileSync(join(dir, 'dist/_headers'), 'utf8'), '/*\n  X-Robots-Tag: noindex, nofollow\n');
      } else {
        assert.equal(existsSync(join(dir, 'dist/robots.txt')), false);
        assert.equal(existsSync(join(dir, 'dist/_headers')), false);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}
