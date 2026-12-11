import { WerewolfError } from '../../../core/src/errors.mjs';
import { entriesForPlatform, remoteFingerprint } from '../../../core/src/registry-index.mjs';
import { validatedHandler } from '../result.mjs';
import { loadRemote, withWarnings } from '../remote-entries.mjs';

export function nativeNames(core, platform) {
  if (platform !== 'ios' && platform !== 'android') return null;
  return new Set(core.native.list({ platform }).map(item => item.name));
}

export function collectPages(load) {
  const items = [];
  let cursor;
  let dataVersion;
  do {
    const page = load(cursor);
    items.push(...page.items);
    dataVersion = page.dataVersion;
    cursor = page.nextCursor;
  } while (cursor);
  return { items, dataVersion };
}

export function pageFiltered(records, { cursor, limit = 10, filters, dataVersion }) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new WerewolfError('WW_ARGUMENT', 'limit must be an integer from 1 to 100.', { exitCode: 2 });
  }
  const signature = JSON.stringify(filters);
  let offset = 0;
  if (cursor !== undefined) {
    try {
      const decoded = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
      if (decoded.dataVersion !== dataVersion || decoded.filters !== signature ||
          !Number.isInteger(decoded.offset) || decoded.offset < 0 || decoded.offset >= records.length) throw new Error('Invalid cursor');
      offset = decoded.offset;
    } catch (cause) {
      throw new WerewolfError('WW_CURSOR', 'Cursor is invalid, stale or belongs to different filters.', { cause, exitCode: 2 });
    }
  }
  const next = offset + limit;
  return {
    dataVersion,
    items: records.slice(offset, next),
    nextCursor: next < records.length
      ? Buffer.from(JSON.stringify({ dataVersion, filters: signature, offset: next })).toString('base64url') : null,
  };
}

export function resolvedPlatform(platform) {
  return platform === 'ios' || platform === 'android' ? platform : 'web';
}

export function listComponents(core, remote) {
  return validatedHandler('list_components', core, async (args, { signal } = {}) => {
    const { platform, ...rest } = args;
    const resolved = resolvedPlatform(platform);
    const names = nativeNames(core, resolved);
    const loaded = remote ? await loadRemote(remote, signal) : { entries: [], warnings: [] };
    const { warnings } = loaded;
    const entries = entriesForPlatform(loaded.entries, resolved);
    const { items, dataVersion } = collectPages(cursor => core.listComponents({
      category: rest.category, status: rest.status, remote: entries, cursor, limit: 50,
    }));
    const kept = names ? items.filter(item => item.namespace || names.has(item.name)) : items;
    return withWarnings(pageFiltered(kept, {
      cursor: rest.cursor,
      limit: rest.limit,
      dataVersion,
      filters: {
        operation: 'list',
        ...(rest.category !== undefined ? { category: rest.category } : {}),
        ...(rest.status !== undefined ? { status: rest.status } : {}),
        ...(entries.length === 0 ? {} : { remote: remoteFingerprint(entries) }),
        platform: resolved,
      },
    }), warnings);
  });
}
