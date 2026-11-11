import { REMOTE_KINDS, remoteFingerprint } from '../../../core/src/registry-index.mjs';
import { validatedHandler } from '../result.mjs';
import { loadRemote, withWarnings } from '../remote-entries.mjs';
import { collectPages, nativeNames, pageFiltered, resolvedPlatform } from './list-components.mjs';

const remoteKinds = new Set(REMOTE_KINDS);

function keepSearch(item, names) {
  if (item.namespace || remoteKinds.has(item.kind)) return false;
  if (item.kind === 'component') return names.has(item.name);
  return true;
}

export function search(core, remote) {
  return validatedHandler('search', core, async (args, { signal } = {}) => {
    const { platform, ...rest } = args;
    const resolved = resolvedPlatform(platform);
    const names = nativeNames(core, resolved);
    const { entries, warnings } = remote ? await loadRemote(remote, signal) : { entries: [], warnings: [] };
    const { items, dataVersion } = collectPages(cursor => core.search({
      query: rest.query, kind: rest.kind, remote: entries, cursor, limit: 50,
    }));
    const kept = names ? items.filter(item => keepSearch(item, names)) : items;
    return withWarnings(pageFiltered(kept, {
      cursor: rest.cursor,
      limit: rest.limit,
      dataVersion,
      filters: {
        operation: 'search',
        query: rest.query.trim().toLowerCase(),
        kind: rest.kind ?? 'all',
        ...(names || entries.length === 0 ? {} : { remote: remoteFingerprint(entries) }),
        platform: resolved,
      },
    }), warnings);
  });
}
