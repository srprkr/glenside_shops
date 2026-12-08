import type { APIRoute } from 'astro';
import { experimental_createIslandRoute } from '@tinacms/astro/experimental';
import { islands } from '../../lib/islands';

// Tina's editor calls this to re-render one section with unsaved changes.
// On demand (the one non-static route); it answers only the editor's own
// same-origin preview POSTs, so visitors can't use it.
export const prerender = false;
export const ALL: APIRoute = experimental_createIslandRoute(islands);
