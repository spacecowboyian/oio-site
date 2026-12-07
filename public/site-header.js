const navigation = document.querySelector('[data-site-navigation]');

if (navigation) {
  const toggle = navigation.querySelector('[data-site-menu-toggle]');
  const menu = navigation.querySelector('[data-site-menu]');
  const mobileViewport = window.matchMedia('(max-width: 700px)');

  if (toggle && menu) {
    const setExpanded = (expanded) => {
      navigation.dataset.open = String(expanded);
      toggle.setAttribute('aria-expanded', String(expanded));
      toggle.setAttribute('aria-label', expanded ? 'Close navigation menu' : 'Open navigation menu');
      menu.hidden = mobileViewport.matches && !expanded;
    };

    setExpanded(false);
    mobileViewport.addEventListener('change', () => setExpanded(false));

    toggle.addEventListener('click', () => {
      setExpanded(toggle.getAttribute('aria-expanded') !== 'true');
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setExpanded(false);
        toggle.focus();
      }
    });

    document.addEventListener('click', (event) => {
      if (toggle.getAttribute('aria-expanded') === 'true' && !navigation.contains(event.target)) {
        setExpanded(false);
      }
    });

    menu.addEventListener('click', (event) => {
      if (event.target.closest('a')) setExpanded(false);
    });
  }
}
