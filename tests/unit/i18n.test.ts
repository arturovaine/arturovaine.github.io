import { describe, expect, it } from 'vitest';
import { fmt, loadData, localePath, pagePath } from '../../src/lib/i18n';
import translations from '../../public/data/translations.json';

function keys(o: unknown, prefix = ''): string[] {
  if (o === null || typeof o !== 'object' || Array.isArray(o)) return [prefix];
  return Object.entries(o as Record<string, unknown>).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k));
}

describe('i18n', () => {
  it('builds language paths', () => {
    expect(localePath('en', '/work.html')).toBe('/work.html');
    expect(localePath('pt', '/work.html')).toBe('/pt/work.html');
    expect(localePath('pt', '/')).toBe('/pt/');
    expect(pagePath('pt', 'privacy')).toBe('/pt/privacy.html');
  });

  it('formats placeholders', () => {
    expect(fmt('Go to video {n}', { n: 2 })).toBe('Go to video 2');
  });

  it('EN and PT translations have the same keys', () => {
    expect(keys(translations.pt).sort()).toEqual(keys(translations.en).sort());
  });

  it('loads per-language data with the same ids in both languages', () => {
    for (const name of ['projects', 'experience', 'awards', 'posts', 'artworks', 'volunteering']) {
      const ids = (l: 'en' | 'pt') => loadData<{ id: string }[]>(name, l).map((x) => x.id);
      expect(ids('pt')).toEqual(ids('en'));
    }
  });

  it('data files only use absolute asset paths (relative ones break under /pt/)', () => {
    const json = JSON.stringify(['projects', 'awards', 'posts', 'artworks', 'volunteering', 'experience', 'hero-cards', 'award-highlights', 'bootstrapping'].map((n) => loadData(n, 'en')));
    expect(json).not.toMatch(/"\.\/|"src\/|"public\//);
    expect(json).not.toContain('arturovaine.github.io/');
  });
});
