import { validatedHandler } from '../result.mjs';
import { loadRemote, withWarnings } from '../remote-entries.mjs';

export function listComponents(core, remote) {
  return validatedHandler('list_components', core, async (args, { signal } = {}) => {
    if (!remote) return core.listComponents(args);
    const { entries, warnings } = await loadRemote(remote, signal);
    return withWarnings(core.listComponents({ ...args, remote: entries }), warnings);
  });
}
