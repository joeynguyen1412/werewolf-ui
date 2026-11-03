import fs from 'node:fs/promises';
import { resolveProjectPath } from '../../core/src/path-policy.mjs';

export const COLOR_MODES = ['light', 'dark', 'system'];
export const DEFAULT_COLOR_MODE = 'light';
const LEGACY_COLOR_MODE = 'dark';
const MAX_BYTES = 512 * 1024;

const MARKUP_FILES = ['app/layout.tsx', 'app/layout.jsx', 'app/layout.js', 'src/app/layout.tsx', 'src/app/layout.jsx', 'src/app/layout.js',
  'pages/_document.tsx', 'pages/_document.jsx', 'pages/_document.js', 'src/pages/_document.tsx', 'src/pages/_document.jsx', 'src/pages/_document.js',
  'app/root.tsx', 'app/root.jsx', 'index.html', 'public/index.html', 'app/providers.tsx', 'src/app/providers.tsx', 'components/theme-provider.tsx',
  'src/components/theme-provider.tsx', 'src/main.tsx', 'src/main.jsx', 'src/App.tsx', 'src/App.jsx'];

const FIXED = 3;
const DECLARED = 2;
const FOLLOWS_OS = 1;

const lineAt = (text, index) => text.slice(0, index).split('\n').length;
const schemeValue = (value) => {
  const words = value.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.includes('dark') && words.includes('light')) return 'system';
  if (words.includes('dark')) return 'dark';
  if (words.includes('light')) return 'light';
  return null;
};

function markupSignals(text) {
  const signals = [];
  for (const tag of text.matchAll(/<html\b[^>]*>/gi)) {
    const attrs = tag[0];
    const classes = /\bclass(?:Name)?\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*["'`]([^"'`]*)["'`]\s*\})/.exec(attrs);
    const words = (classes?.[1] ?? classes?.[2] ?? classes?.[3] ?? '').split(/\s+/);
    for (const mode of ['dark', 'light']) if (words.includes(mode)) signals.push({ index: tag.index, rank: FIXED, value: mode, signal: `<html> class "${mode}"` });
    const theme = /\bdata-theme\s*=\s*["'{`]*(dark|light)\b/.exec(attrs);
    if (theme) signals.push({ index: tag.index, rank: FIXED, value: theme[1], signal: `<html data-theme="${theme[1]}">` });
  }
  for (const meta of text.matchAll(/<meta\b[^>]*name\s*=\s*["']color-scheme["'][^>]*>/gi)) {
    const content = /\bcontent\s*=\s*["']([^"']*)["']/.exec(meta[0]);
    const value = content && schemeValue(content[1]);
    if (value) signals.push({ index: meta.index, rank: DECLARED, value, signal: `<meta name="color-scheme" content="${content[1]}">` });
  }
  for (const prop of text.matchAll(/\b(forcedTheme|defaultTheme)\s*[=:]\s*\{?\s*["'`](dark|light|system)["'`]/g)) {
    signals.push({ index: prop.index, rank: prop[1] === 'forcedTheme' ? FIXED : DECLARED, value: prop[2], signal: `${prop[1]} "${prop[2]}"` });
  }
  for (const prop of text.matchAll(/\benableSystem\b(?!\s*=\s*\{\s*false\s*\})/g)) {
    signals.push({ index: prop.index, rank: FOLLOWS_OS, value: 'system', signal: 'enableSystem' });
  }
  return signals;
}

function cssSignals(text) {
  const source = text.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
  const signals = [];
  const stack = [];
  let start = 0;
  for (let index = 0; index < source.length; index++) {
    const char = source[index];
    if (char === '{') {
      stack.push(source.slice(start, index).trim());
      start = index + 1;
    } else if (char === '}') {
      stack.pop();
      start = index + 1;
    } else if (char === ';') {
      const raw = source.slice(start, index);
      const at = start + raw.length - raw.trimStart().length;
      const declaration = /^color-scheme\s*:\s*(.+)$/i.exec(raw.trim());
      const selector = stack.at(-1) ?? '';
      const inMedia = stack.some((prelude) => prelude.startsWith('@media'));
      const value = declaration && schemeValue(declaration[1]);
      if (value && !inMedia && selector.split(',').some((part) => [':root', 'html'].includes(part.trim()))) {
        signals.push({ index: at, rank: DECLARED, value, signal: `color-scheme: ${declaration[1].trim()} on ${selector}` });
      }
      start = index + 1;
    }
  }
  for (const media of source.matchAll(/@media[^{]*prefers-color-scheme\s*:\s*dark/gi)) {
    signals.push({ index: media.index, rank: FOLLOWS_OS, value: 'system', signal: '@media (prefers-color-scheme: dark)' });
  }
  return signals;
}

async function readSmall(root, relativePath) {
  try {
    const resolved = await resolveProjectPath({ root, relativePath, mustExist: false });
    const stat = await fs.stat(resolved);
    if (!stat.isFile() || stat.size > MAX_BYTES) return null;
    return await fs.readFile(resolved, 'utf8');
  } catch (error) {
    if (['ENOENT', 'ENOTDIR'].includes(error.code) || error.code === 'WW_PATH') return null;
    throw error;
  }
}

/** The color mode an existing app already shows, read from its root markup, theme provider and stylesheet. */
export async function detectColorMode({ root, css }) {
  const found = [];
  for (const file of MARKUP_FILES) {
    const text = await readSmall(root, file);
    if (text) found.push(...markupSignals(text).map((signal) => ({ ...signal, path: file, line: lineAt(text, signal.index) })));
  }
  if (css) {
    const text = await readSmall(root, css);
    if (text) found.push(...cssSignals(text).map((signal) => ({ ...signal, path: css, line: lineAt(text, signal.index) })));
  }
  if (!found.length) return null;
  const best = found.reduce((winner, signal) => (signal.rank > winner.rank ? signal : winner));
  const evidence = found.map(({ path, line, signal, value }) => ({ path, line, signal, value }));
  return { value: best.value, source: 'detected', decidedBy: { path: best.path, line: best.line, signal: best.signal }, evidence };
}

export async function resolveColorMode({ root, css, override, stored }) {
  if (override !== undefined) return { value: override, source: 'flag', evidence: [] };
  if (stored && Object.hasOwn(stored, 'colorMode')) return { value: stored.colorMode, source: 'config', evidence: [] };
  if (stored) return { value: LEGACY_COLOR_MODE, source: 'legacy', evidence: [] };
  return (await detectColorMode({ root, css })) ?? { value: DEFAULT_COLOR_MODE, source: 'default', evidence: [] };
}

export function colorModeHint({ value, source, decidedBy }) {
  const reason = {
    flag: 'chosen with --color-mode',
    config: 'from werewolf.json',
    legacy: 'kept from the earlier Werewolf setup, which was dark; werewolf.json has no colorMode yet',
    default: 'the default for an app with no theme of its own',
    detected: decidedBy && `detected from ${decidedBy.path}:${decidedBy.line} (${decidedBy.signal})`,
  }[source];
  return `Color mode ${value}: ${reason}. Both light and dark tokens are installed. Change it with npx werewolf-ui theme --color-mode light|dark|system.`;
}
