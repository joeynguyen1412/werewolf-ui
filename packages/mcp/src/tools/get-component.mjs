import { validatedHandler } from '../result.mjs';
import { WerewolfError } from '../../../core/src/errors.mjs';
import { entriesForPlatform } from '../../../core/src/registry-index.mjs';
import { loadRemote, withWarnings } from '../remote-entries.mjs';

// @<namespace>/<entry> names a remote index entry; the built-in namespace stays with the bundled catalog.
const REMOTE_NAME = /^(@[a-z0-9][a-z0-9._-]*)\/(.+)$/;

function destinations(files) {
  return files.map(file => ({ sourcePath: file.path, target: file.target ?? file.path
    .replace(/^registry\/werewolf\/ui\//, 'components/ui/')
    .replace(/^registry\/werewolf\/(lib|hooks)\//, '$1/') }));
}

/** Metadata, usage and how to install a remote entry. The source arrives only through npx werewolf-ui add, with a key. */
async function remoteEntry(core, remote, name, platform = 'web', signal) {
  const unknown = suggestions => Object.assign(new WerewolfError('WW_COMPONENT', `Unknown component: ${name}.`, { exitCode: 2 }), { suggestions });
  if (!remote) throw unknown([]);
  const { entries, warnings } = await loadRemote(remote, signal);
  const match = entries.find(candidate => candidate.name === name);
  if (!match) {
    const [, namespace, short] = REMOTE_NAME.exec(name);
    const same = entries.filter(candidate => candidate.namespace === namespace);
    const close = same.filter(candidate => { const other = candidate.name.slice(namespace.length + 1); return other.includes(short) || short.includes(other); });
    throw unknown((close.length ? close : same).slice(0, 3).map(candidate => candidate.name));
  }
  const [entry] = entriesForPlatform([match], platform);
  if (!entry) throw new WerewolfError('WW_ARGUMENT', `${name} is unavailable on ${platform}.`, { exitCode: 2 });
  const platformFlag = platform === 'web' ? '' : ` --platform ${platform}`;
  const key = await remote.keyStatus(entry.namespace, entry.source.registry);
  return withWarnings({ ...entry, installCommand: `npx werewolf-ui add ${entry.namespace}/${entry.item}${platformFlag}`,
    keyAvailable: key.keyAvailable, signIn: key.signIn, dataVersion: core.dataVersion }, warnings);
}

function nativeView(core, component, platform) {
  const block = component.spec?.native ?? {};
  const native = { status: block.status ?? {}, deferred: block.deferred ?? {}, dataVersion: core.dataVersion };
  if (platform === 'ios' || platform === 'android') native.source = core.native.source({ name: component.name, platform });
  return native;
}

export function getComponent(core, remote) {
  return validatedHandler('get_component', core, async (args, { signal } = {}) => {
    const remoteName = REMOTE_NAME.exec(args.name);
    if (remoteName && remoteName[1] !== '@werewolf') {
      return remoteEntry(core, remote, args.name, args.platform, signal);
    }
    try {
      const component = await core.getComponent({ name: args.name });
      const { files, ...rest } = component;
      const platformFlag = args.platform === 'ios' || args.platform === 'android' ? ` --platform ${args.platform}` : '';
      return {
        ...rest,
        ...(args.includeSource ? { files } : {}),
        installCommand: `npx werewolf-ui add ${args.name}${platformFlag}`,
        destinations: destinations(files),
        native: nativeView(core, component, args.platform),
      };
    } catch (error) {
      if (error.code !== 'WW_COMPONENT') throw error;
      const matches = await core.search({ query: args.name, kind: 'component', limit: 3 });
      const fallback = matches.items.length ? matches.items : (await core.listComponents({ limit: 3 })).items;
      error.suggestions = fallback.map(item => item.name);
      throw error;
    }
  });
}
