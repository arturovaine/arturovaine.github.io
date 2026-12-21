// Builds the floating section menu and, where a page has two views, the tabs.
// Without JavaScript both views simply show one after the other.
(() => {
  const views = [...document.querySelectorAll('.rv-view')];
  const tabs = [...document.querySelectorAll('.rv-tabs [role="tab"]')];
  const list = document.querySelector('.rv-menu ul');
  const menu = document.querySelector('.rv-menu');
  const toggle = document.querySelector('.rv-toggle');
  let links = [];

  const activeRoot = () => views.find((v) => !v.hidden) || document.body;

  function openMenu(open) {
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  }

  function buildMenu() {
    links = [...activeRoot().querySelectorAll('[data-nav]')].map((target) => {
      const a = document.createElement('a');
      a.href = `#${target.id}`;
      a.textContent = target.dataset.nav;
      a.addEventListener('click', () => openMenu(false));
      return { a, target };
    });
    list.replaceChildren(...links.map(({ a, target }) => {
      const li = document.createElement('li');
      if ('part' in target.dataset) li.className = 'is-part';
      li.append(a);
      return li;
    }));
    markCurrent();
  }

  function markCurrent() {
    if (!links.length) return;
    const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    let current = links[0];
    for (const link of links) if (link.target.getBoundingClientRect().top <= 130) current = link;
    if (atEnd && window.scrollY > 0) current = links.at(-1);
    for (const { a } of links) {
      if (a === current.a) {
        a.setAttribute('aria-current', 'location');
        // Keep the current item visible when the menu itself scrolls.
        const over = a.offsetTop + a.offsetHeight - menu.clientHeight - menu.scrollTop;
        if (over > 0) menu.scrollTop += over + 12;
        else if (a.offsetTop < menu.scrollTop) menu.scrollTop = a.offsetTop - 40;
      }
      else a.removeAttribute('aria-current');
    }
  }

  function show(name, { remember = true } = {}) {
    for (const v of views) v.hidden = v.dataset.view !== name;
    for (const t of tabs) {
      const on = t.dataset.view === name;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    }
    // The market selector keeps the reader on the same kind of report.
    for (const l of document.querySelectorAll('a[data-keep-view]')) l.search = name === views[0].dataset.view ? '' : `?view=${name}`;
    if (remember) history.replaceState(null, '', `?view=${name}`);
    buildMenu();
  }

  function switchTo(name) {
    const bar = document.querySelector('.rv-tabs');
    const start = bar.parentElement.querySelector('.rv-start').getBoundingClientRect().top + window.scrollY;
    show(name);
    if (window.scrollY > start) window.scrollTo({ top: start, behavior: 'instant' });
  }

  function followHash() {
    const target = location.hash && document.getElementById(location.hash.slice(1));
    const view = target && target.closest('.rv-view');
    if (!view) return false;
    if (view.hidden) show(view.dataset.view, { remember: false });
    target.scrollIntoView({ behavior: 'instant' });
    return true;
  }

  if (views.length) {
    const asked = new URLSearchParams(location.search).get('view');
    show(views.some((v) => v.dataset.view === asked) ? asked : views[0].dataset.view, { remember: false });
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => switchTo(tab.dataset.view));
      tab.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        const next = tabs[(i + step + tabs.length) % tabs.length];
        switchTo(next.dataset.view);
        next.focus();
      });
    });
    for (const a of document.querySelectorAll('[data-open-view]')) {
      a.addEventListener('click', (e) => { e.preventDefault(); switchTo(a.dataset.openView); });
    }
    followHash();
    addEventListener('hashchange', followHash);
  } else {
    buildMenu();
  }

  toggle.addEventListener('click', () => openMenu(!menu.classList.contains('is-open')));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('is-open')) { openMenu(false); toggle.focus(); }
  });
  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target) && !toggle.contains(e.target)) openMenu(false);
  });
  addEventListener('scroll', markCurrent, { passive: true });
  addEventListener('resize', markCurrent);
})();
