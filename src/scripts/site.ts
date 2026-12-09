// Code that runs on every page. Page-specific code lives in each component's <script>.
import { initAccessibilityMenu } from './accessibility';
import { Analytics, hasConsent } from './analytics';

const THEME_KEY = 'portfolio-theme';

function initTheme(): void {
  const btn = document.getElementById('themeToggle');
  if (!btn) return;
  const sync = () => {
    const light = document.body.classList.contains('light-theme');
    const label = light ? btn.dataset.labelDark : btn.dataset.labelLight;
    if (label) btn.setAttribute('aria-label', label);
  };
  sync();
  btn.addEventListener('click', () => {
    document.body.classList.add('preload');
    const light = document.body.classList.toggle('light-theme');
    const theme = light ? 'light' : 'dark';
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* ignore */
    }
    sync();
    Analytics.trackThemeChange(theme);
    window.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
    requestAnimationFrame(() => setTimeout(() => document.body.classList.remove('preload'), 100));
  });
}

function initLanguageLinks(): void {
  // The EN/PT toggles are plain links to the other language's URL; remember the choice.
  document.querySelectorAll<HTMLAnchorElement>('a.language-toggle[data-lang]').forEach((a) => {
    a.addEventListener('click', () => {
      const to = a.dataset.lang!;
      const from = document.documentElement.lang.startsWith('pt') ? 'pt' : 'en';
      try {
        localStorage.setItem('language', to);
      } catch {
        /* ignore */
      }
      if (to !== from) Analytics.trackLanguageChange(from, to);
    });
  });
}

function initMobileMenu(): void {
  const btn = document.getElementById('menuBtn');
  const nav = document.getElementById('mobileNav');
  if (!btn || !nav) return;
  const set = (open: boolean) => {
    nav.classList.toggle('hidden', !open);
    btn.setAttribute('aria-expanded', String(open));
    const label = open ? btn.dataset.labelClose : btn.dataset.labelOpen;
    if (label) btn.setAttribute('aria-label', label);
  };
  btn.addEventListener('click', () => set(nav.classList.contains('hidden')));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !nav.classList.contains('hidden')) {
      set(false);
      btn.focus();
    }
  });
}

function initScrollToTop(): void {
  const btn = document.getElementById('scrollToTop');
  if (!btn) return;
  let ticking = false;
  const update = () => {
    const show = window.scrollY > 400;
    btn.classList.toggle('opacity-0', !show);
    btn.classList.toggle('invisible', !show);
    btn.classList.toggle('translate-y-4', !show);
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  btn.addEventListener('click', () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    document.getElementById('main-content')?.focus({ preventScroll: true });
  });
}

function initCookieConsent(): void {
  const banner = document.getElementById('cookie-banner');
  if (!banner) return;
  let choice: string | null = null;
  try {
    choice = localStorage.getItem('cookieConsent');
  } catch {
    /* ignore */
  }
  // The banner is a full-width bottom bar: while it is open, lift the floating
  // buttons (accessibility, scroll-to-top) above it.
  const root = document.documentElement;
  const resize = new ResizeObserver(() => root.style.setProperty('--cookie-h', `${banner.offsetHeight}px`));
  const show = () => {
    banner.classList.remove('hidden');
    root.classList.add('cookie-open');
    resize.observe(banner);
  };
  const hide = () => {
    banner.classList.add('hidden');
    root.classList.remove('cookie-open');
    resize.disconnect();
  };
  if (!choice) show();

  const decide = (value: 'accepted' | 'rejected') => {
    try {
      localStorage.setItem('cookieConsent', value);
    } catch {
      /* ignore */
    }
    hide();
    if (value === 'accepted') {
      window.loadAnalytics?.(); // GA, Clarity and PostHog, now (PRIV-03)
      Analytics.init(); // scroll/section/click tracking on this visit too
      startWebVitals();
    }
  };
  document.getElementById('cookie-accept')?.addEventListener('click', () => decide('accepted'));
  document.getElementById('cookie-reject')?.addEventListener('click', () => decide('rejected'));

  // PRIV-05: let visitors review their choice (footer button).
  document.querySelectorAll('[data-cookie-settings]').forEach((el) =>
    el.addEventListener('click', () => {
      show();
      document.getElementById('cookie-accept')?.focus();
    }),
  );
}

let vitalsStarted = false;
// PERF-12: official metric definitions from the web-vitals library; sent only with consent.
function startWebVitals(): void {
  if (vitalsStarted || !hasConsent()) return;
  vitalsStarted = true;
  import('web-vitals').then(({ onLCP, onCLS, onINP }) => {
    const send = ({ name, value, id }: { name: string; value: number; id: string }) =>
      window.gtag?.('event', name, {
        event_category: 'Web Vitals',
        value: Math.round(name === 'CLS' ? value * 1000 : value),
        metric_id: id,
        non_interaction: true,
      });
    onLCP(send);
    onCLS(send);
    onINP(send);
  });
}

function whenIdle(fn: () => void): void {
  if ('requestIdleCallback' in window) window.requestIdleCallback(fn, { timeout: 3000 });
  else setTimeout(fn, 1);
}

initTheme();
initLanguageLinks();
initMobileMenu();
initScrollToTop();
initCookieConsent();
initAccessibilityMenu();
Analytics.init();
startWebVitals();
whenIdle(() => import('./webmcp').then((m) => m.initWebMCP()));

// Service worker (generated by src/pages/sw.js.ts). Skipped on localhost so local
// builds never serve stale assets.
const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
if ('serviceWorker' in navigator && import.meta.env.PROD && !isLocal) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
