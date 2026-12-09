// Single source for language, translations and per-language data files.
// The JSON lives in public/data/ because it is also served publicly (WebMCP tools,
// /.well-known/api-catalog, llms.txt). Here it is imported at build time only.
import translations from '../../public/data/translations.json';

export type Lang = 'en' | 'pt';
export const LANGS: Lang[] = ['en', 'pt'];
export const HTML_LANG: Record<Lang, string> = { en: 'en', pt: 'pt-BR' };
export const OG_LOCALE: Record<Lang, string> = { en: 'en_US', pt: 'pt_BR' };

export type Dict = (typeof translations)['en'];

export function useTranslations(lang: Lang): Dict {
  return translations[lang] as Dict;
}

/** Replaces {name} placeholders. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
}

/** Pages that exist in both languages, keyed by their English path. */
export const PAGES = {
  home: '/',
  work: '/work.html',
  experience: '/experience.html',
  awards: '/awards.html',
  posts: '/posts.html',
  volunteering: '/volunteering.html',
  bootstrapping: '/bootstrapping.html',
  artworks: '/artworks.html',
  privacy: '/privacy.html',
} as const;
export type PageKey = keyof typeof PAGES;

/** '/work.html' -> '/pt/work.html'; '/' -> '/pt/'. */
export function localePath(lang: Lang, enPath: string): string {
  if (lang === 'en') return enPath;
  return enPath === '/' ? '/pt/' : `/pt${enPath}`;
}

export function pagePath(lang: Lang, page: PageKey): string {
  return localePath(lang, PAGES[page]);
}

/** Nav order used by header, mobile menu and footer. */
export const NAV: { key: Exclude<PageKey, 'home' | 'privacy'>; label: keyof Dict['nav'] }[] = [
  { key: 'work', label: 'portfolio' },
  { key: 'experience', label: 'experience' },
  { key: 'awards', label: 'awards' },
  { key: 'posts', label: 'posts' },
  { key: 'volunteering', label: 'volunteering' },
  { key: 'bootstrapping', label: 'bootstrapping' },
  { key: 'artworks', label: 'artworks' },
];

const dataFiles = import.meta.glob('../../public/data/*.json', { eager: true, import: 'default' });

/** Loads public/data/<name>.json (en) or <name>-pt.json (pt), falling back to English. */
export function loadData<T = unknown>(name: string, lang: Lang): T {
  const en = dataFiles[`../../public/data/${name}.json`];
  const pt = dataFiles[`../../public/data/${name}-pt.json`];
  const value = lang === 'pt' && pt !== undefined ? pt : en;
  if (value === undefined) throw new Error(`Missing data file: ${name}.json`);
  return value as T;
}
