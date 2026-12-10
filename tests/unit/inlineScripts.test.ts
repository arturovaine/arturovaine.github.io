// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { inline, inlineHashes } from '../../src/inline/index.mjs';

const run = (src: string) => new Function(src)();
// Runs a script with `location.hostname` set to the given host (jsdom itself sits on localhost).
const runAt = (host: string, src: string) => new Function('location', src)({ hostname: host });

describe('theme script — BUG-02 / A11Y-10', () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.className = 'brutalist light-theme';
  });
  // jsdom has no matchMedia: stub the system preference.
  const media = (dark: boolean) => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: dark }) as unknown as typeof window.matchMedia;
  };

  it('applies a saved dark theme before paint', () => {
    media(false);
    localStorage.setItem('portfolio-theme', 'dark');
    run(inline.theme);
    expect(document.body.classList.contains('light-theme')).toBe(false);
  });

  it('follows the system preference on a first visit', () => {
    media(true);
    run(inline.theme);
    expect(document.body.classList.contains('light-theme')).toBe(false);
  });

  it('keeps light when saved, even on a dark system', () => {
    media(true);
    localStorage.setItem('portfolio-theme', 'light');
    run(inline.theme);
    expect(document.body.classList.contains('light-theme')).toBe(true);
  });
});

describe('consent gate — PRIV-01..04', () => {
  beforeEach(() => {
    localStorage.clear();
    document.head.innerHTML = '<script></script>';
    delete (window as any).__analyticsLoaded;
    delete (window as any).posthog;
  });
  const thirdParty = () => [...document.querySelectorAll('script[src]')].map((s) => s.getAttribute('src'));

  it('loads nothing without consent', () => {
    run(inline.consent);
    expect(thirdParty()).toEqual([]);
  });

  it('loads nothing off the production domain, even with consent', () => {
    localStorage.setItem('cookieConsent', 'accepted');
    runAt('127.0.0.1', inline.consent);
    (window as any).loadAnalytics();
    expect(thirdParty()).toEqual([]);
  });

  it('loads GA, Clarity and PostHog once consent exists, and only once', () => {
    localStorage.setItem('cookieConsent', 'accepted');
    runAt('www.arturovaine.com', inline.consent);
    (window as any).loadAnalytics();
    const srcs = thirdParty().join(' ');
    expect(srcs).toContain('googletagmanager.com');
    expect(srcs).toContain('clarity.ms');
    expect(srcs).toContain('posthog.com');
    expect(thirdParty()).toHaveLength(3);
    expect(typeof (window as any).posthog.capture).toBe('function');
  });
});

describe('CSP hashes', () => {
  it('has one sha256 per inline script', () => {
    expect(inlineHashes).toHaveLength(Object.keys(inline).length);
    for (const h of inlineHashes) expect(h).toMatch(/^sha256-[A-Za-z0-9+/]+=*$/);
  });
});
