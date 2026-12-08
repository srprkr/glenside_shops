import type { APIRoute } from 'astro';
import { appleTouchIcon } from '../lib/icons';

// Built once into dist, from public/favicon.svg.
export const GET: APIRoute = async () =>
  new Response(new Uint8Array(await appleTouchIcon()), {
    headers: { 'Content-Type': 'image/png' },
  });
