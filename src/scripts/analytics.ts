// PostHog event helpers. Every call is a no-op without consent and a loaded PostHog.
declare global {
  interface Window {
    posthog?: { capture: (event: string, props?: Record<string, unknown>) => void };
    loadAnalytics?: () => void;
    gtag?: (...args: unknown[]) => void;
  }
}

export const hasConsent = (): boolean => {
  try {
    return localStorage.getItem('cookieConsent') === 'accepted';
  } catch {
    return false;
  }
};

export const Analytics = {
  initialized: false,

  isEnabled(): boolean {
    return typeof window.posthog !== 'undefined' && hasConsent();
  },

  capture(event: string, properties: Record<string, unknown> = {}): void {
    if (this.isEnabled()) window.posthog!.capture(event, properties);
  },

  trackLanguageChange: (from: string, to: string) => Analytics.capture('language_changed', { from, to }),
  trackThemeChange: (theme: string) => Analytics.capture('theme_changed', { theme }),
  trackProjectView: (id: string, title: string) => Analytics.capture('project_viewed', { project_id: id, project_title: title }),

  /**
   * Safe to call more than once: it waits for consent and only wires listeners once.
   * Called on load and again right after "Accept" (PRIV-03).
   */
  init(): void {
    if (this.initialized || !this.isEnabled()) return;
    this.initialized = true;

    const thresholds = [25, 50, 75, 100];
    const tracked = new Set<number>();
    window.addEventListener(
      'scroll',
      () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const scrolled = max > 0 ? (window.scrollY / max) * 100 : 100;
        thresholds.forEach((th) => {
          if (scrolled >= th && !tracked.has(th)) {
            tracked.add(th);
            this.capture('scroll_depth', { percentage: th });
          }
        });
      },
      { passive: true },
    );

    document.addEventListener('click', (e) => {
      const link = (e.target as Element).closest<HTMLAnchorElement>('a[href*="linkedin.com"], a[href*="github.com"]');
      if (link) this.capture('social_click', { platform: link.href.includes('linkedin') ? 'linkedin' : 'github' });
    });

    const seen = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          const id = (entry.target as HTMLElement).id;
          if (entry.isIntersecting && id && !seen.has(id)) {
            seen.add(id);
            this.capture('section_viewed', { section: id });
          }
        }),
      { threshold: 0.3 },
    );
    document.querySelectorAll('main section[id]').forEach((el) => observer.observe(el));
  },
};
