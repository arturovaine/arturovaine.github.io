// Build-time search index: one entry per piece of content on the site, per language.
// Served as /search-index.json and /pt/search-index.json (src/pages/**/search-index.json.ts)
// and fetched by the hero search bar the first time it is used.
import { NAV, loadData, pagePath, useTranslations, type Lang, type PageKey } from './i18n';

export interface SearchEntry {
  /** Title shown in the result. */
  t: string;
  /** Section label (e.g. "Portfolio", "Awards"). */
  k: string;
  /** Short plain-text description shown under the title. */
  d: string;
  /** Tags, matched with a higher weight than the body text. */
  g: string[];
  /** Full plain text used for matching. */
  x: string;
  /** Destination URL, with a #anchor to the item when it has one. */
  u: string;
}

// Keys whose values are never useful to search (paths, layout, ids, flags).
const SKIP = new Set([
  'id', 'image', 'images', 'heroImage', 'url', 'href', 'logo', 'icon', 'video', 'src', 'poster',
  'width', 'height', 'color', 'logoBg', 'logoSize', 'branch', 'category', 'featured', 'statusKey',
  'modelViewer', 'documents', 'thumb', 'type',
]);

export function stripHtml(s: string): string {
  return s
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/** Every searchable string inside a value, HTML stripped. Skips paths, URLs and layout keys. */
export function textOf(value: unknown): string {
  const out: string[] = [];
  const walk = (v: unknown) => {
    if (typeof v === 'string') {
      if (/^(\/|https?:|mailto:|#)/.test(v)) return;
      out.push(stripHtml(v));
    } else if (Array.isArray(v)) {
      v.forEach(walk);
    } else if (v && typeof v === 'object') {
      for (const [k, x] of Object.entries(v)) if (!SKIP.has(k)) walk(x);
    }
  };
  walk(value);
  return out.filter(Boolean).join(' ');
}

function short(s: string, max = 150): string {
  const plain = stripHtml(s);
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(' ') > 80 ? cut.lastIndexOf(' ') : max).replace(/[\s,.;:]+$/, '') + '…';
}

function first(v: unknown): string {
  return Array.isArray(v) ? String(v[0] ?? '') : String(v ?? '');
}

type Item = { id: string; title: string; description?: string | string[]; tags?: string[]; [k: string]: unknown };

export function buildSearchIndex(lang: Lang): SearchEntry[] {
  const t = useTranslations(lang);
  const label = (page: Exclude<PageKey, 'home' | 'privacy'>) => t.nav[NAV.find((n) => n.key === page)!.label];
  const entries: SearchEntry[] = [];

  const add = (page: Exclude<PageKey, 'home' | 'privacy'>, item: Item, extra: Partial<SearchEntry> = {}) =>
    entries.push({
      t: stripHtml(item.title),
      k: label(page),
      d: short(first(item.description ?? item.subtitle ?? '')),
      g: item.tags ?? [],
      x: textOf(item),
      u: `${pagePath(lang, page)}#${item.id}`,
      ...extra,
    });

  // Pages themselves, so "awards" or "volunteering" lands on the page.
  const sections = t.sections as Record<string, { title?: string }>;
  for (const n of NAV) {
    const title = t.nav[n.label];
    const meta = (t.meta as Record<string, { description?: string }>)[n.key];
    entries.push({
      t: title,
      k: t.search.page,
      d: short(meta?.description ?? ''),
      g: [],
      x: [title, sections[n.key]?.title ?? '', meta?.description ?? ''].join(' '),
      u: pagePath(lang, n.key),
    });
  }

  for (const p of loadData<Item[]>('projects', lang)) add('work', p);

  for (const e of loadData<(Item & { period: string; location: string })[]>('experience', lang))
    add('experience', e, { d: `${e.period} · ${e.location}` });

  for (const a of loadData<(Item & { year: string })[]>('awards', lang)) add('awards', a, { d: `${a.year} · ${short(first(a.description))}` });

  const trinity = loadData<{ title: string; intro: string }>('aeronautical-trinity', lang);
  add('awards', { ...trinity, id: 'aeronautical-trinity', description: trinity.intro });

  for (const p of loadData<Item[]>('posts', lang)) add('posts', p);
  for (const v of loadData<Item[]>('volunteering', lang)) add('volunteering', v);

  const boot = loadData<{ projects: Item[] }>('bootstrapping', lang);
  for (const b of boot.projects) add('bootstrapping', b);

  for (const a of loadData<Item[]>('artworks', lang)) add('artworks', a);

  return entries;
}
