import type { APIRoute } from 'astro';
import { faviconIco } from '../lib/icons';

// Built once into dist, from public/favicon.svg.
export const GET: APIRoute = async () =>
  new Response(new Uint8Array(await faviconIco()), {
    headers: { 'Content-Type': 'image/x-icon' },
  });
