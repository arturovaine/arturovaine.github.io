// Hero search bar: fetches the language's search index on first use and ranks the
// entries in the browser. Pure ranking logic is exported for unit tests.
import type { SearchEntry } from '../lib/searchIndex';

export const MAX_RESULTS = 8;

/** Lowercase, accents removed ("Prêmios" -> "premios"). */
export function normalize(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function tokens(q: string): string[] {
  return normalize(q)
    .split(/[^a-z0-9+#.]+/)
    .filter(Boolean)
    .map(singular);
}

/** Plurals: matching is by word start, so a shorter stem finds both forms.
    "awards" -> "award"; PT "automações" -> "automac" (finds "automação" and "automações"). */
export function singular(t: string): string {
  if (!/^[a-z]+$/.test(t)) return t; // leave names like "node.js" or "c#" alone
  if (t.length > 5 && t.endsWith('oes')) return t.slice(0, -3);
  if (t.length > 4 && t.endsWith('s') && !t.endsWith('ss')) return t.slice(0, -1);
  return t;
}

/** Score of one entry for the query tokens; 0 when any token is missing. */
export function score(entry: SearchEntry, qTokens: string[]): number {
  if (!qTokens.length) return 0;
  const title = normalize(entry.t);
  const tags = normalize(entry.g.join(' '));
  const body = normalize(`${entry.d} ${entry.x}`);
  let total = 0;
  for (const tk of qTokens) {
    // Word-start match: "rag" finds "RAG" and "ragged", not "storage".
    const word = new RegExp(`(^|[^a-z0-9])${tk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
    let s = 0;
    if (title.startsWith(tk)) s += 12;
    else if (word.test(title)) s += 8;
    if (word.test(tags)) s += 4;
    if (word.test(body)) s += 1;
    if (!s) return 0;
    total += s;
  }
  return total;
}

export function search(index: SearchEntry[], q: string, max = MAX_RESULTS): SearchEntry[] {
  const qt = tokens(q);
  if (!qt.length) return [];
  return index
    .map((e, i) => ({ e, i, s: score(e, qt) }))
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, max)
    .map((r) => r.e);
}

/** Splits text into plain/matched runs so matches can be wrapped in <mark> without innerHTML. */
export function highlight(text: string, qTokens: string[]): { text: string; hit: boolean }[] {
  const norm = normalize(text);
  // normalize() can change length only for decomposed characters; fall back to no highlight then.
  if (norm.length !== text.length || !qTokens.length) return [{ text, hit: false }];
  const hits = new Array<boolean>(text.length).fill(false);
  for (const tk of qTokens) {
    let from = 0;
    for (let at = norm.indexOf(tk, from); at !== -1; at = norm.indexOf(tk, from)) {
      hits.fill(true, at, at + tk.length);
      from = at + tk.length;
    }
  }
  const runs: { text: string; hit: boolean }[] = [];
  for (let i = 0; i < text.length; i++) {
    const last = runs[runs.length - 1];
    if (last && last.hit === hits[i]) last.text += text[i];
    else runs.push({ text: text[i], hit: hits[i] });
  }
  return runs;
}

/* ---- typing placeholder ------------------------------------------------------
   While the box is empty and unfocused, the placeholder types example searches.
   Clicking the box while an example is showing fills the whole example in. */
export const TYPING = { type: 75, hold: 1700, erase: 35, gap: 450 };
export type TypingState = { i: number; len: number; phase: 'type' | 'hold' | 'erase' };

/** One step of the type → hold → erase → next-example loop; `delay` is the wait before the next step. */
export function typingStep(s: TypingState, examples: string[]): { next: TypingState; delay: number } {
  const word = examples[s.i] ?? '';
  if (s.phase === 'type')
    return s.len < word.length ? { next: { ...s, len: s.len + 1 }, delay: TYPING.type } : { next: { ...s, phase: 'hold' }, delay: TYPING.hold };
  if (s.phase === 'hold') return { next: { ...s, phase: 'erase' }, delay: TYPING.erase };
  return s.len > 0
    ? { next: { ...s, len: s.len - 1 }, delay: TYPING.erase }
    : { next: { i: (s.i + 1) % examples.length, len: 0, phase: 'type' }, delay: TYPING.gap };
}

/** The example a click should complete to, or null when nothing is visible yet. */
export function visibleExample(s: TypingState, examples: string[]): string | null {
  return s.len > 0 ? examples[s.i] ?? null : null;
}

export function initSiteSearch(root: Document = document): void {
  const box = root.querySelector<HTMLElement>('[data-site-search]');
  if (!box) return;
  const input = box.querySelector<HTMLInputElement>('input[type="search"]')!;
  const list = box.querySelector<HTMLUListElement>('[role="listbox"]')!;
  const status = box.querySelector<HTMLElement>('[data-search-status]')!;
  const { indexUrl = '', noResults = '', resultsLabel = '', loading = '' } = box.dataset;

  let index: SearchEntry[] | null = null;
  let pending: Promise<SearchEntry[]> | null = null;
  let results: SearchEntry[] = [];
  let active = -1;

  // Typing placeholder state.
  const examples: string[] = JSON.parse(box.dataset.examples || '[]');
  const examplePrefix = box.dataset.examplePrefix ?? '';
  const basePlaceholder = input.placeholder;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let typing: TypingState = { i: 0, len: 0, phase: 'type' };
  let typingTimer = 0;
  let typingOn = false;
  let inView = true;

  const canType = () =>
    !reduceMotion && examples.length > 0 && !input.value && root.activeElement !== input && !root.hidden && inView;
  const stopTyping = () => {
    window.clearTimeout(typingTimer);
    typingOn = false;
    input.placeholder = basePlaceholder;
    box.classList.remove('is-typing');
  };
  const typeTick = () => {
    if (!canType()) return stopTyping();
    const { next, delay } = typingStep(typing, examples);
    typing = next;
    input.placeholder = `${examplePrefix}: ${examples[typing.i].slice(0, typing.len)}|`;
    typingTimer = window.setTimeout(typeTick, delay);
  };
  const startTyping = (after = 0) => {
    if (typingOn || !canType()) return;
    typingOn = true;
    box.classList.add('is-typing');
    typingTimer = window.setTimeout(typeTick, after);
  };

  const load = () =>
    (pending ??= fetch(indexUrl)
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => [])
      .then((d: SearchEntry[]) => (index = d)));

  const setActive = (i: number) => {
    active = i;
    [...list.children].forEach((li, j) => li.setAttribute('aria-selected', String(j === i)));
    if (i >= 0) {
      input.setAttribute('aria-activedescendant', `site-search-opt-${i}`);
      (list.children[i] as HTMLElement).scrollIntoView({ block: 'nearest' });
    } else input.removeAttribute('aria-activedescendant');
  };

  const close = () => {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    setActive(-1);
  };

  const render = () => {
    const q = input.value.trim();
    list.replaceChildren();
    active = -1;
    input.removeAttribute('aria-activedescendant');
    if (!q) {
      status.textContent = '';
      close();
      return;
    }
    if (!index) {
      status.textContent = loading;
      load().then(render);
      return;
    }
    const qt = tokens(q);
    results = search(index, q);
    if (!results.length) {
      const li = root.createElement('li');
      li.className = 'site-search-empty';
      li.textContent = noResults.replace('{q}', q);
      list.append(li);
    }
    results.forEach((r, i) => {
      const li = root.createElement('li');
      li.id = `site-search-opt-${i}`;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      const a = root.createElement('a');
      a.href = r.u;
      a.tabIndex = -1;
      const kind = root.createElement('span');
      kind.className = 'site-search-kind';
      kind.textContent = r.k;
      const title = root.createElement('span');
      title.className = 'site-search-title';
      for (const run of highlight(r.t, qt)) {
        if (run.hit) {
          const m = root.createElement('mark');
          m.textContent = run.text;
          title.append(m);
        } else title.append(run.text);
      }
      a.append(kind, title);
      if (r.d) {
        const desc = root.createElement('span');
        desc.className = 'site-search-desc';
        desc.textContent = r.d;
        a.append(desc);
      }
      li.append(a);
      li.addEventListener('mousemove', () => active !== i && setActive(i));
      list.append(li);
    });
    status.textContent = resultsLabel.replace('{n}', String(results.length));
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  };

  // Click/tap on an example being typed completes it and searches right away.
  // (pointerdown runs before focus, so the focus handler below renders the results.)
  input.addEventListener('pointerdown', () => {
    const example = typingOn && !input.value ? visibleExample(typing, examples) : null;
    if (!example) return;
    input.value = example;
    stopTyping();
    requestAnimationFrame(() => input.setSelectionRange(example.length, example.length));
  });
  input.addEventListener('focus', () => {
    stopTyping();
    load();
    if (input.value.trim()) render();
  });
  input.addEventListener('blur', () => startTyping(TYPING.gap));
  // Fetch the index as soon as the pointer heads for the box, so results are ready on first keystroke.
  box.addEventListener('pointerenter', load, { once: true });
  root.addEventListener('visibilitychange', () => (root.hidden ? stopTyping() : startTyping(TYPING.gap)));
  if ('IntersectionObserver' in window)
    new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      if (inView) startTyping(TYPING.gap);
      else stopTyping();
    }).observe(box);
  // Start after the page has settled so the animation never competes with first paint.
  startTyping(1200);
  input.addEventListener('input', render);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!results.length) return;
      e.preventDefault();
      const n = results.length;
      setActive(e.key === 'ArrowDown' ? (active + 1) % n : (active - 1 + n) % n);
    } else if (e.key === 'Enter') {
      const target = results[active >= 0 ? active : 0];
      if (target) {
        e.preventDefault();
        window.location.href = target.u;
      }
    } else if (e.key === 'Escape') {
      if (!list.hidden) close();
      else input.value = '';
    }
  });
  box.addEventListener('focusout', (e) => {
    if (!box.contains(e.relatedTarget as Node)) close();
  });
  // Clicks on a result must not blur the input before the link is followed.
  list.addEventListener('mousedown', (e) => e.preventDefault());

  // "/" focuses the search from anywhere on the page (unless typing in a field).
  root.addEventListener('keydown', (e) => {
    const el = e.target as HTMLElement;
    if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (el.closest('input, textarea, select, [contenteditable="true"]')) return;
    e.preventDefault();
    input.focus();
  });
}
