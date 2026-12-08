import { renderSiteHeader } from './siteNavigation';

export function replaceLegacySiteHeader(html: string, canonicalPath = '/'): string {
  const header = /<nav>[\s\S]*?<\/nav>/g;
  const matches = html.match(header);

  if (matches?.length !== 1) {
    throw new Error('Could not replace the legacy site navigation.');
  }

  if (!html.includes('</head>') || !canonicalPath.startsWith('/')) {
    throw new Error('Could not set the canonical URL for the legacy page.');
  }

  return html
    .replace('</head>', `<link rel="canonical" href="https://oioracing.com${canonicalPath}" /></head>`)
    .replace(header, renderSiteHeader('/', canonicalPath));
}
