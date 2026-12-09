// Build-time Lucide icons: inline SVG, no icon library shipped to the browser.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const ICON_DIR = join(dirname(require.resolve('lucide-static/package.json')), 'icons');

// Brand icons were removed from Lucide; these are the paths from lucide@0.469 (ISC).
const BRAND: Record<string, string> = {
  github:
    '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>',
  linkedin:
    '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/>',
};

const cache = new Map<string, string>();

function inner(name: string): string {
  if (BRAND[name]) return BRAND[name];
  const hit = cache.get(name);
  if (hit !== undefined) return hit;
  let svg: string;
  try {
    svg = readFileSync(join(ICON_DIR, `${name}.svg`), 'utf8');
  } catch {
    throw new Error(`Unknown Lucide icon: "${name}"`);
  }
  const body = svg.replace(/<!--[\s\S]*?-->/, '').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').trim();
  cache.set(name, body);
  return body;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Returns an inline <svg> for a Lucide icon name (decorative unless a label is given). */
export function iconSvg(name: string, cls = 'w-4 h-4', label?: string): string {
  const a11y = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true" focusable="false"';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-${name} ${esc(cls)}" ${a11y}>${inner(name)}</svg>`;
}

/** Replaces <i data-lucide="name" class="..."></i> in raw HTML with inline SVG. */
export function iconize(html: string): string {
  return html.replace(/<i\s+([^>]*?)data-lucide="([a-z0-9-]+)"([^>]*)>\s*<\/i>/g, (_m, before: string, name: string, after: string) => {
    const attrs = `${before} ${after}`;
    const cls = /class="([^"]*)"/.exec(attrs)?.[1] ?? 'w-4 h-4';
    return iconSvg(name, cls);
  });
}
