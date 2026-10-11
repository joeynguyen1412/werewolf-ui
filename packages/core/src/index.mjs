import { loadAssets } from './assets.mjs';
import { createCatalog } from './catalog.mjs';

export async function createCore({ dataUrl }) {
  return createCatalog(await loadAssets(dataUrl));
}
