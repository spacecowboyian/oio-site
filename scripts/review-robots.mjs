import { writeFileSync } from 'node:fs';

if (['deploy-preview', 'branch-deploy'].includes(process.env.CONTEXT)) {
  writeFileSync('dist/robots.txt', 'User-agent: *\nDisallow: /\n');
  writeFileSync('dist/_headers', '/*\n  X-Robots-Tag: noindex, nofollow\n');
}
