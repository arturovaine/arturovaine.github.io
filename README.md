# Arturo Vaine — Portfolio

Personal portfolio of Arturo Vaine, Software and AI Developer.

**Live site:** [www.arturovaine.com](https://www.arturovaine.com) · Portuguese: [www.arturovaine.com/pt/](https://www.arturovaine.com/pt/)

## Stack

- [Astro](https://astro.build) 7, static output. Every page is pre-rendered, so the HTML holds the full content.
- Tailwind CSS 4 through `@tailwindcss/vite`, plus the site's own stylesheets in `src/styles/`.
- A little TypeScript for interactivity: theme, filters, the project dialog, carousels and accessibility options.
- Three.js, loaded only on the Bootstrapping page when the 3D viewer scrolls into view.
- Icons are inlined as SVG at build time from `lucide-static`. No icon library is shipped to the browser.
- Fonts are self-hosted (`src/assets/fonts/`), so no request goes to Google Fonts.
- Vitest for unit tests and Playwright for end-to-end tests. GitHub Actions builds the site and publishes `dist/` to GitHub Pages.

## Structure

```
src/
  pages/            Routes. English at the root, Portuguese under pt/, plus metaproject, 404 and sw.js
  views/            One component per page, rendered for each language (prop `lang`)
  layouts/          BaseLayout: the single <head> (SEO, hreflang, CSP), header, footer and banners
  components/       Header, Footer, CookieBanner, AccessibilityMenu, Icon, home/*, metaproject/*
  scripts/          Client-side modules (bundled by Astro)
  inline/           Scripts inlined in <head>/<body> and hashed for the CSP (theme, consent, language)
  lib/              i18n, icons, colours, site URL
  styles/           global.css (entry) and the theme stylesheets
public/
  data/             Content as JSON, EN + *-pt.json. Read at build time and also served for agents
  src/assets/       Images, videos, CV and 3D model (URLs kept as /src/assets/...)
  .well-known/, llms.txt, robots.txt, manifest.json, CNAME
  *.html, bias-reflector/, teto-emergency-housing/, reports-assets/, css-pages/   Standalone pages, served as-is
tests/
  unit/             Vitest, importing the production modules
  e2e/              Playwright, run against dist/
  serve-dist.mjs    Static server for dist/ used by the e2e tests
```

## Content

To change content, edit `public/data/*.json`, keeping the English file and its `-pt.json` twin in sync. Interface strings live in `public/data/translations.json`; the unit tests fail if the EN and PT keys diverge.

Asset paths in the JSON must be absolute (`/src/assets/...`). Relative paths break under `/pt/`, and a test checks this too.

## Development

Requires Node ≥ 22.23.4. `.nvmrc` pins 24.

```bash
npm ci
npm run dev        # dev server
npm test           # unit tests (Vitest)
npm run build      # static build in dist/
npm run test:e2e   # Playwright against dist/ (run build first)
```

The CSP is only applied in `build` (Astro limitation). Use `dist/` to check it.

## Deploy

The `Deploy` workflow (`.github/workflows/deploy.yml`) runs on every push to `main`. It runs the tests, builds, runs the e2e tests and publishes `dist/` to GitHub Pages. Pull requests run the same checks without publishing.

One-time setup on GitHub:

1. Settings → Pages → Build and deployment → Source: **GitHub Actions**.
2. Settings → Pages → Custom domain: `www.arturovaine.com`, with **Enforce HTTPS** checked.

## Privacy

No analytics script loads before consent. Google Analytics, Microsoft Clarity and PostHog load only after "Accept", and the choice can be changed from the footer or from `/privacy.html`.

## License

Content and images © Arturo Vaine. Code may be reused with attribution.
