(() => {
  'use strict';
  const root = document.documentElement;
  const menu = document.querySelector('.menu-switch');
  const nav = document.getElementById('navigation');
  const header = document.querySelector('.site-head');
  const year = document.getElementById('year');
  const mobile = matchMedia('(max-width: 880px)');
  const switcher = document.querySelector('.theme-switch');
  function applyTheme(name) {
    root.dataset.theme = name;
    document.querySelector('meta[name=theme-color]').content = name === 'dark' ? '#060b17' : '#ffffff';
    switcher.title = name === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    switcher.setAttribute('aria-label', switcher.title);
  }
  applyTheme(root.dataset.theme);
  switcher.hidden = false;
  switcher.addEventListener('click', () => {
    applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
    try { localStorage.setItem('gts-appearance', root.dataset.theme) } catch {}
  });
  window.addEventListener('pageshow', () => {
    try { applyTheme(localStorage.getItem('gts-appearance') === 'light' ? 'light' : 'dark') } catch {}
  });

  function setMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    header.classList.toggle('expanded', open);
  }

  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    setMenu(open);
    if (open) nav.querySelector('a').focus({preventScroll: true});
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('expanded')) {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!header.contains(event.target) || nav.contains(event.target)) setMenu(false);
  });
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
  });
  mobile.addEventListener('change', () => setMenu(false));
  window.addEventListener('pageshow', () => setMenu(false));
  year.textContent = String(new Date().getFullYear());
  root.classList.add('js');

  if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
    for (const card of document.querySelectorAll('.service-card')) {
      card.addEventListener('pointermove', e => {
        const box = card.getBoundingClientRect();
        card.style.setProperty('--x', (e.clientX - box.left) + 'px');
        card.style.setProperty('--y', (e.clientY - box.top) + 'px');
      });
    }
  }

  const filters = document.querySelector('.filters');
  if (filters) {
    const projects = [...document.querySelectorAll('[data-category]')];
    const buttons = [...filters.querySelectorAll('button')];
    const matches = document.getElementById('matches');
    filters.hidden = false;
    function select(button) {
      const filter = button.dataset.filter;
      let count = 0;
      for (const project of projects) {
        project.hidden = filter !== 'all' && !project.dataset.category.split(' ').includes(filter);
        if (!project.hidden) count++;
      }
      for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
      matches.textContent = count + (count === 1 ? ' project' : ' projects') + ' shown';
    }
    function restoreFilter() {
      const hash = location.hash.slice(1);
      const key = ['case-swing','case-brick','case-arrow','case-reef','case-sort','case-drift','case-relay'].includes(hash) ? 'games' : hash;
      const match = buttons.find(item => item.dataset.filter === key);
      select(match || buttons[0]);
      if (match) filters.scrollIntoView({block:'start',behavior:'instant'});
    }
    for (const button of buttons) button.addEventListener('click', () => {
      select(button);
      if (location.protocol !== 'file:') {
        const key = button.dataset.filter;
        history.replaceState(null,'',location.pathname + location.search + (key === 'all' ? '' : '#' + key));
      }
    });
    restoreFilter();
    window.addEventListener('hashchange',restoreFilter);
  }

  const brief = document.getElementById('brief');
  if (brief) {
    const name = document.getElementById('client');
    const service = document.getElementById('service');
    const details = document.getElementById('details');
    const message = document.getElementById('wa-text');
    const status = brief.querySelector('.form-status');
    const initial = new URLSearchParams(location.search).get('service');
    if (initial && Array.from(service.options).some(o => o.value === initial)) service.value = initial;
    brief.hidden = false;
    brief.addEventListener('input', event => {
      event.target.setCustomValidity('');
      status.textContent = '';
    });
    brief.addEventListener('submit', event => {
      for (const field of [name, details]) {
        if (!field.value.trim()) {
          event.preventDefault();
          field.setCustomValidity(field === name ? 'Please enter your name.' : 'Please describe your project.');
          field.reportValidity();
          return;
        }
      }
      const interest = service.options[service.selectedIndex].text;
      message.value = [
        'Hello Gillani Technologies Solution!',
        'My name is ' + name.value.trim() + '.',
        'Service requested: ' + interest,
        '',
        details.value.trim()
      ].join('\n');
      status.textContent = 'If WhatsApp didn’t open, call us on 0325 8251918.';
    });
  }
})();
