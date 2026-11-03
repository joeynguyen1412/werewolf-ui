import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { consumer } from './helpers/consumer.mjs';
import { detectProject } from '../src/project.mjs';

test('ambiguous lockfiles require an explicit package-manager choice', async t => {
  const app = await consumer(t, { framework: 'vite' });
  await app.write('pnpm-lock.yaml', 'lockfileVersion: 9\n');
  await assert.rejects(detectProject({ cwd: app.root, overrides: {} }), { code: 'WW_PROJECT_AMBIGUOUS', exitCode: 2 });
  assert.equal((await detectProject({ cwd: app.root, overrides: { packageManager: 'npm' } })).packageManager, 'npm');
});

test('a project missing react, tailwindcss and the alias reports all three together', async t => {
  const app = await consumer(t);
  const manifest = JSON.parse(await app.read('package.json'));
  delete manifest.dependencies.react;
  delete manifest.dependencies.tailwindcss;
  await app.write('package.json', manifest);
  await fs.rm(path.join(app.root, 'tsconfig.json'));
  await assert.rejects(detectProject({ cwd: app.root }), error => {
    assert.equal(error.code, 'WW_PROJECT_REQUIREMENTS');
    assert.equal(error.exitCode, 2);
    assert.deepEqual(error.details.failures.map(failure => failure.code), ['WW_PROJECT_VERSION', 'WW_PROJECT_VERSION', 'WW_PROJECT_ALIAS']);
    assert.match(error.message, /^3 project requirements are not met/);
    assert.match(error.message, /Declare react version 19/);
    assert.match(error.message, /Declare tailwindcss version 4/);
    assert.match(error.message, /No compiler import aliases found/);
    return true;
  });
});

test('independent failures are collected while checks that need a failed input are skipped', async t => {
  const app = await consumer(t);
  await app.write('pnpm-lock.yaml', 'lockfileVersion: 9\n');
  await app.write('werewolf.json', { schemaVersion: 2 });
  const manifest = JSON.parse(await app.read('package.json'));
  manifest.dependencies.react = '^18.0.0';
  await app.write('package.json', manifest);
  await assert.rejects(detectProject({ cwd: app.root }, { nodeVersion: '18.20.0' }), error => {
    assert.equal(error.code, 'WW_PROJECT_REQUIREMENTS');
    assert.deepEqual(error.details.failures.map(failure => failure.code), ['WW_PROJECT_VERSION', 'WW_PROJECT_CONFIG', 'WW_PROJECT_VERSION']);
    assert.match(error.details.failures[0].message, /Node\.js 20/);
    assert.match(error.details.failures[1].message, /schemaVersion/);
    return true;
  });
  await app.write('werewolf.json', { schemaVersion: 1 });
  await assert.rejects(detectProject({ cwd: app.root }), error => {
    assert.deepEqual(error.details.failures.map(failure => failure.code), ['WW_PROJECT_AMBIGUOUS', 'WW_PROJECT_VERSION']);
    return true;
  });
});

test('a single unmet requirement keeps its own code', async t => {
  const app = await consumer(t);
  await assert.rejects(detectProject({ cwd: path.join(app.root, 'missing') }, { nodeVersion: '20.0.0' }), { code: 'WW_PROJECT_ROOT', exitCode: 2 });
  await assert.rejects(detectProject({ cwd: path.join(app.root, 'missing') }, { nodeVersion: '18.0.0' }), error => {
    assert.deepEqual(error.details.failures.map(failure => failure.code), ['WW_PROJECT_VERSION', 'WW_PROJECT_ROOT']);
    return true;
  });
});

for (const framework of ['vite', 'next']) {
  test(`${framework} resolves compatible declared versions and compiler aliases`, async t => {
    const app = await consumer(t, { framework });
    const project = await detectProject({ cwd: app.root });
    assert.equal(project.root, await fs.realpath(app.root));
    assert.equal(project.framework, framework);
    assert.equal(project.reactVersion, '^19.0.0');
    assert.equal(project.tailwindVersion, '^4.0.0');
    assert.equal(project.config.schemaVersion, 1);
    assert.equal(project.config.css, framework === 'next' ? 'app/globals.css' : 'src/index.css');
    assert.equal(project.paths.seed, path.join(project.root, 'tokens/seed.json'));
    assert.equal(project.paths.output, path.join(project.root, 'styles/werewolf.css'));
    assert.deepEqual(project.config.aliases, { ui: '@/components/ui', lib: '@/lib', hooks: '@/hooks' });
    assert.equal(project.paths.directories.ui, path.join(project.root, 'src/components/ui'));
  });
}

test('next src app layout and competing CSS candidates require explicit selection', async t => {
  const app = await consumer(t, { framework: 'next' });
  await app.write('src/app/globals.css', '@import "tailwindcss";\n');
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PROJECT_AMBIGUOUS' });
  assert.equal((await detectProject({ cwd: app.root, overrides: { css: 'src/app/globals.css' } })).config.css, 'src/app/globals.css');
  await fs.rm(path.join(app.root, 'app/globals.css'));
  assert.equal((await detectProject({ cwd: app.root })).config.css, 'src/app/globals.css');
});

for (const [name, version] of [['react', '^18.0.0'], ['react', '*'], ['react', '>=19'], ['react', '18 || 19'], ['react', 'workspace:*'], ['react', '^19.0.0-beta.1'], ['tailwindcss', '^3.0.0'], ['tailwindcss', 'latest']]) {
  test(`incompatible or unproven ${name} range ${version} reports remediation`, async t => {
    const app = await consumer(t);
    const manifest = JSON.parse(await app.read('package.json'));
    manifest.dependencies[name] = version;
    await app.write('package.json', manifest);
    await assert.rejects(detectProject({ cwd: app.root }), error => {
      assert.equal(error.code, 'WW_PROJECT_VERSION');
      assert.equal(error.exitCode, 2);
      assert.match(error.message, new RegExp(name));
      return true;
    });
  });
}

for (const range of ['19', '~19.1.0', '>=19.0.0 <20', '19.0.0 || 19.2.0']) {
  test(`compatible range ${range} is recognized`, async t => {
    const app = await consumer(t);
    const manifest = JSON.parse(await app.read('package.json'));
    manifest.dependencies.react = range;
    await app.write('package.json', manifest);
    assert.equal((await detectProject({ cwd: app.root })).reactVersion, range);
  });
}

test('installed metadata takes precedence and incompatible installed versions fail', async t => {
  const app = await consumer(t);
  const manifest = JSON.parse(await app.read('package.json'));
  manifest.dependencies.react = '*';
  await app.write('package.json', manifest);
  await app.write('node_modules/react/package.json', { name: 'react', version: '19.2.0' });
  assert.equal((await detectProject({ cwd: app.root })).reactVersion, '19.2.0');
  await app.write('node_modules/tailwindcss/package.json', { name: 'tailwindcss', version: '3.4.0' });
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PROJECT_VERSION' });
  await app.write('node_modules/tailwindcss/package.json', '{broken');
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PROJECT_CONFIG' });
});

test('Node below 20 is rejected without touching consumer files', async t => {
  const app = await consumer(t);
  await assert.rejects(detectProject({ cwd: app.root }, { nodeVersion: '18.20.0' }), { code: 'WW_PROJECT_VERSION' });
});

test('wrong root and workspace root are not searched for a convenient app', async t => {
  const app = await consumer(t);
  await assert.rejects(detectProject({ cwd: path.join(app.root, 'src') }), { code: 'WW_PROJECT_ROOT' });
  const manifest = JSON.parse(await app.read('package.json'));
  manifest.workspaces = ['apps/*'];
  await app.write('package.json', manifest);
  await app.write('apps/one/package.json', { dependencies: { react: '19', tailwindcss: '4' } });
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PROJECT_AMBIGUOUS' });
});

test('a React app without next or vite resolves as framework react', async t => {
  const app = await consumer(t, { framework: 'react' });
  const project = await detectProject({ cwd: app.root });
  assert.equal(project.framework, 'react');
  assert.equal(project.config.framework, 'react');
  assert.equal(project.config.css, 'src/index.css');
  assert.equal(project.config.directories.ui, 'src/components/ui');
});

test('framework react finds other common stylesheets and accepts an explicit one', async t => {
  const app = await consumer(t, { framework: 'react' });
  await fs.rm(path.join(app.root, 'src/index.css'));
  await app.write('app/app.css', '@import "tailwindcss";\n');
  assert.equal((await detectProject({ cwd: app.root })).config.css, 'app/app.css');
  await fs.rm(path.join(app.root, 'app/app.css'));
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PROJECT_CONFIG', message: /--css/ });
  await app.write('styles/main.css', '@import "tailwindcss";\n');
  assert.equal((await detectProject({ cwd: app.root, overrides: { css: 'styles/main.css' } })).config.css, 'styles/main.css');
});

test('framework react still requires React 19 and Tailwind 4', async t => {
  const app = await consumer(t, { framework: 'react' });
  const manifest = JSON.parse(await app.read('package.json'));
  delete manifest.dependencies.react;
  await app.write('package.json', manifest);
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PROJECT_VERSION' });
});

test('a stored framework must match the detected one', async t => {
  const app = await consumer(t, { framework: 'next' });
  await app.write('werewolf.json', { schemaVersion: 1, framework: 'react' });
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PROJECT_CONFIG' });
  const plain = await consumer(t, { framework: 'react' });
  await plain.write('werewolf.json', { schemaVersion: 1, framework: 'react' });
  assert.equal((await detectProject({ cwd: plain.root })).framework, 'react');
});

test('framework and CSS detection fail closed', async t => {
  const app = await consumer(t);
  await fs.rm(path.join(app.root, 'src/index.css'));
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PROJECT_CONFIG' });
  await app.write('src/index.css', '');
  const manifest = JSON.parse(await app.read('package.json'));
  manifest.dependencies.next = '15';
  await app.write('package.json', manifest);
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PROJECT_AMBIGUOUS' });
});

test('missing compiler aliases fail without modifying the compiler config', async t => {
  const app = await consumer(t);
  await app.write('tsconfig.json', { compilerOptions: {} });
  const before = await app.read('tsconfig.json');
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PROJECT_ALIAS' });
  assert.equal(await app.read('tsconfig.json'), before);
});

test('compiler JSON comments, trailing commas and referenced app configs are recognized', async t => {
  const app = await consumer(t);
  await app.write('tsconfig.json', { files: [], references: [{ path: './tsconfig.app.json' }] });
  await app.write('tsconfig.app.json', '{ // app aliases\n "compilerOptions": {"baseUrl":".","paths":{"~/*":["src/*"],},},}');
  const project = await detectProject({ cwd: app.root });
  assert.deepEqual(project.config.aliases, { ui: '~/components/ui', lib: '~/lib', hooks: '~/hooks' });
});

test('relative compiler extends preserves the base config origin', async t => {
  const app = await consumer(t);
  await app.write('config/base.json', { compilerOptions: { baseUrl: '..', paths: { '@/*': ['src/*'] } } });
  await app.write('tsconfig.json', { extends: './config/base.json' });
  assert.equal((await detectProject({ cwd: app.root })).config.directories.ui, 'src/components/ui');
});

test('consumer config maps explicit aliases and directories, with override precedence', async t => {
  const app = await consumer(t);
  await app.write('custom.css', '@import "tailwindcss";');
  await app.write('werewolf.json', { schemaVersion: 1, framework: 'vite', packageManager: 'npm', css: 'custom.css',
    seed: 'theme/seed.json', output: 'theme/output.css', aliases: { ui: '@/widgets', lib: '@/helpers', hooks: '@/effects' },
    directories: { ui: 'src/widgets', lib: 'src/helpers', hooks: 'src/effects' } });
  const project = await detectProject({ cwd: app.root, overrides: { output: 'theme/overridden.css' } });
  assert.equal(project.config.css, 'custom.css');
  assert.equal(project.config.output, 'theme/overridden.css');
  assert.equal(project.paths.directories.ui, path.join(project.root, 'src/widgets'));
});

test('compatible existing registry mappings supply initial paths', async t => {
  const app = await consumer(t);
  await app.write('components.json', { tsx: true, tailwind: { css: 'src/index.css', config: '', cssVariables: true, prefix: '' },
    aliases: { components: '@/components', ui: '@/widgets', utils: '@/lib/utils', lib: '@/lib', hooks: '@/hooks' } });
  const project = await detectProject({ cwd: app.root });
  assert.equal(project.config.aliases.ui, '@/widgets');
  assert.equal(project.config.directories.ui, 'src/widgets');
});

for (const config of [{ schemaVersion: 2 }, { surprise: true }, { directories: { ui: '../outside' } },
  { output: '/outside.css' }, { aliases: { ui: 'unmapped/ui' } }, { aliases: { ui: '@/widgets' }, directories: { ui: 'src/other' } },
  { framework: 'next' }, { packageManager: 'other' }, { aliases: { typo: '@/lib' } }]) {
  test(`invalid consumer config fails closed: ${JSON.stringify(config)}`, async t => {
    const app = await consumer(t);
    await app.write('werewolf.json', { schemaVersion: 1, ...config });
    await assert.rejects(detectProject({ cwd: app.root }));
  });
}

test('config and compiler symlink escapes are rejected before reads', async t => {
  const app = await consumer(t);
  const outside = await consumer(t);
  await outside.write('werewolf.json', { schemaVersion: 1 });
  await fs.symlink(path.join(outside.root, 'werewolf.json'), path.join(app.root, 'werewolf.json'));
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PATH' });
});

test('CSS is a file and destination roles cannot collide', async t => {
  const app = await consumer(t);
  await app.write('werewolf.json', { schemaVersion: 1, output: 'src/index.css' });
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PROJECT_CONFIG' });
  await app.write('werewolf.json', { schemaVersion: 1, css: 'src' });
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PROJECT_CONFIG' });
  await app.write('werewolf.json', { schemaVersion: 1 });
  await app.write('src/lib', 'a file cannot be an install directory');
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PROJECT_CONFIG' });
});

test('malformed compiler values return a structured diagnostic', async t => {
  const app = await consumer(t);
  await app.write('tsconfig.json', { compilerOptions: { baseUrl: 123, paths: { '@/*': ['src/*'] } } });
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PROJECT_ALIAS', exitCode: 2 });
});

test('compiler config cycles and escaping alias targets fail closed', async t => {
  const app = await consumer(t);
  await app.write('tsconfig.json', { extends: './base.json' });
  await app.write('base.json', { extends: './tsconfig.json' });
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PROJECT_ALIAS' });
  await app.write('tsconfig.json', { compilerOptions: { paths: { '@/*': ['../outside/*'] } } });
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PATH' });
});

test('unknown registry fields and incompatible styling are not silently discarded', async t => {
  const app = await consumer(t);
  for (const config of [{ unknown: true }, { tailwind: { prefix: 'custom-' } }, { tailwind: { cssVariables: false } }]) {
    await app.write('components.json', config);
    await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PROJECT_CONFIG' });
  }
});

for (const [lockfile, manager] of [['pnpm-lock.yaml', 'pnpm'], ['yarn.lock', 'yarn'], ['bun.lock', 'bun'], ['bun.lockb', 'bun'], ['npm-shrinkwrap.json', 'npm']]) {
  test(`${lockfile} selects ${manager}`, async t => {
    const app = await consumer(t);
    await fs.rm(path.join(app.root, 'package-lock.json'));
    await app.write(lockfile, '');
    assert.equal((await detectProject({ cwd: app.root })).packageManager, manager);
  });
}

test('missing lockfile and conflicting declared package manager require a choice', async t => {
  const app = await consumer(t);
  await fs.rm(path.join(app.root, 'package-lock.json'));
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PROJECT_CONFIG' });
  assert.equal((await detectProject({ cwd: app.root, overrides: { packageManager: 'bun' } })).packageManager, 'bun');
  const manifest = JSON.parse(await app.read('package.json'));
  manifest.packageManager = 'pnpm@10.0.0';
  await app.write('package.json', manifest);
  assert.equal((await detectProject({ cwd: app.root })).packageManager, 'pnpm');
  await app.write('package-lock.json', '{}');
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PROJECT_AMBIGUOUS' });
});

test('an output symlink cannot alias the app CSS input', async t => {
  const app = await consumer(t);
  await fs.symlink(path.join(app.root, 'src/index.css'), path.join(app.root, 'generated.css'));
  await app.write('werewolf.json', { schemaVersion: 1, output: 'generated.css' });
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PROJECT_CONFIG' });
});

test('read-only detection skips package-manager resolution but keeps a stored choice', async t => {
  const app = await consumer(t);
  await fs.rm(path.join(app.root, 'package-lock.json'));
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PROJECT_CONFIG' });
  const readOnly = await detectProject({ cwd: app.root, requirePackageManager: false });
  assert.equal(readOnly.packageManager, null);
  assert.equal(readOnly.config.packageManager, null);
  assert.equal((await detectProject({ cwd: app.root, overrides: { packageManager: 'pnpm' }, requirePackageManager: false })).packageManager, 'pnpm');
  await assert.rejects(detectProject({ cwd: app.root, overrides: { packageManager: 'other' }, requirePackageManager: false }), { code: 'WW_PROJECT_CONFIG' });
});
