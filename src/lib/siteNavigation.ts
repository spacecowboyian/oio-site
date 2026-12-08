export const siteNavigation = [
  { label: 'Merch', path: 'merch/' },
  { label: 'Videos', path: 'videos' },
  { label: 'Schedule', path: 'schedule' },
  { label: 'Pitware', path: 'pitware/' },
  { label: 'Sponsors', path: 'sponsors' },
  { label: 'Contact', path: 'contact' },
] as const;

const escapeAttribute = (value: string) =>
  value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

export function renderSiteHeader(baseUrl = '/'): string {
  const links = siteNavigation
    .map(({ label, path }) => `<a href="${escapeAttribute(`${baseUrl}${path}`)}">${label}</a>`)
    .join('');

  return `<nav class="site-header" aria-label="Primary">
  <div class="site-header__inner">
    <a class="site-header__home" href="${escapeAttribute(baseUrl)}" aria-label="OIO Racing home">OIO</a>
    <button class="site-header__toggle" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="primary-menu">
      <span class="site-header__mark" aria-hidden="true">OIO</span>
      <span class="site-header__menu-icon" aria-hidden="true">
        <svg class="site-header__chevron" viewBox="0 0 16 16"><path d="m4 6 4 4 4-4" /></svg>
        <svg class="site-header__shift-pattern" viewBox="0 0 72 56">
          <path d="M22 8v40m28-40v40M22 28h28" />
          <circle cx="22" cy="8" r="3" /><circle cx="50" cy="8" r="3" />
          <circle cx="22" cy="28" r="3" /><circle cx="50" cy="28" r="3" />
          <circle cx="22" cy="48" r="3" /><circle cx="50" cy="48" r="3" />
        </svg>
      </span>
    </button>
    <div class="site-header__links" id="primary-menu">
      <a class="site-header__mobile-home" href="${escapeAttribute(baseUrl)}">Home</a>
      ${links}
    </div>
  </div>
</nav>
<script type="module" src="${escapeAttribute(`${baseUrl}site-header.js`)}"></script>`;
}
