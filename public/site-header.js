document.querySelectorAll('.site-nav').forEach((nav) => {
  const toggle = nav.querySelector('.site-nav__toggle');
  const menu = nav.querySelector('.site-nav__links');
  const label = toggle.querySelector('span');
  const mobile = window.matchMedia('(max-width: 760px)');

  function closeMenu(returnFocus = false) {
    toggle.setAttribute('aria-expanded', 'false');
    label.textContent = 'Menu';
    menu.hidden = mobile.matches;
    if (returnFocus) toggle.focus();
  }

  function syncViewport() {
    const focusInMenu = menu.contains(document.activeElement);
    const focusOnToggle = document.activeElement === toggle;
    toggle.hidden = !mobile.matches;
    closeMenu(mobile.matches && focusInMenu);
    if (!mobile.matches && focusOnToggle) menu.querySelector('a').focus();
  }

  toggle.addEventListener('click', () => {
    const opening = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(opening));
    label.textContent = opening ? 'Close menu' : 'Menu';
    menu.hidden = !opening;
  });
  nav.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      closeMenu(true);
    }
  });
  menu.addEventListener('click', (event) => {
    if (event.target.closest('a') && mobile.matches) closeMenu();
  });
  document.addEventListener('click', (event) => {
    if (!nav.contains(event.target) && toggle.getAttribute('aria-expanded') === 'true') closeMenu();
  });
  mobile.addEventListener('change', syncViewport);
  syncViewport();
});
