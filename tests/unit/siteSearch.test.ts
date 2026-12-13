import { describe, expect, it } from 'vitest';
import { highlight, normalize, search, singular, tokens, typingStep, visibleExample, TYPING } from '../../src/scripts/siteSearch';
import { useTranslations } from '../../src/lib/i18n';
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

describe('typing placeholder', () => {
  const ex = ['Data', 'AI'];
  const run = (n: number) => {
    let s = { i: 0, len: 0, phase: 'type' as const } as Parameters<typeof typingStep>[0];
    const seen: string[] = [];
    for (let k = 0; k < n; k++) {
      s = typingStep(s, ex).next;
      seen.push(`${s.phase}:${ex[s.i].slice(0, s.len)}`);
    }
    return { s, seen };
  };

  it('types, holds, erases, then moves to the next example', () => {
    const { seen } = run(13);
    expect(seen).toEqual([
      'type:D', 'type:Da', 'type:Dat', 'type:Data', 'hold:Data', 'erase:Data',
      'erase:Dat', 'erase:Da', 'erase:D', 'erase:', 'type:', 'type:A', 'type:AI',
    ]);
    expect(typingStep({ i: 0, len: 4, phase: 'type' }, ex).delay).toBe(TYPING.hold);
  });

  it('completes only an example that is visible', () => {
    expect(visibleExample({ i: 1, len: 1, phase: 'type' }, ex)).toBe('AI');
    expect(visibleExample({ i: 1, len: 0, phase: 'type' }, ex)).toBeNull();
  });

  it.each(LANGS)('every example keyword finds content (%s)', (lang) => {
    const idx = buildSearchIndex(lang);
    for (const q of useTranslations(lang).search.examples)
      expect(search(idx, q).filter((e) => !e.u.endsWith('.html')).length, q).toBeGreaterThan(0);
  });
});
