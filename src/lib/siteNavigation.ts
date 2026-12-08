export const siteNavigation = [
  { label: 'Merch', path: 'merch/', gear: 2 },
  { label: 'Videos', path: 'videos', gear: 3 },
  { label: 'Schedule', path: 'schedule', gear: 4 },
  { label: 'Pitware', path: 'pitware/', gear: 5 },
  { label: 'Contact', path: 'contact', gear: 6 },
] as const;

const escapeAttribute = (value: string) =>
  value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

export function renderSiteHeader(baseUrl = '/', activePath = '/'): string {
  const route = baseUrl !== '/' && activePath.startsWith(baseUrl) ? activePath.slice(baseUrl.length) : activePath;
  const section = route.split('/').filter(Boolean)[0] ?? '';
  const activeGear = /^\d{4}$/.test(section)
    ? 4
    : siteNavigation.find(({ path }) => path.split('/')[0] === section)?.gear ?? 1;
  const links = siteNavigation
    .map(({ label, path, gear }) => `<a href="${escapeAttribute(`${baseUrl}${path}`)}" data-gear="${gear}"${activeGear === gear ? ' aria-current="location"' : ''}>${label}</a>`)
    .join('');

  return `<nav class="site-header" aria-label="Primary" data-active-gear="${activeGear}">
  <div class="site-header__inner">
    <a class="site-header__home" href="${escapeAttribute(baseUrl)}" aria-label="OIO Racing home" data-gear="1"${activeGear === 1 ? ' aria-current="location"' : ''}>OIO</a>
    <button class="site-header__toggle" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="primary-menu">
      <span class="site-header__mark" aria-hidden="true">OIO</span>
      <span class="site-header__menu-icon" aria-hidden="true">
        <svg class="site-header__chevron" viewBox="0 0 16 16"><path d="m4 6 4 4 4-4" /></svg>
        <svg class="site-header__shift-pattern" viewBox="0 0 72 56">
          <path d="M22 8v40M36 8v40M50 8v40M22 28h28" />
          <circle data-gear="1" class="${activeGear === 1 ? 'is-active' : ''}" cx="22" cy="8" r="3" /><circle data-gear="3" class="${activeGear === 3 ? 'is-active' : ''}" cx="36" cy="8" r="3" /><circle data-gear="5" class="${activeGear === 5 ? 'is-active' : ''}" cx="50" cy="8" r="3" />
          <circle data-gear="2" class="${activeGear === 2 ? 'is-active' : ''}" cx="22" cy="48" r="3" /><circle data-gear="4" class="${activeGear === 4 ? 'is-active' : ''}" cx="36" cy="48" r="3" /><circle data-gear="6" class="${activeGear === 6 ? 'is-active' : ''}" cx="50" cy="48" r="3" />
        </svg>
      </span>
    </button>
    <div class="site-header__links" id="primary-menu">
      <a class="site-header__mobile-home" href="${escapeAttribute(baseUrl)}" data-gear="1"${activeGear === 1 ? ' aria-current="location"' : ''}>Home</a>
      ${links}
    </div>
  </div>
</nav>
<script type="module" src="${escapeAttribute(`${baseUrl}site-header.js`)}"></script>`;
}
