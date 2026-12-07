export function splitLegacySiteHtml(html: string, base: string): [string, string] {
  const start = html.indexOf('<nav>');
  const end = html.indexOf('</nav>', start);
  if (start === -1 || end === -1 || html.indexOf('<nav>', start + 1) !== -1) {
    throw new Error('Could not locate the legacy site navigation.');
  }
  const before = html.slice(0, start).replace(
    '</head>',
    `<link rel="stylesheet" href="${base}site-header.css"><script defer src="${base}site-header.js"></script></head>`,
  );
  return [before, html.slice(end + '</nav>'.length)];
}
