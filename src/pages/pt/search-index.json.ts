// Search index for the hero search bar (Portuguese). See src/lib/searchIndex.ts.
import type { APIRoute } from 'astro';
import { buildSearchIndex } from '../../lib/searchIndex';

export const GET: APIRoute = () =>
  new Response(JSON.stringify(buildSearchIndex('pt')), { headers: { 'Content-Type': 'application/json' } });
