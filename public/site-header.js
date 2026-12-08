const header = document.querySelector('.site-header');
const toggle = header?.querySelector('.site-header__toggle');
const menu = header?.querySelector('.site-header__links');
const mobileViewport = window.matchMedia('(max-width: 800px)');

if (header && toggle && menu) {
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
