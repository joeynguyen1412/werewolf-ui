// Render check: open pages in a real browser at desktop and phone width, in dark and light, take a full-page
// screenshot of each and report named findings that static lint can't see. Used by `npx werewolf-ui check`, the MCP
// `check_page` tool and the docs site's own script. Findings are candidates for a person to look at, not a verdict.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { WerewolfError } from '../../core/src/errors.mjs';

export const VIEWS = Object.freeze([
  { name: 'desktop', viewport: { width: 1440, height: 900 }, touch: false },
  { name: 'phone', viewport: { width: 390, height: 844 }, touch: true },
]);
export const THEMES = Object.freeze(['dark', 'light']);
export const FINDINGS = Object.freeze(['overflow', 'small-target', 'heading-in-picture', 'hidden-text', 'near-tangent', 'reduced-motion', 'page-error']);
export const MAX_URLS = 5;
const SETTLE_MS = 2500;
const LOAD_TIMEOUT_MS = 30000;
const REDUCED_MOTION_MS = 1500;

const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]']);
/** True for this computer: localhost, a *.localhost name, 127.0.0.1 or ::1. */
export const isLoopback = url => LOOPBACK.has(url.hostname) || url.hostname.endsWith('.localhost');

function requestLeavesMachine(value) {
  let url;
  try { url = new URL(value); } catch { return true; }
  if (!['http:', 'https:', 'ws:', 'wss:'].includes(url.protocol)) return false;
  return !isLoopback(url);
}

export async function pinToLoopback(context) {
  await context.route('**/*', route => requestLeavesMachine(route.request().url()) ? route.abort() : route.continue());
}

export function stayedOnLoopback(value) {
  try { return isLoopback(new URL(value)); } catch { return false; }
}

/** An http or https URL; with loopbackOnly, one on this computer. Throws WW_URL otherwise. */
export function checkUrl(value, { loopbackOnly = false } = {}) {
  let url;
  try { url = new URL(value); } catch { url = null; }
  if (!url || !['http:', 'https:'].includes(url.protocol)) {
    throw new WerewolfError('WW_URL', `Not an http or https URL: ${value}. Start your app and pass its address, such as http://localhost:3000/.`, { exitCode: 2 });
  }
  if (loopbackOnly && !isLoopback(url)) {
    throw new WerewolfError('WW_URL', `Only pages on this computer can be checked here (localhost, 127.0.0.1 or ::1), not ${url.host}.`, { exitCode: 2 });
  }
  return url;
}

export function inspect({ touch }) {
  const findings = [];
  const label = el => {
    const slot = el.getAttribute('data-slot');
    const text = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return `${el.tagName.toLowerCase()}${slot ? `[data-slot=${slot}]` : ''}${text ? ` "${text}"` : ''}`;
  };
  const visible = el => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
  };
  // Where on the page the finding is, in page pixels, so a caller can point at it in a picture.
  const boxOf = (...els) => {
    const rects = els.map(el => el.getBoundingClientRect());
    const x = Math.min(...rects.map(r => r.left)), y = Math.min(...rects.map(r => r.top));
    return { x: x + window.scrollX, y: y + window.scrollY, width: Math.max(...rects.map(r => r.right)) - x, height: Math.max(...rects.map(r => r.bottom)) - y };
  };
  // Out of reach: inert or hidden from screen readers (a modal's background, a picture of a screen).
  const outOfReach = el => el.closest('[inert], [aria-hidden="true"]');
  // A picture of a screen is both: hidden from screen readers and inert. A modal's background is only inert.
  const inPicture = el => el.closest('[aria-hidden="true"]') && el.closest('[inert]');
  // Visually hidden on purpose, such as a skip link until it gets focus.
  const srOnly = el => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return (r.width <= 1 && r.height <= 1) || s.clip === 'rect(0px, 0px, 0px, 0px)' || s.clipPath === 'inset(50%)';
  };

  // overflow: the page scrolls sideways.
  const doc = document.documentElement;
  if (doc.scrollWidth > doc.clientWidth + 1) findings.push({ name: 'overflow', where: 'page', note: `${doc.scrollWidth}px wide in a ${doc.clientWidth}px window` });

  // small-target: a control whose hit area (its box, or a pseudo-element that extends it) is under the target size.
  const size = touch ? 44 : 24;
  const hitArea = el => {
    let { width, height } = el.getBoundingClientRect();
    // A disabled control turns presses off for itself and its pseudo-elements alike. It is judged as when it is enabled.
    const live = getComputedStyle(el).pointerEvents !== 'none';
    for (const name of ['::before', '::after']) {
      const s = getComputedStyle(el, name);
      if (s.content === 'none' || s.position !== 'absolute' || (live && s.pointerEvents === 'none')) continue;
      width = Math.max(width, parseFloat(s.minWidth) || 0, parseFloat(s.width) || 0);
      height = Math.max(height, parseFloat(s.minHeight) || 0, parseFloat(s.height) || 0);
    }
    return { width, height };
  };
  // A link that is only words takes its height from the line of text. WCAG 2.2 (2.5.8, Spacing) accepts it at any size
  // when a 24px circle on its middle touches no other target. A link in the site's navigation is a control like any other.
  const TEXT_SIZE = 24;
  const none = value => !value || value === 'transparent' || value === 'rgba(0, 0, 0, 0)';
  const isTextLink = el => {
    if (el.tagName !== 'A' || !el.textContent.trim() || el.closest('nav, header, footer, [role="navigation"]')) return false;
    const s = getComputedStyle(el);
    return none(s.backgroundColor) && ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth'].every(side => !(parseFloat(s[side]) > 0));
  };
  const controls = [...document.querySelectorAll('button, a[href], [role="button"], [role="tab"], [role="checkbox"], [role="switch"], [role="radio"]')]
    .filter(el => visible(el) && !outOfReach(el) && !srOnly(el));
  const hasRoom = el => {
    const r = el.getBoundingClientRect();
    const x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2;
    return controls.every(other => {
      if (other === el || other.contains(el) || el.contains(other)) return true;
      const o = other.getBoundingClientRect();
      const small = o.width < TEXT_SIZE || o.height < TEXT_SIZE;
      const toBox = Math.hypot(Math.max(o.left - x, 0, x - o.right), Math.max(o.top - y, 0, y - o.bottom));
      const toMiddle = Math.hypot((o.left + o.right) / 2 - x, (o.top + o.bottom) / 2 - y);
      return toBox >= TEXT_SIZE / 2 && (!small || toMiddle >= TEXT_SIZE);
    });
  };
  for (const el of controls) {
    if (el.tagName === 'A' && el.closest('p, li, td, dd')) continue;
    const { width, height } = hitArea(el);
    const text = isTextLink(el);
    const target = text ? TEXT_SIZE : size;
    if ((width >= target - 0.5 && height >= target - 0.5) || (text && hasRoom(el))) continue;
    findings.push({ name: 'small-target', where: label(el), note: `${Math.round(width)}x${Math.round(height)}px, needs ${target}px${text ? ' or more room around it' : ''}`, box: boxOf(el) });
  }

  // heading-in-picture: a heading inside a picture of a screen joins the page outline.
  for (const h of document.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
    if (visible(h) && inPicture(h)) findings.push({ name: 'heading-in-picture', where: label(h), note: 'use a paragraph inside a picture of a screen', box: boxOf(h) });
  }

  // hidden-text: text that is laid out but fully transparent once the page has settled (a reveal that never ran).
  for (const el of document.querySelectorAll('h1, h2, h3, p')) {
    if (!visible(el) || outOfReach(el)) continue;
    let node = el;
    let opacity = 1;
    while (node && node !== document.body) {
      opacity *= parseFloat(getComputedStyle(node).opacity);
      node = node.parentElement;
    }
    if (opacity < 0.05) findings.push({ name: 'hidden-text', where: label(el), note: 'transparent after the page settled', box: boxOf(el) });
  }

  // near-tangent: two framed or sculpted boxes stacked in one column whose left or right edges are 1 to 3px apart.
  const pageBg = getComputedStyle(document.body).backgroundColor;
  const framed = [...document.querySelectorAll('body *')].filter(el => {
    if (!visible(el) || outOfReach(el)) return false;
    const s = getComputedStyle(el);
    if (el.getBoundingClientRect().width <= 120) return false;
    const bordered = parseFloat(s.borderTopWidth) > 0 && parseFloat(s.borderBottomWidth) > 0 && parseFloat(s.borderLeftWidth) > 0;
    const sculpted = s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent' && s.backgroundColor !== pageBg && s.boxShadow !== 'none';
    return bordered || sculpted;
  });
  const rects = framed.map(el => [el, el.getBoundingClientRect()]);
  const seen = new Set();
  for (const [a, ra] of rects) {
    for (const [b, rb] of rects) {
      if (a === b || a.parentElement !== b.parentElement) continue;
      if (Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left) <= 40) continue;
      for (const [edge, d] of [['left', Math.abs(ra.left - rb.left)], ['right', Math.abs(ra.right - rb.right)]]) {
        const key = [label(a), label(b)].sort().join('|') + edge;
        if (d > 0.5 && d <= 3.5 && !seen.has(key)) {
          seen.add(key);
          findings.push({ name: 'near-tangent', where: `${label(a)} / ${label(b)}`, note: `${edge} edges ${d.toFixed(1)}px apart: line them up or part them by a gap`, box: boxOf(a, b) });
        }
      }
    }
  }
  return findings;
}

// Runs in the page from its first script, with reduced motion on: notes every element that still moves or resizes.
export function watchMotion() {
  const moves = /^(?:transform|translate|scale|rotate|offsetDistance|width|height|top|right|bottom|left|inset.*|margin.*)$/;
  const seen = new Map();
  window.__werewolfMoving = seen;
  const label = el => {
    const slot = el.getAttribute('data-slot');
    return `${el.tagName.toLowerCase()}${slot ? `[data-slot=${slot}]` : ''}`;
  };
  const look = () => {
    for (const animation of document.getAnimations?.() ?? []) {
      const { effect } = animation;
      if (animation.playState !== 'running' || !effect?.target || effect.getComputedTiming().duration < 20) continue;
      const frames = effect.getKeyframes();
      const moving = Object.keys(frames[0] ?? {}).filter(name => moves.test(name) && new Set(frames.map(frame => frame[name])).size > 1);
      if (!moving.length) continue;
      const { x, y, width, height } = effect.target.getBoundingClientRect();
      seen.set(`${label(effect.target)} ${moving.join(', ')}`, { where: label(effect.target), note: `${moving.join(', ')} still animates with reduced motion on`,
        box: { x: x + window.scrollX, y: y + window.scrollY, width, height } });
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}

async function reducedMotionFindings(context, url) {
  const page = await context.newPage();
  try {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(watchMotion);
    await page.goto(url.href, { waitUntil: 'load', timeout: LOAD_TIMEOUT_MS });
    await page.waitForTimeout(REDUCED_MOTION_MS);
    const moving = await page.evaluate(() => [...window.__werewolfMoving.values()]);
    return moving.map(entry => ({ name: 'reduced-motion', ...entry }));
  } finally {
    await page.close();
  }
}

const BROWSER_HELP = 'The check needs playwright-core and a Chromium browser: run npm i -D playwright-core, then npm exec -- playwright-core install chromium, in your app. Or set CHROME_PATH to a Chrome or Chromium executable.';

/**
 * Finds playwright-core (or playwright) from the app first, then from wherever this CLI is installed. It is never
 * bundled: only this command needs a browser, so the other commands stay small.
 */
export async function loadChromium({ projectRoot }) {
  const bases = [path.join(projectRoot, 'package.json'), import.meta.url];
  for (const base of bases) {
    const require = createRequire(base);
    for (const name of ['playwright-core', 'playwright']) {
      let resolved;
      try { resolved = require.resolve(name); } catch { continue; }
      const module = await import(pathToFileURL(resolved).href);
      const chromium = module.chromium ?? module.default?.chromium;
      if (chromium) return chromium;
    }
  }
  throw new WerewolfError('WW_BROWSER', `No browser library found. ${BROWSER_HELP}`);
}

export async function launch(chromium, env) {
  const attempts = env.CHROME_PATH ? [{ executablePath: env.CHROME_PATH }] : [{}, { channel: 'chrome' }];
  let last;
  for (const options of attempts) {
    try { return await chromium.launch({ headless: true, ...options }); } catch (error) { last = error; }
  }
  const first = String(last?.message ?? last).split('\n')[0];
  throw new WerewolfError('WW_BROWSER', `Cannot start a browser (${first}). ${BROWSER_HELP}`);
}

const fileName = (url, view, theme) => `${(url.host + url.pathname).replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'page'}-${view}-${theme}.png`;

/**
 * Checks each URL in both views and themes. Screenshots go to a new folder under the system temp directory, never
 * into the app. Returns { screenshotsDir, pages: [{ url, view, theme, screenshot, findings }] }.
 * onPage({ page, url, view, theme, findings }) runs on each page after its screenshot, while it is still open. Only
 * there a finding also has its `box` on the page.
 */
export async function renderCheck({ urls, projectRoot, env = process.env, signal, loopbackOnly = false, chromium, tmpdir = os.tmpdir(), onPage }) {
  if (!urls.length || urls.length > MAX_URLS) throw new WerewolfError('WW_ARGUMENT', `Choose one to ${MAX_URLS} URLs: npx werewolf-ui check http://localhost:3000/.`, { exitCode: 2 });
  const parsed = urls.map(url => checkUrl(url, { loopbackOnly }));
  const engine = chromium ?? await loadChromium({ projectRoot });
  const screenshotsDir = await fs.mkdtemp(path.join(tmpdir, 'werewolf-check-'));
  const browser = await launch(engine, env);
  const pages = [];
  try {
    for (const url of parsed) {
      for (const view of VIEWS) {
        for (const theme of THEMES) {
          if (signal?.aborted) throw new WerewolfError('WW_CANCELLED', 'The check was cancelled.', { exitCode: 130 });
          const context = await browser.newContext({ viewport: view.viewport, hasTouch: view.touch, isMobile: view.touch, colorScheme: theme });
          try {
            const page = await context.newPage();
            if (loopbackOnly) await pinToLoopback(context);
            const errors = [];
            page.on('pageerror', error => errors.push(String(error?.message ?? error).split('\n')[0]));
            try {
              await page.goto(url.href, { waitUntil: 'networkidle', timeout: LOAD_TIMEOUT_MS });
            } catch (error) {
              throw new WerewolfError('WW_PAGE', `Cannot load ${url.href} (${String(error?.message ?? error).split('\n')[0]}). Is the app running?`);
            }
            if (loopbackOnly && !stayedOnLoopback(page.url())) {
              throw new WerewolfError('WW_URL', `The page left this computer and opened ${page.url()}.`, { exitCode: 2 });
            }
            await page.evaluate(mode => document.documentElement.setAttribute('data-theme', mode), theme);
            await page.evaluate(() => document.fonts.ready);
            // Let the page hydrate, then scroll through once so content that reveals on scroll gets its chance.
            // Re-read scrollHeight each step because content-visibility: auto expands below-the-fold sections as they enter view.
            await page.waitForTimeout(SETTLE_MS);
            const MAX_SCROLL = 60000;
            for (let top = 0; top < Math.min(await page.evaluate(() => document.documentElement.scrollHeight), MAX_SCROLL); top += view.viewport.height / 2) {
              await page.evaluate(y => window.scrollTo(0, y), top);
              await page.waitForTimeout(150);
            }
            await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
            await page.waitForTimeout(200);
            await page.evaluate(() => window.scrollTo(0, 0));
            await page.waitForTimeout(800);
            const findings = await page.evaluate(inspect, { touch: view.touch });
            // Reduced motion does not depend on the theme, so one load per view is enough.
            if (theme === THEMES[0]) findings.push(...await reducedMotionFindings(context, url));
            for (const message of errors) findings.push({ name: 'page-error', where: 'page', note: message });
            const screenshot = path.join(screenshotsDir, fileName(url, view.name, theme));
            await page.screenshot({ path: screenshot, fullPage: true });
            await onPage?.({ page, url: url.href, view: view.name, theme, findings });
            pages.push({ url: url.href, view: view.name, theme, screenshot, findings: findings.map(({ box: _, ...finding }) => finding) });
          } finally {
            await context.close();
          }
        }
      }
    }
  } finally {
    await browser.close();
  }
  return { screenshotsDir, pages };
}
