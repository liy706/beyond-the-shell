(() => {
  'use strict';

  const storageKey = 'beyond-the-shell-theme';
  const root = document.documentElement;
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  let savedTheme = null;

  try {
    const value = window.localStorage.getItem(storageKey);
    if (value === 'dark' || value === 'light') savedTheme = value;
  } catch {
  }

  const systemChoice = () => systemTheme.matches ? 'dark' : 'light';
  let currentTheme = savedTheme ?? systemChoice();
  root.dataset.theme = currentTheme;

  const icons = {
    dark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.4 15.5A8.9 8.9 0 0 1 8.5 3.6 8.9 8.9 0 1 0 20.4 15.5Z"/></svg>',
    light: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2m0 15v2M2.5 12h2m15 0h2M5.3 5.3l1.4 1.4m10.6 10.6 1.4 1.4m0-13.4-1.4 1.4M6.7 17.3l-1.4 1.4"/></svg>',
  };

  let toggle = null;

  function updateToggle() {
    if (!toggle) return;
    const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
    toggle.setAttribute('aria-label', `Switch to ${nextTheme} mode`);
    toggle.title = toggle.getAttribute('aria-label');
    toggle.querySelector('.theme-toggle-label').textContent = nextTheme === 'dark' ? 'Dark' : 'Light';
    toggle.querySelector('.theme-toggle-icon').innerHTML = icons[nextTheme];
    toggle.hidden = false;
  }

  function applyTheme(theme) {
    currentTheme = theme;
    root.dataset.theme = theme;
    updateToggle();
  }

  systemTheme.addEventListener('change', () => {
    if (!savedTheme) applyTheme(systemChoice());
  });

  function connectToggle() {
    toggle = document.getElementById('theme-toggle');
    if (!toggle) return;
    updateToggle();
    toggle.addEventListener('click', () => {
      savedTheme = currentTheme === 'dark' ? 'light' : 'dark';
      applyTheme(savedTheme);

      try {
        window.localStorage.setItem(storageKey, savedTheme);
      } catch {
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', connectToggle, {once:true});
  } else {
    connectToggle();
  }
})();
