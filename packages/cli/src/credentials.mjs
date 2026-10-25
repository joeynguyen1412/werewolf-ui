import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { WerewolfError } from '../../core/src/errors.mjs';

// Tokens saved by `npx werewolf-ui login`, one per registry namespace, outside every project so they are never
// committed. WEREWOLF_UI_CONFIG_DIR moves the folder (tests, shared machines).
export function credentialsPath({ env = process.env, platform = process.platform, home = os.homedir() } = {}) {
  if (env.WEREWOLF_UI_CONFIG_DIR) return path.join(env.WEREWOLF_UI_CONFIG_DIR, 'credentials.json');
  const base = platform === 'win32' ? env.APPDATA ?? path.join(home, 'AppData', 'Roaming') : env.XDG_CONFIG_HOME || path.join(home, '.config');
  return path.join(base, 'werewolf-ui', 'credentials.json');
}

const invalid = (file, cause) => new WerewolfError('WW_CREDENTIALS', `${file} is not a valid credentials file. Move it aside and run npx werewolf-ui login again.`, { cause });

export async function readCredentials(file) {
  let text;
  try { text = await fs.readFile(file, 'utf8'); }
  catch (cause) {
    if (cause.code === 'ENOENT') return {};
    throw new WerewolfError('WW_CREDENTIALS', `Cannot read ${file}: ${cause.message}`, { cause });
  }
  let data;
  try { data = JSON.parse(text); } catch (cause) { throw invalid(file, cause); }
  if (!data || data.schemaVersion !== 1 || !data.registries || typeof data.registries !== 'object' || Array.isArray(data.registries)) throw invalid(file);
  for (const entry of Object.values(data.registries)) {
    if (!entry || typeof entry.url !== 'string' || typeof entry.token !== 'string') throw invalid(file);
  }
  return data.registries;
}

/** Written beside the target and renamed over it, readable by the current user only. */
export async function writeCredentials(file, registries) {
  const directory = path.dirname(file);
  try {
    await fs.mkdir(directory, { recursive: true, mode: 0o700 });
    const staged = path.join(directory, `.credentials.${randomUUID()}.tmp`);
    try {
      await fs.writeFile(staged, JSON.stringify({ schemaVersion: 1, registries }, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
      await fs.rename(staged, file);
    } finally {
      await fs.rm(staged, { force: true });
    }
    if (process.platform !== 'win32') await fs.chmod(file, 0o600);
  } catch (cause) {
    throw new WerewolfError('WW_CREDENTIALS', `Cannot write ${file}: ${cause.message}`, { cause });
  }
}
