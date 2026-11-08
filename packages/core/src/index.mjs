import { createLinter } from './lint/index.mjs';
import { loadAssets } from './assets.mjs';
import { createCatalog } from './catalog.mjs';
import { createThemeGenerator } from './theme.mjs';
import { createTokenBuilder, createTokenRenderer } from './build-tokens.mjs';
import { createNativeGenerator } from './native/index.mjs';

export async function createCore({ dataUrl }) {
  const assets = await loadAssets(dataUrl);
  return { ...createCatalog(assets), lint: createLinter(assets), generateTheme: createThemeGenerator(assets), buildTokens: createTokenBuilder(assets), renderTokens: createTokenRenderer(assets),
    getInitAssets: () => structuredClone({ seed: assets.tokens.seed, skill: assets.skill }),
    native: createNativeGenerator(assets) };
}

export { resolveProjectPath } from './path-policy.mjs';
export { readProjectFiles } from './project-files.mjs';
export { applyFixes } from './lint/fix.mjs';
export { resolveBindings } from './spec/resolve.mjs';
