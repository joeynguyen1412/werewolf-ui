export const COLOR_MODES = ['light', 'dark', 'system'];

const THEME = { dark: '[data-theme="dark"]', light: '[data-theme="light"]' };
const SYSTEM_DARK = '@media (prefers-color-scheme: dark)';
const SYSTEM_DARK_ROOT = ':root:not([data-theme="light"])';

export function assertColorMode(colorMode) {
  if (!COLOR_MODES.includes(colorMode)) throw new Error(`colorMode must be ${COLOR_MODES.join(', ')}; got ${JSON.stringify(colorMode)}`);
  return colorMode;
}

/** The mode whose values sit on :root before any data-theme or media query applies. */
export const rootMode = (colorMode) => (assertColorMode(colorMode) === 'dark' ? 'dark' : 'light');

/** Selector for one mode's own file (web/<mode>.css): the root mode also claims :root. */
export const modeSelector = (colorMode, mode) => (rootMode(colorMode) === mode ? `:root, ${THEME[mode]}` : THEME[mode]);

/**
 * The mode blocks of a stylesheet, in cascade order. `render(selector, mode, indent)` returns one block.
 * system puts light on :root and switches to dark under prefers-color-scheme unless the root sets data-theme="light".
 */
export function modeBlocks(colorMode, render) {
  const root = rootMode(colorMode);
  const other = root === 'dark' ? 'light' : 'dark';
  const blocks = [render(`:root, ${THEME[root]}`, root, '')];
  if (colorMode === 'system') blocks.push(`${SYSTEM_DARK} {\n${render(SYSTEM_DARK_ROOT, 'dark', '  ')}\n}`);
  blocks.push(render(THEME[other], other, ''));
  return blocks;
}

/** The extra block web/dark.css carries in system mode, so it follows the OS like the combined file. */
export const systemDarkBlock = (colorMode, render) =>
  colorMode === 'system' ? `${SYSTEM_DARK} {\n${render(SYSTEM_DARK_ROOT, 'dark', '  ')}\n}` : null;

export const colorModeNote = (colorMode) => {
  const root = rootMode(colorMode);
  const other = root === 'dark' ? 'light' : 'dark';
  const start = colorMode === 'system' ? 'Color mode: system (light, dark when the OS prefers dark)' : `Color mode: ${colorMode}`;
  return `${start}. Both modes are included; data-theme="${other}" on any element switches that subtree.`;
};
