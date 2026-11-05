import { validatedHandler } from '../result.mjs';
import { loadRemote, withWarnings } from '../remote-entries.mjs';

export function search(core, remote) {
  return validatedHandler('search', core, async (args, { signal } = {}) => {
    if (!remote) return core.search(args);
    const { entries, warnings } = await loadRemote(remote, signal);
    return withWarnings(core.search({ ...args, remote: entries }), warnings);
  });
}
