import { renderCheck } from '../render-check.mjs';

/**
 * Screenshots the given pages at desktop and phone width in both themes and reports named findings. Each finding is
 * a warning diagnostic; the command exits 1 when any fires, so scripts and agents notice.
 */
export async function check({ urls, projectRoot }, io) {
  const { screenshotsDir, pages } = await renderCheck({ urls, projectRoot, env: io.env ?? process.env, signal: io.signal, chromium: io.chromium });
  const diagnostics = pages.flatMap(({ url, view, theme, findings }) => findings.map(({ name, where, note }) => ({
    code: 'WW_RENDER', severity: 'warning', message: `${name}: ${where}: ${note} (${url}, ${view}, ${theme})`,
    details: { name, url, view, theme, where } })));
  return {
    screenshotsDir,
    pages: pages.map(({ url, view, theme, screenshot, findings }) => ({ url, view, theme, screenshot, findings: findings.length })),
    diagnostics,
  };
}
