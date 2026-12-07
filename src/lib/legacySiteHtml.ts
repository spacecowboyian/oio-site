import { renderSiteNavigation } from './siteNavigation';

export function withSiteNavigation(html: string, homepage = false): string {
  const navPattern = /<nav>[\s\S]*?<\/nav>/g;
  const matches = html.match(navPattern);

  if (!matches || matches.length !== 1) {
    throw new Error('Could not replace the legacy site navigation.');
  }

  return html.replace(navPattern, renderSiteNavigation('/', homepage));
}
