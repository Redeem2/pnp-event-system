/* Accessibility and navigation polish for the operational UI. */
(function enhanceOperationalUi() {
  document.documentElement.classList.add('proposal-mission');
  document.body.classList.add('proposal-mission');

  const savedTheme = localStorage.getItem('pnp-event-theme') || 'dark';
  document.documentElement.dataset.theme = savedTheme;

  function syncThemeButton() {
    const button = document.querySelector('#themeToggle');
    if (!button) return;
    const light = document.documentElement.dataset.theme === 'light';
    const label = light ? 'Switch to dark mode' : 'Switch to light mode';
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
    button.innerHTML = `<i data-lucide="${light ? 'moon' : 'sun'}" aria-hidden="true"></i>`;
    if (window.lucide) window.lucide.createIcons();
  }

  function syncNavigationState() {
    const query = new URLSearchParams(location.search);
    const page = query.get('page') || 'dashboard';
    const mode = query.get('mode') || '';
    document.querySelectorAll('.sidebar [data-a], .sidebar a').forEach(control => {
      const action = control.dataset.a || '';
      const href = control.getAttribute('href') || '';
      const current = (page === 'dashboard' && action === 'home') ||
        (page === 'tables' && action === 'tables') ||
        (href.includes('judge-pov') && mode === 'judge-pov');
      if (current) control.setAttribute('aria-current', 'page');
      else control.removeAttribute('aria-current');
    });
  }

  function labelIconOnlyControls() {
    document.querySelectorAll('button').forEach(button => {
      const label = button.textContent.trim();
      if (!label || button.getAttribute('aria-label')) return;
      if (label === '×') button.setAttribute('aria-label', 'Remove item');
      if (label === '↑') button.setAttribute('aria-label', 'Move item up');
      if (label === '↓') button.setAttribute('aria-label', 'Move item down');
    });
    syncNavigationState();
  }

  labelIconOnlyControls();
  syncThemeButton();
  document.addEventListener('click', event => {
    if (!event.target.closest('#themeToggle')) return;
    const light = document.documentElement.dataset.theme === 'light';
    const next = light ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('pnp-event-theme', next);
    syncThemeButton();
  });
  new MutationObserver(labelIconOnlyControls).observe(document.body, { childList: true, subtree: true });
})();
