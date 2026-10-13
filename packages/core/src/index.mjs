import { createLinter } from './lint/index.mjs';
import { loadAssets } from './assets.mjs';
import { createCatalog } from './catalog.mjs';
import { createThemeGenerator } from './theme.mjs';
import { createTokenBuilder } from './build-tokens.mjs';

export async function createCore({ dataUrl }) {
  const assets = await loadAssets(dataUrl);
  return { ...createCatalog(assets), lint: createLinter(assets), generateTheme: createThemeGenerator(assets), buildTokens: createTokenBuilder(assets),
    getInitAssets: () => structuredClone({ seed: assets.tokens.seed, rules: assets.rules }) };
}

export { resolveProjectPath } from './path-policy.mjs';
export { readProjectFiles } from './project-files.mjs';
export { applyFixes } from './lint/fix.mjs';
