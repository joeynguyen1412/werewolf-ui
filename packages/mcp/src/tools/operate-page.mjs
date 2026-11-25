import { validatedHandler } from '../result.mjs';
import { operatePage as run } from '../../../cli/src/page-bridge.mjs';

/**
 * Reads the components of a page of the app running on this computer through its agent bridge, and runs actions on
 * them. Only loopback URLs; the page's own allow decides which actions run.
 */
export function operatePage(core, projectRoot, { chromium, env } = {}) {
  return validatedHandler('operate_page', core, async ({ url, actions }, { signal }) =>
    run({ url, actions, projectRoot, signal, chromium, env: env ?? process.env }));
}
