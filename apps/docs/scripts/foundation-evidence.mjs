// Capture the same token fixture before and after an approved foundation change.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { compile } from '@tailwindcss/node';
import { resolveTheme } from '../../../packages/tokens/src/resolve.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const arg = (name) => {
  const index = process.argv.indexOf(name);
  const value = process.argv[index + 1];
  if (index < 0 || !value || value.startsWith('--')) throw new Error(`Missing ${name} argument`);
  return value;
};
const alias = JSON.parse(await fs.readFile(path.join(root, 'tokens/alias.json'), 'utf8'));
const current = resolveTheme({ accent: '#111111', 'gray-tint': 0, 'radius-base': 'default' }, alias);
if (process.argv.includes('--snapshot')) {
  await fs.writeFile(arg('--snapshot'), JSON.stringify(current));
  process.exit(0);
}
const output = path.resolve(arg('--out'));
await fs.mkdir(output, { recursive: true });
const snapshots = [['before', JSON.parse(await fs.readFile(arg('--baseline'), 'utf8'))], ['after', current]];
const font = process.argv.includes('--font')
  ? `@font-face { font-family: Geist; font-style: normal; font-weight: 100 900; src: url(data:font/woff2;base64,${(await fs.readFile(arg('--font'))).toString('base64')}) format('woff2'); }`
  : '';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1120, height: 1000 }, deviceScaleFactor: 1 });
const captions = ['Page', 'Card surface', 'Raised surface', 'Glass surface', 'Colored banner', 'Image backdrop'];
const buttons = ['bg-background-page', 'bg-background-surface [--ring-offset-color:var(--color-background-surface)]',
  'bg-background-raised [--ring-offset-color:var(--color-background-raised)]', 'material-thick', 'bg-background-blue', 'image'];
const panel = (body) => `<div class="grid grid-cols-2 gap-xl">${['light', 'dark'].map((mode) => `<article data-theme="${mode}" class="rounded-container p-xl"><p class="text-sm font-medium mb-lg">${mode}</p>${body}</article>`).join('')}</div>`;
const band = '<div class="absolute inset-0 flex">' + ['red', 'blue', 'yellow', 'teal', 'purple', 'green', 'orange', 'accent'].map((color) => `<div class="grow bg-${color}"></div>`).join('') + '</div>';
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="180"><rect width="480" height="180" fill="${current.light['color-blue']}"/><circle cx="90" cy="100" r="110" fill="${current.light['color-yellow']}"/><path d="M0 160L170 25L350 180L480 45V180H0Z" fill="${current.light['color-purple']}"/></svg>`;
const image = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
const sections = {
  type: panel(`<div class="flex flex-col gap-md">${['heading-1', 'heading-2', 'heading-3', 'body', 'xs', 'sm', 'md', 'lg', 'xl'].map((step) => `<p class="text-${step}">${step}: Invite people to your workspace</p>`).join('')}</div>`),
  focus: panel(`<div class="flex flex-col gap-lg">${buttons.map((fill, i) => `<div class="relative rounded-container p-lg ${fill}">${fill === 'image' ? `<img src="${image}" alt="" class="absolute inset-0 size-full object-cover rounded-container"/>` : ''}<p class="relative text-xs mb-md">${captions[i]}</p><button class="relative focus-ring h-element-md rounded-element px-md bg-accent text-text-on-accent text-sm shadow-med">Save changes</button></div>`).join('')}</div>`),
  blur: panel(`<div class="flex flex-col gap-lg">${['thin', 'thick', 'refract'].map((level) => `<div class="relative overflow-hidden rounded-container p-xl">${band}<div class="relative material-${level} rounded-element p-lg"><p class="text-md font-medium">material-${level}</p><p class="text-sm">Invite people to your workspace</p></div></div>`).join('')}</div>`),
  shadows: `<article data-theme="light" class="p-xl rounded-container"><div class="grid grid-cols-3 gap-3xl p-2xl">${['low', 'med', 'high'].map((level) => `<div class="bg-background-raised rounded-container p-xl shadow-${level}"><p class="text-md font-medium">shadow-${level}</p><p class="text-sm mt-sm">Floating surface</p></div>`).join('')}</div></article>`,
};
const heading = (name, state) => `<header class="mb-xl"><p class="text-xs text-text-secondary">Werewolf foundations · ${state}</p><h1 class="text-heading-2">${name}</h1></header>`;
try {
  for (const [state, theme] of snapshots) {
    const themeFile = path.join(output, `${state}.css`);
    await fs.writeFile(themeFile, theme.tailwind);
    const body = Object.entries(sections).map(([name, content]) => `<section id="${name}" class="p-xl">${heading(name, state)}${content}</section>`).join('');
    const compiler = await compile(`@import "tailwindcss";\n@import "${themeFile}";`, { base: path.join(root, 'apps/docs'), onDependency() {} });
    const candidates = [...body.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(/\s+/));
    const css = compiler.build([...candidates, 'focus-visible:focus-ring', 'gloss-on-accent']);
    await page.setContent(`<html data-theme="light"><style>${font}${css}</style><body>${body}</body></html>`);
    await page.evaluate(() => document.fonts.ready);
    for (const name of Object.keys(sections)) await page.locator(`#${name}`).screenshot({ path: path.join(output, `${name}-${state}.png`) });
    await fs.rm(themeFile);
    if (state === 'after') {
      const target = page.locator('#focus [data-theme="light"] button').first();
      const computed = await target.evaluate((node) => {
        const style = getComputedStyle(node);
        return { shadow: style.boxShadow, elevation: style.getPropertyValue('--tw-shadow'), outline: style.outlineWidth, offset: style.outlineOffset };
      });
      assert.equal(computed.outline, '2px');
      assert.equal(computed.offset, '2px');
      assert.ok(computed.shadow.includes('2px'), 'offset gap is painted');
      assert.ok(computed.elevation.includes('16px'), 'elevation remains in the shadow slot');
      await page.emulateMedia({ forcedColors: 'active' });
      assert.equal(await target.evaluate((node) => getComputedStyle(node).boxShadow), 'none');
      assert.equal(await target.evaluate((node) => getComputedStyle(node).outlineStyle), 'solid');
      await page.emulateMedia({ forcedColors: 'none' });
    }
  }
} finally {
  await browser.close();
}
console.log(`Captured type, focus, blur and light shadows in ${output}`);
