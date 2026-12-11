import { createHash } from 'node:crypto';
import { WerewolfError } from '../../core/src/errors.mjs';
import { validateRelativePath } from '../../core/src/path-policy.mjs';
import { readPlanFile } from './write-plan.mjs';

export const MANAGED_PATH = '.werewolf/managed.json';
export const hashBytes = bytes => createHash('sha256').update(bytes).digest('hex');

const HASH = /^[a-f0-9]{64}$/;
const PLATFORMS = ['web', 'ios', 'android'];

function validRecord(value) {
  if (typeof value === 'string') return HASH.test(value);
  return !!value && typeof value === 'object' && !Array.isArray(value) && HASH.test(value.hash) && PLATFORMS.includes(value.platform)
    && Object.keys(value).length === 2;
}

export function hashOf(value) {
  return typeof value === 'string' ? value : value.hash;
}

export async function readManagedFiles(root) {
  const before = await readPlanFile(root, MANAGED_PATH);
  if (before === null) return { before, hashes: {}, hooks: {} };
  try {
    const ledger = JSON.parse(before.toString('utf8'));
    if (!ledger || ledger.schemaVersion !== 1 || Object.keys(ledger).some(key => !['schemaVersion', 'files', 'hooks'].includes(key))
      || !ledger.files || typeof ledger.files !== 'object' || Array.isArray(ledger.files)) throw new Error('Expected schemaVersion 1 and a file hash map.');
    for (const [file, value] of Object.entries(ledger.files)) {
      validateRelativePath(file);
      if (!validRecord(value)) throw new Error('Expected SHA-256 hashes.');
    }
    const hooks = {};
    if (ledger.hooks !== undefined) {
      if (!ledger.hooks || typeof ledger.hooks !== 'object' || Array.isArray(ledger.hooks)) throw new Error('Expected a hooks object.');
      for (const [file, entry] of Object.entries(ledger.hooks)) {
        validateRelativePath(file);
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) throw new Error('Expected hook entry objects.');
        hooks[file] = entry;
      }
    }
    return { before, hashes: ledger.files, hooks };
  } catch (cause) {
    throw new WerewolfError('WW_CONFLICT', `${MANAGED_PATH} is invalid. Restore the recorded managed-file hashes or move the file aside and review existing outputs before initializing.`, { cause });
  }
}

export function managedConflict(file, hashes) {
  const recorded = hashes[file.path];
  if (file.before === null || file.before.equals(file.after) || (recorded && hashOf(recorded) === hashBytes(file.before))) return [];
  return [{ path: file.path, message: 'Existing content is not the last managed version. Preserve or move your edits aside before running npx werewolf-ui init again.' }];
}

function ledgerRecord(file, previous) {
  const hash = hashBytes(file.after);
  const platform = file.platform ?? (previous && typeof previous === 'object' ? previous.platform : undefined);
  return platform ? { hash, platform } : hash;
}

export function managedLedger(ledger, generated, hooks = ledger.hooks ?? {}) {
  const hashes = { ...ledger.hashes };
  for (const file of generated) hashes[file.path] = ledgerRecord(file, hashes[file.path]);
  const sorted = Object.fromEntries(Object.entries(hashes).sort(([left], [right]) => left.localeCompare(right)));
  const sortedHooks = Object.fromEntries(Object.entries(hooks).sort(([left], [right]) => left.localeCompare(right)));
  const payload = Object.keys(sortedHooks).length
    ? { schemaVersion: 1, files: sorted, hooks: sortedHooks }
    : { schemaVersion: 1, files: sorted };
  return { path: MANAGED_PATH, before: ledger.before, after: Buffer.from(JSON.stringify(payload, null, 2) + '\n'), ownership: 'user-managed-block' };
}
