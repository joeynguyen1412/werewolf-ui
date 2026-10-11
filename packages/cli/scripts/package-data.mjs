import { loadAssets } from '../../core/src/assets.mjs';
import { WerewolfError } from '../../core/src/errors.mjs';

export async function readPackageData({ dataUrl, version }) {
  const manifest = await loadAssets(dataUrl);
  if (manifest.dataVersion !== version) {
    throw new WerewolfError('WW_ASSETS', 'Catalog version differs from the CLI package. Run npm run build:cli to regenerate it.');
  }
  return manifest;
}
