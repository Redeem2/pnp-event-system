/* Accessibility and navigation polish for the operational UI. */
(function enhanceOperationalUi() {
  if (new URLSearchParams(location.search).get('proposal') === 'mission') {
    document.documentElement.classList.add('proposal-mission');
    document.body.classList.add('proposal-mission');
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
  new MutationObserver(labelIconOnlyControls).observe(document.body, { childList: true, subtree: true });
})();
