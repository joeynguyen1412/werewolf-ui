import fs from 'node:fs/promises';

/**
 * A stand-in for playwright-core's chromium: no browser starts. Every page reports `findings` from inspect, or `moving`
 * under reduced motion, writes an empty file for its screenshot and records what was asked of it in `calls`. With `bridge` ({ snapshot, invoke }), the
 * page has an agent bridge on window, and evaluate runs the page functions against it. With `busy` (true, or a function of
 * the wait's count from 1), the wait for aria-busy to clear runs out.
 */
export function fakeChromium({ findings = [], moving = [], failGoto = false, failLaunch = false, pageErrors = [], finalUrl, bridge, busy = false } = {}) {
  const calls = { launches: [], contexts: [], gotos: [], screenshots: [], routes: [], invokes: [], closed: 0 };
  const chromium = {
    calls,
    async launch(options) {
      calls.launches.push(options);
      if (failLaunch) throw new Error('Executable does not exist\nmore detail');
      return {
        async newContext(options) {
          calls.contexts.push(options);
          return {
            async route(pattern, handler) { calls.routes.push({ pattern, handler }); },
            async newPage() {
              const listeners = {};
              let current = null;
              return {
                on(event, handler) { listeners[event] = handler; },
                url() { return finalUrl ?? current; },
                async emulateMedia(options) { (calls.media ??= []).push(options); },
                async addInitScript(script) { (calls.scripts ??= []).push(script.name); },
                async close() {},
                async goto(url) {
                  calls.gotos.push(url);
                  current = url;
                  if (failGoto) throw new Error('net::ERR_CONNECTION_REFUSED at ' + url);
                  for (const message of pageErrors) listeners.pageerror?.(new Error(message));
                },
                async waitForFunction(fn) {
                  if (!bridge) throw new Error('Timeout 5000ms exceeded.');
                  if (String(fn).includes('aria-busy')) {
                    calls.settles = (calls.settles ?? 0) + 1;
                    if (typeof busy === 'function' ? busy(calls.settles) : busy) throw new Error('Timeout 5000ms exceeded.');
                  }
                },
                async evaluate(fn, arg) {
                  if (String(fn).includes('__werewolfAgentBridge')) {
                    const previous = globalThis.window;
                    globalThis.window = { __werewolfAgentBridge: { snapshot: bridge.snapshot, invoke: (...args) => { calls.invokes.push(args); return bridge.invoke(...args); } } };
                    try { return await fn(arg); } finally { globalThis.window = previous; }
                  }
                  if (fn.name === 'inspect') return findings.map(finding => ({ ...finding }));
                  if (String(fn).includes('__werewolfMoving')) return moving.map(entry => ({ ...entry }));
                  if (String(fn).includes('scrollHeight')) return 900;
                  return undefined;
                },
                async waitForTimeout() {},
                async screenshot({ path }) { calls.screenshots.push(path); await fs.writeFile(path, ''); },
              };
            },
            async close() {},
          };
        },
        async close() { calls.closed++; },
      };
    },
  };
  return chromium;
}
