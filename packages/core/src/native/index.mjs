import { NATIVE_UNSUPPORTED, WerewolfError } from '../errors.mjs';
import { checkNativeSpec } from './check.mjs';
import { emitKotlin } from './kotlin/emit.mjs';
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
    generate({ name, platform } = {}) {
      if (platform !== 'ios' && platform !== 'android') {
        throw new WerewolfError('WW_ARGUMENT', 'platform must be ios or android.', { exitCode: 2 });
      }
      const spec = specs.get(name);
      if (!spec) throw new WerewolfError('WW_COMPONENT', `Unknown component: ${name}.`, { exitCode: 2 });
      if (platform === 'ios') {
        throw new WerewolfError(NATIVE_UNSUPPORTED, 'iOS emission is not implemented yet.', {
          exitCode: 2,
          details: { platform, name },
        });
      }
      const ir = resolveSpec(spec, { bindingProperties, tokens });
      const emitted = emitKotlin({ spec, ir, tokens, version: assets.dataVersion });
      return {
        files: [{ path: emitted.path, content: emitted.content }],
        warnings: emitted.warnings,
        deferred: ir.deferred,
      };
    },
  };
}
