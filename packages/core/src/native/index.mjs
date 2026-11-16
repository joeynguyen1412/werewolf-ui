import { NATIVE_UNSUPPORTED, WerewolfError, nativeUnsupported } from '../errors.mjs';
import { checkNativeSpec } from './check.mjs';
import { emitKotlin } from './kotlin/emit.mjs';
import { publicType } from './mapping/naming.mjs';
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
    requires({ name } = {}) {
      const spec = specs.get(name);
      if (!spec) throw new WerewolfError('WW_COMPONENT', `Unknown component: ${name}.`, { exitCode: 2 });
      return [...(spec.native?.requires ?? [])];
    },
    runtime({ platform } = {}) {
      if (platform !== 'ios' && platform !== 'android') {
        throw new WerewolfError('WW_PLATFORM', 'Choose --platform ios or android.', { exitCode: 2 });
      }
      const files = assets.native?.[platform]?.runtime;
      if (!Array.isArray(files) || files.length === 0) {
        throw new WerewolfError('WW_ASSETS', `The packaged catalog has no ${platform} runtime.`, { exitCode: 1 });
      }
      return files.map(file => ({ path: file.path, content: file.content }));
    },
    source({ name, platform } = {}) {
      if (platform !== 'ios' && platform !== 'android') {
        throw new WerewolfError('WW_PLATFORM', 'Choose --platform ios or android.', { exitCode: 2 });
      }
      const spec = specs.get(name);
      if (!spec) throw new WerewolfError('WW_COMPONENT', `Unknown component: ${name}.`, { exitCode: 2 });
      const status = spec.native?.status?.[platform];
      if (typeof status !== 'string' || status.length === 0) {
        throw nativeUnsupported({ name, platform, status: status ?? 'none', deferred: spec.native?.deferred ?? {} });
      }
      const extension = platform === 'ios' ? '.swift' : '.kt';
      const path = `${platform}/${publicType(name)}${extension}`;
      const file = assets.native?.[platform]?.components?.find(item => item.path === path);
      if (!file) throw new WerewolfError('WW_ASSETS', `The packaged catalog has no ${platform} source for ${name}.`, { exitCode: 1 });
      return { path: file.path, content: file.content };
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
      const ir = this.resolve({ name });
      const emitted = emitKotlin(ir, { version: assets.dataVersion });
      return {
        files: [{ path: emitted.path, content: emitted.content }],
        warnings: emitted.warnings,
        deferred: ir.deferred,
      };
    },
  };
}
