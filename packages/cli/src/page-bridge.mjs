// Operate page: read the components of a running page through its agent bridge and act through them, without a
// screenshot. Used by the MCP `operate_page` tool. The page must mount AgentBridge (registry item agent-bridge); its
// `allow` decides which actions run.
import { WerewolfError } from '../../core/src/errors.mjs';
import { checkUrl, launch, loadChromium, pinToLoopback, stayedOnLoopback } from './render-check.mjs';

export const MAX_ACTIONS = 20;
const LOAD_TIMEOUT_MS = 30000;
const BRIDGE_TIMEOUT_MS = 5000;
const NO_BRIDGE = 'No agent bridge on this page. Add it with npx werewolf-ui add agent-bridge, mount AgentBridge near the root of the app, and pass allow to let actions run.';

/**
 * Opens one page on this computer, returns the bridge snapshot, runs each action in order through the page's bridge and
 * returns the snapshot after them. Returns { url, bridge, message?, controls, results, after? }.
 */
export async function operatePage({ url, actions = [], projectRoot, env = process.env, signal, chromium }) {
  if (actions.length > MAX_ACTIONS) throw new WerewolfError('WW_ARGUMENT', `Run at most ${MAX_ACTIONS} actions in one call.`, { exitCode: 2 });
  const target = checkUrl(url, { loopbackOnly: true });
  const engine = chromium ?? await loadChromium({ projectRoot });
  const browser = await launch(engine, env);
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    try {
      await pinToLoopback(context);
      const page = await context.newPage();
      try {
        await page.goto(target.href, { waitUntil: 'networkidle', timeout: LOAD_TIMEOUT_MS });
      } catch (error) {
        throw new WerewolfError('WW_PAGE', `Cannot load ${target.href} (${String(error?.message ?? error).split('\n')[0]}). Is the app running?`);
      }
      if (!stayedOnLoopback(page.url())) throw new WerewolfError('WW_URL', `The page left this computer and opened ${page.url()}.`, { exitCode: 2 });
      try {
        await page.waitForFunction(() => Boolean(window.__werewolfAgentBridge), undefined, { timeout: BRIDGE_TIMEOUT_MS });
      } catch {
        return { url: target.href, bridge: false, message: NO_BRIDGE, controls: [], results: [] };
      }
      const snapshot = () => page.evaluate(() => window.__werewolfAgentBridge.snapshot());
      const controls = await snapshot();
      const results = [];
      for (const step of actions) {
        if (signal?.aborted) throw new WerewolfError('WW_CANCELLED', 'The page operation was cancelled.', { exitCode: 130 });
        const result = await page.evaluate(
          ({ name, action, value }) => window.__werewolfAgentBridge.invoke(name, action, value === undefined ? {} : { value }),
          { name: step.name, action: step.action, value: step.value });
        results.push(result.ok
          ? { name: step.name, action: step.action, ok: true }
          : { name: step.name, action: step.action, ok: false, reason: result.reason, message: result.message });
      }
      return actions.length
        ? { url: target.href, bridge: true, controls, results, after: await snapshot() }
        : { url: target.href, bridge: true, controls, results };
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
}
