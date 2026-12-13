import { describe, expect, it } from 'vitest';
import { highlight, normalize, search, singular, tokens } from '../../src/scripts/siteSearch';
import { buildSearchIndex, stripHtml, textOf } from '../../src/lib/searchIndex';
import { LANGS } from '../../src/lib/i18n';

const entry = (t: string, x = '', g: string[] = []) => ({ t, k: 'K', d: '', g, x, u: `/#${t}` });

describe('site search ranking', () => {
  it('normalizes case and accents', () => {
    expect(normalize('Prêmios Ação')).toBe('premios acao');
    expect(tokens('  Node.js  RAG ')).toEqual(['node.js', 'rag']);
  });

  it('reduces plurals to a stem that matches both forms', () => {
    expect(singular('awards')).toBe('award');
    expect(singular('automacoes')).toBe('automac');
    expect(singular('process')).toBe('process');
    expect(singular('data')).toBe('data');
    expect(singular('node.js')).toBe('node.js');
  });

  it('matches word starts only, and every token must match', () => {
    const idx = [entry('Storage service'), entry('RAG agent'), entry('Other', 'uses rag pipelines')];
    expect(search(idx, 'rag').map((e) => e.t)).toEqual(['RAG agent', 'Other']);
    expect(search(idx, 'rag agent').map((e) => e.t)).toEqual(['RAG agent']);
    expect(search(idx, '')).toEqual([]);
  });

  it('ranks title over tags over body', () => {
    const idx = [entry('A', 'python'), entry('B', '', ['Python']), entry('Python tools')];
    expect(search(idx, 'python').map((e) => e.t)).toEqual(['Python tools', 'B', 'A']);
  });

  it('highlights matches accent-insensitively', () => {
    expect(highlight('Prêmios', ['premio'])).toEqual([{ text: 'Prêmio', hit: true }, { text: 's', hit: false }]);
  });
});

describe('search index', () => {
  it('strips HTML and skips paths', () => {
    expect(stripHtml("a <mark class='x'>b</mark> &amp; c")).toBe('a b & c');
    expect(textOf({ title: 'T', image: '/x.webp', url: 'https://x', tags: ['A'] })).toBe('T A');
  });

  it.each(LANGS)('covers every section with unique, anchored URLs (%s)', (lang) => {
    const idx = buildSearchIndex(lang);
    const urls = idx.map((e) => e.u);
    expect(new Set(urls).size).toBe(urls.length);
    for (const page of ['work', 'experience', 'awards', 'posts', 'volunteering', 'bootstrapping', 'artworks'])
      expect(urls.some((u) => u.includes(`${page}.html#`))).toBe(true);
    expect(idx.every((e) => e.t && !/<[a-z]/i.test(e.t + e.d + e.x))).toBe(true);
    if (lang === 'pt') expect(urls.every((u) => u.startsWith('/pt/'))).toBe(true);
  });
});
