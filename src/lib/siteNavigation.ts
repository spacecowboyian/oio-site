export const primaryNavigation = [
  { label: 'Merch', path: 'merch/' },
  { label: 'Videos', path: 'videos/' },
  { label: 'Schedule', path: 'schedule/' },
  { label: 'Pitware', path: 'pitware/' },
  { label: 'Sponsors', path: 'sponsors/' },
  { label: 'Contact', path: 'contact/' },
] as const;

function siteHref(baseUrl: string, path: string): string {
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return path ? `${base}${path}` : base;
}

export function renderSiteNavigation(baseUrl: string, homepage = false): string {
  const links = [
    `<li class="site-header__home-link"><a href="${siteHref(baseUrl, '')}">Home</a></li>`,
    ...primaryNavigation.map(({ label, path }) => `<li><a href="${siteHref(baseUrl, path)}">${label}</a></li>`),
  ].join('');

  return `<nav class="site-header"${homepage ? ' data-homepage' : ''} data-site-navigation aria-label="Primary">
  <div class="site-header__inner">
    <a class="site-header__brand" href="${siteHref(baseUrl, '')}" aria-label="OIO Racing home"><span aria-hidden="true">OIO</span></a>
    <button class="site-header__toggle" type="button" aria-label="Open navigation menu" aria-expanded="false" aria-controls="site-primary-menu" data-site-menu-toggle>
      <span class="site-header__brand site-header__brand--mobile" aria-hidden="true">OIO</span>
      <span class="site-header__toggle-mark" aria-hidden="true">
        <svg class="site-header__chevron" viewBox="0 0 16 16" focusable="false"><path d="m3 6 5 5 5-5" /></svg>
        <svg class="site-header__shift-pattern" viewBox="0 0 40 44" focusable="false">
          <path d="M7 6v32M20 6v32M33 6v32M7 9h26M7 35h26" />
          <circle cx="7" cy="9" r="2.7" /><circle cx="20" cy="9" r="2.7" /><circle cx="33" cy="9" r="2.7" />
          <circle cx="7" cy="35" r="2.7" /><circle cx="20" cy="35" r="2.7" /><circle cx="33" cy="35" r="2.7" />
        </svg>
      </span>
    </button>
    <ul class="site-header__links" id="site-primary-menu" data-site-menu>${links}</ul>
  </div>
</nav>`;
}
