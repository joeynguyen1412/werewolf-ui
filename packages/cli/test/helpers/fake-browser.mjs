import fs from 'node:fs/promises';

/**
 * A stand-in for playwright-core's chromium: no browser starts. Every page reports `findings` from inspect, writes an
 * empty file for its screenshot and records what was asked of it in `calls`.
 */
export function fakeChromium({ findings = [], failGoto = false, failLaunch = false, pageErrors = [], finalUrl } = {}) {
  const calls = { launches: [], contexts: [], gotos: [], screenshots: [], routes: [], closed: 0 };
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
                async goto(url) {
                  calls.gotos.push(url);
                  current = url;
                  if (failGoto) throw new Error('net::ERR_CONNECTION_REFUSED at ' + url);
                  for (const message of pageErrors) listeners.pageerror?.(new Error(message));
                },
                async evaluate(fn) {
                  if (fn.name === 'inspect') return findings.map(finding => ({ ...finding }));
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
