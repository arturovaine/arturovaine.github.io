// Search index for the hero search bar (English). See src/lib/searchIndex.ts.
import type { APIRoute } from 'astro';
import { buildSearchIndex } from '../lib/searchIndex';

export const GET: APIRoute = () =>
  new Response(JSON.stringify(buildSearchIndex('en')), { headers: { 'Content-Type': 'application/json' } });
