import { WerewolfError } from '../errors.mjs';
import { checkNativeSpec } from './check.mjs';
import { resolveSpec } from './resolve.mjs';

export function createNativeGenerator(assets) {
  const specs = new Map();
  for (const item of assets.items ?? []) {
    if (item?.spec?.name) specs.set(item.spec.name, item.spec);
  }
  const bindingProperties = assets.bindingProperties ?? {};
  const tokens = assets.tokens ?? { defaults: {} };

  return {
    list({ platform } = {}) {
      if (platform !== 'ios' && platform !== 'android') {
        throw new WerewolfError('WW_ARGUMENT', 'platform must be ios or android.', { exitCode: 2 });
      }
      const listed = [];
      for (const spec of specs.values()) {
        const status = spec.native?.status?.[platform];
        if (typeof status === 'string' && status.length > 0) listed.push({ name: spec.name, status });
      }
      return listed;
    },
    resolve({ name } = {}) {
      const spec = specs.get(name);
      if (!spec) throw new WerewolfError('WW_COMPONENT', `Unknown component: ${name}.`, { exitCode: 2 });
      checkNativeSpec(spec, { bindingProperties, tokens });
      return resolveSpec(spec, { bindingProperties, tokens });
    },
  };
}
