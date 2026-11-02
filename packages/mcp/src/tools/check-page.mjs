import { validatedHandler } from '../result.mjs';
import { renderCheck } from '../../../cli/src/render-check.mjs';

/**
 * Opens one page of the app running on this computer at desktop and phone width, in dark and light, and returns the
 * screenshot paths and named findings. Only loopback URLs: the tool never reaches another site.
 */
export function checkPage(core, projectRoot, { chromium, env } = {}) {
  return validatedHandler('check_page', core, async ({ url }, { signal }) =>
    renderCheck({ urls: [url], projectRoot, signal, loopbackOnly: true, chromium, env: env ?? process.env }));
}
