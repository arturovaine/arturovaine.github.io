// Accessibility menu: the markup is rendered by AccessibilityMenu.astro; this wires it.
// State is persisted in localStorage and applied as a11y-* classes on <html>.
const STORAGE_KEY = 'portfolio-a11y';

type State = Record<string, boolean>;

export function load(storage: Storage = localStorage): State {
  try {
    return JSON.parse(storage.getItem(STORAGE_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

/**
 * A11Y-01: hide the panel after its closing transition — or right away when there
 * is no transition (prefers-reduced-motion sets `transition: none`, and then
 * `transitionend` never fires, leaving an invisible panel that swallows clicks).
 */
export function hideAfterTransition(panel: HTMLElement, isOpen: () => boolean): () => void {
  const hide = () => {
    if (!isOpen()) panel.hidden = true;
  };
  const seconds = parseFloat(getComputedStyle(panel).transitionDuration) || 0;
  if (seconds === 0) {
    hide();
    return () => {};
  }
  panel.addEventListener('transitionend', hide, { once: true });
  const timer = window.setTimeout(hide, seconds * 1000 + 50); // safety net
  return () => {
    window.clearTimeout(timer);
    panel.removeEventListener('transitionend', hide);
  };
}

export function initAccessibilityMenu(): void {
  const toggleBtn = document.getElementById('a11y-toggle');
  const panel = document.getElementById('a11y-panel');
  const closeBtn = document.getElementById('a11y-close');
  if (!toggleBtn || !panel) return;

  const switches = [...panel.querySelectorAll<HTMLButtonElement>('.a11y-switch')];
  const state = load();
  let isOpen = false;
  let cancelHide: () => void = () => {};
  let guide: HTMLDivElement | null = null;

  const onMove = (e: MouseEvent | TouchEvent) => {
    if (!guide) return;
    const y = 'touches' in e ? e.touches[0].clientY : e.clientY;
    guide.style.top = `${y}px`;
  };

  const toggleReadingGuide = (on: boolean) => {
    if (on) {
      if (!guide) {
        guide = document.createElement('div');
        guide.id = 'a11y-reading-guide';
        guide.setAttribute('aria-hidden', 'true');
        document.body.appendChild(guide);
      }
      guide.style.display = 'block';
      window.addEventListener('mousemove', onMove, { passive: true });
      window.addEventListener('touchmove', onMove, { passive: true });
    } else if (guide) {
      guide.style.display = 'none';
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('touchmove', onMove);
    }
  };

  const toggleImageDescriptions = (on: boolean) => {
    if (on) {
      document.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
        if (img.dataset.a11yDesc) return;
        const text = img.getAttribute('alt') || img.getAttribute('aria-label') || img.getAttribute('title');
        if (!text || !text.trim()) return;
        const cap = document.createElement('span');
        cap.className = 'a11y-img-desc';
        cap.setAttribute('data-a11y-generated', '');
        cap.textContent = text.trim();
        img.insertAdjacentElement('afterend', cap);
        img.dataset.a11yDesc = '1';
      });
    } else {
      document.querySelectorAll('[data-a11y-generated]').forEach((el) => el.remove());
      document.querySelectorAll<HTMLImageElement>('img[data-a11y-desc]').forEach((img) => delete img.dataset.a11yDesc);
    }
  };

  const apply = (key: string, on: boolean) => {
    document.documentElement.classList.toggle(`a11y-${key}`, on);
    if (key === 'reading-guide') toggleReadingGuide(on);
    if (key === 'image-desc') toggleImageDescriptions(on);
  };

  const openPanel = () => {
    cancelHide();
    panel.hidden = false;
    requestAnimationFrame(() => panel.classList.add('open'));
    toggleBtn.setAttribute('aria-expanded', 'true');
    isOpen = true;
    switches[0]?.focus();
  };

  const closePanel = () => {
    panel.classList.remove('open');
    toggleBtn.setAttribute('aria-expanded', 'false');
    isOpen = false;
    cancelHide();
    cancelHide = hideAfterTransition(panel, () => isOpen);
  };

  toggleBtn.addEventListener('click', () => (isOpen ? closePanel() : openPanel()));
  closeBtn?.addEventListener('click', closePanel);

  switches.forEach((sw) => {
    sw.addEventListener('click', () => {
      const key = sw.dataset.key!;
      const on = !state[key];
      state[key] = on;
      apply(key, on);
      sw.setAttribute('aria-checked', String(on));
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        /* storage unavailable */
      }
    });
  });

  document.addEventListener('click', (e) => {
    if (!isOpen) return;
    const target = e.target as Node;
    if (panel.contains(target) || toggleBtn.contains(target)) return;
    closePanel();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) {
      closePanel();
      toggleBtn.focus();
    }
  });

  Object.entries(state).forEach(([key, on]) => on && apply(key, true));
  switches.forEach((sw) => sw.setAttribute('aria-checked', String(!!state[sw.dataset.key!])));
}
