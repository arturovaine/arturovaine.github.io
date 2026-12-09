// Service worker, generated at build time so its version changes on every deploy
// (PERF-10: no more hand-bumped CACHE_VERSION).
//  - /_astro/* (content-hashed, immutable): cache-first.
//  - HTML: network-first, cached copy offline.
//  - other same-origin assets (images, data, fonts): stale-while-revalidate.
// Each cache is capped so it can't grow without limit.
import type { APIRoute } from 'astro';

const VERSION = new Date().toISOString().replace(/\D/g, '').slice(0, 14);

const PRECACHE = ['/', '/pt/', '/manifest.json', '/src/assets/images/macbook-mockup.webp', '/src/assets/images/ozires-hero.webp'];

const source = `
const VERSION = '${VERSION}';
const STATIC = 'static-' + VERSION;
const PAGES = 'pages-' + VERSION;
const ASSETS = 'assets-' + VERSION;
const LIMITS = { [PAGES]: 40, [ASSETS]: 150 };
const PRECACHE = ${JSON.stringify(PRECACHE)};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(PAGES).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  const keep = new Set([STATIC, PAGES, ASSETS]);
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function trim(name) {
  const limit = LIMITS[name];
  if (!limit) return;
  const cache = await caches.open(name);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - limit; i++) await cache.delete(keys[i]);
}

async function put(name, request, response) {
  if (!response || !response.ok || response.type === 'opaque') return;
  const cache = await caches.open(name);
  await cache.put(request, response);
  trim(name);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.headers.has('range')) return; // let video range requests hit the network

  if (url.pathname.startsWith('/_astro/')) {
    event.respondWith(
      caches.match(request).then((hit) => hit || fetch(request).then((res) => { put(STATIC, request, res.clone()); return res; })),
    );
    return;
  }

  if (request.mode === 'navigate' || request.destination === 'document') {
    event.respondWith(
      fetch(request)
        .then((res) => { put(PAGES, request, res.clone()); return res; })
        .catch(() => caches.match(request).then((hit) => hit || caches.match('/'))),
    );
    return;
  }

  if (/\\.(mp4|webm|stl|csv)$/.test(url.pathname)) return; // large files: browser cache only

  event.respondWith(
    caches.match(request).then((hit) => {
      const network = fetch(request).then((res) => { put(ASSETS, request, res.clone()); return res; }).catch(() => hit);
      return hit || network;
    }),
  );
});
`;

export const GET: APIRoute = () =>
  new Response(source, { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });
