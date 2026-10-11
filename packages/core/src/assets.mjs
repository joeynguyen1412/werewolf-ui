import fs from 'node:fs/promises';
import { WerewolfError } from './errors.mjs';
import { validateAssets } from './validate-assets.mjs';

export async function loadAssets(dataUrl) {
  try {
    return validateAssets(JSON.parse(await fs.readFile(dataUrl, 'utf8')));
  } catch (cause) {
    if (cause instanceof WerewolfError) throw cause;
    throw new WerewolfError('WW_ASSETS', 'Cannot read the packaged catalog manifest.', { cause });
  }
}
