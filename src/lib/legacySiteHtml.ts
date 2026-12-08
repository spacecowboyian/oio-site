import { renderSiteHeader } from './siteNavigation';

export function replaceLegacySiteHeader(html: string): string {
  const header = /<nav>[\s\S]*?<\/nav>/g;
  const matches = html.match(header);

  if (matches?.length !== 1) {
    throw new Error('Could not replace the legacy site navigation.');
  }

  return html.replace(header, renderSiteHeader());
}
