// Inline scripts that must run before the bundle (theme before first paint, consent
// gate, language redirect). Kept as files so astro.config.mjs can hash them for the CSP.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

// Resolved from the project root: this module also runs from Astro's build chunks.
const read = (name) => readFileSync(join(process.cwd(), 'src/inline', `${name}.js`), 'utf8');

export const inline = {
  theme: read('theme'),
  consent: read('consent'),
  langEn: read('lang-en'),
  langPt: read('lang-pt'),
  vlibras: read('vlibras'),
};

export const inlineHashes = Object.values(inline).map(
  (src) => `sha256-${createHash('sha256').update(src).digest('base64')}`,
);
