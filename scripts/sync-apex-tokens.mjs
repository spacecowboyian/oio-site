#!/usr/bin/env node
// Refreshes the vendored Apex token file from spacecowboyian/oio-apex.
//
// tokens.json is the authority for every brand value on this site. It is
// vendored verbatim (never edited here) so the Pages build does not depend on
// reaching another repo; SOURCE.json records the exact commit it came from.
//
//   pnpm sync:apex            # oio-apex main
//   pnpm sync:apex <ref>      # a branch, tag or SHA
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = 'spacecowboyian/oio-apex';
const PATH = 'packages/tokens/tokens.json';
const ref = process.argv[2] || 'main';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(root, 'src/styles/apex');

const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });

const commit = gh('api', `repos/${REPO}/commits/${encodeURIComponent(ref)}`, '--jq', '.sha').trim();
const body = gh('api', `repos/${REPO}/contents/${PATH}?ref=${commit}`, '-H', 'Accept: application/vnd.github.raw');
JSON.parse(body);

mkdirSync(outDir, { recursive: true });
writeFileSync(resolve(outDir, 'tokens.json'), body);
writeFileSync(resolve(outDir, 'SOURCE.json'), JSON.stringify({ repo: REPO, path: PATH, ref, commit }, null, 2) + '\n');
console.log(`apex tokens synced from ${REPO}@${commit.slice(0, 7)}`);
execFileSync(process.execPath, [resolve(root, 'scripts/build-apex-css.mjs')], { stdio: 'inherit' });
