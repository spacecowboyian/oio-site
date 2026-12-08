const header = document.querySelector('.site-header');
const toggle = header?.querySelector('.site-header__toggle');
const menu = header?.querySelector('.site-header__links');
const mobileViewport = window.matchMedia('(max-width: 800px)');

if (header && toggle && menu) {
  const hasLegacyPages = Boolean(document.getElementById('home-page') && document.getElementById('merch-page'));
  const syncActiveGear = () => {
    const gear = hasLegacyPages
      ? (window.location.hash === '#merch' ? 2 : 1)
      : Number(header.dataset.activeGear);
    header.dataset.activeGear = String(gear);
    header.querySelectorAll('.site-header__shift-pattern circle[data-gear]').forEach((dot) => {
      dot.classList.toggle('is-active', Number(dot.dataset.gear) === gear);
    });
    header.querySelectorAll('.site-header__home[data-gear], .site-header__links a[data-gear]').forEach((link) => {
      if (Number(link.dataset.gear) === gear) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };

  syncActiveGear();
  if (hasLegacyPages) window.addEventListener('hashchange', syncActiveGear);

  const setOpen = (open) => {
    header.dataset.open = String(open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };

  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  header.addEventListener('focusout', (event) => {
    if (mobileViewport.matches && !header.contains(event.relatedTarget)) setOpen(false);
  });
  menu.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });
  mobileViewport.addEventListener('change', (event) => {
    if (!event.matches) setOpen(false);
  });
}
