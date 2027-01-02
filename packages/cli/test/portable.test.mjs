import test from 'node:test';
import assert from 'node:assert/strict';
import { runCli } from '../src/run.mjs';
import { nativeTypeNames } from '../../../scripts/native-components.mjs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { resolveTheme } from '../../tokens/src/resolve.mjs';
import { readBuiltTokens } from '../../tokens/src/build.mjs';
import { createHash } from 'node:crypto';
import { legacyOutputBytes } from '../../tokens/test/helpers/legacy-native.mjs';

const execute = promisify(execFile);
const repo = fileURLToPath(new URL('../../../', import.meta.url));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

test('help succeeds without reading consumer config or loading core', async () => {
  const response = await runCli(['--help'], { cwd: '/missing-consumer-project' });
  assert.equal(response.exitCode, 0);
  assert.match(response.result.data.help, /npx werewolf-ui/);
});

test('unimplemented commands return a diagnostic instead of a success stub', async () => {
  const response = await runCli(['publish', '--yes', '--json']);
  assert.equal(response.exitCode, 2);
  assert.equal(response.result.ok, false);
  assert.equal(response.result.diagnostics[0].code, 'WW_COMMAND');
});

test('installed tarball runs CLI and core without repository data or private dependencies', { timeout: 900000 }, async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-packed-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const packed = await execute(npm, ['pack', '--json', '--ignore-scripts', '--workspace', 'werewolf-ui', '--pack-destination', root],
    { cwd: repo, timeout: 120000 });
  const [details] = JSON.parse(packed.stdout);
  assert.ok(details.files.every(file => /^(dist\/|data\/|README\.md$|LICENSE$|package\.json$)/.test(file.path)));
  const packedPaths = details.files.map(file => file.path);
  for (const platform of ['ios', 'android']) {
    const extension = platform === 'ios' ? 'swift' : 'kt';
    for (const name of [...nativeTypeNames(), 'WerewolfFonts', 'WerewolfIcons', 'WerewolfMeter', 'WerewolfModifiers', 'WerewolfSpinnerArc', 'WerewolfTheme']) {
      assert.ok(packedPaths.includes(`data/native/${platform}/${name}.${extension}`), `data/native/${platform}/${name}.${extension}`);
    }
  }
  const consumer = path.join(root, 'consumer with spaces');
  await fs.mkdir(consumer);
  await fs.writeFile(path.join(consumer, 'package.json'), '{"name":"werewolf-consumer-test","private":true}');
  await execute(npm, ['install', path.join(root, details.filename), '--engine-strict', '--ignore-scripts', '--no-audit', '--no-fund'],
    { cwd: consumer, timeout: 180000 });
  const installed = path.join(consumer, 'node_modules', 'werewolf-ui');
  const metadata = JSON.parse(await fs.readFile(path.join(installed, 'package.json'), 'utf8'));
  assert.equal(metadata.bin['werewolf-ui'], 'dist/cli.mjs');
  assert.equal(metadata.bin.wolf, 'dist/cli.mjs');
  for (const dependencies of [metadata.dependencies, metadata.optionalDependencies, metadata.devDependencies]) {
    assert.ok(!Object.keys(dependencies ?? {}).some(name => name.startsWith('@werewolf-ui/')));
  }
  const entry = path.join(installed, 'dist', 'cli.mjs');
  // npm revalidates the whole consumer tree on add, so a slow registry needs several minutes, not one.
  const run = args => execute(process.execPath, [entry, ...args], { cwd: consumer, timeout: 420000 });
  const help = await run(['--help']);
  assert.match(help.stdout, /npx werewolf-ui/);
  assert.equal(help.stderr, '');
  for (const binary of ['werewolf-ui', 'wolf']) {
    const installedBin = await execute(path.join(consumer, 'node_modules', '.bin', binary), ['--version', '--json'],
      { cwd: consumer, timeout: 30000 });
    assert.equal(JSON.parse(installedBin.stdout).data.version, metadata.version);
    assert.equal(installedBin.stderr, '');
  }
  const version = await run(['--version', '--yes', '--json']);
  assert.equal(JSON.parse(version.stdout).data.version, metadata.version);
  assert.equal(version.stderr, '');
  await assert.rejects(run(['publish', '--yes', '--json']), error => {
    assert.equal(error.code, 2);
    const result = JSON.parse(error.stdout);
    assert.deepEqual(Object.keys(result), ['schemaVersion', 'command', 'ok', 'data', 'diagnostics']);
    assert.equal(result.diagnostics[0].code, 'WW_COMMAND');
    assert.equal(error.stderr, '');
    return true;
  });
  await assert.rejects(run(['publish']), error => {
    assert.equal(error.code, 2);
    assert.equal(error.stdout, '');
    assert.match(error.stderr, /^WW_COMMAND:/);
    return true;
  });
  const packedManifest = JSON.parse(await fs.readFile(path.join(installed, 'data', 'manifest.json'), 'utf8'));
  const { siteUrl } = packedManifest;
  for (const platform of ['ios', 'android']) {
    for (const file of [...packedManifest.native[platform].components, ...packedManifest.native[platform].runtime]) {
      assert.equal(await fs.readFile(path.join(installed, 'data', 'native', ...file.path.split('/')), 'utf8'), file.content, file.path);
    }
  }
  const docsJson = await run(['docs', 'button', '--json']);
  assert.deepEqual(JSON.parse(docsJson.stdout).data, { url: `${siteUrl}/components/button`, opened: false });
  assert.equal(docsJson.stderr, '');
  const docsText = await run(['docs']);
  assert.equal(docsText.stdout, `${siteUrl}/docs/installation\n`);
  assert.equal(docsText.stderr, '');
  const addHelp = await run(['add', '--help']);
  assert.match(addHelp.stdout, /^Usage: npx werewolf-ui add /);
  const projectUrl = pathToFileURL(path.join(installed, 'dist/project.mjs')).href;
  const managerUrl = pathToFileURL(path.join(installed, 'dist/package-manager.mjs')).href;
  await fs.writeFile(path.join(consumer, 'package.json'), JSON.stringify({ private: true, dependencies: { 'werewolf-ui': 'file:' + path.join(root, details.filename), react: '^19.0.0', tailwindcss: '^4.0.0' }, devDependencies: { vite: '^6.0.0' } }));
  await fs.mkdir(path.join(consumer, 'src'));
  await fs.writeFile(path.join(consumer, 'src/index.css'), '@import "tailwindcss";');
  await fs.writeFile(path.join(consumer, 'tsconfig.json'), JSON.stringify({ compilerOptions: { paths: { '@/*': ['./src/*'] } } }));
  const detection = await execute(process.execPath, ['--input-type=module', '-e', `
    import {detectProject} from ${JSON.stringify(projectUrl)};
    import {installDependencies} from ${JSON.stringify(managerUrl)};
    console.log(JSON.stringify({project:await detectProject({cwd:process.cwd()}), empty:await installDependencies({project:{root:process.cwd(),packageManager:'npm'},specs:[]})}));
  `], { cwd: consumer, timeout: 30000 });
  assert.equal(JSON.parse(detection.stdout).project.framework, 'vite');
  assert.equal(JSON.parse(detection.stdout).project.config.directories.ui, 'src/components/ui');
  assert.deepEqual(JSON.parse(detection.stdout).empty, {installed:[]});
  const initialized = JSON.parse((await run(['init', '--yes', '--json'])).stdout);
  assert.equal(initialized.ok, true, JSON.stringify(initialized));
  assert.ok(initialized.data.changedFiles.includes('styles/werewolf.css'));
  assert.match(await fs.readFile(path.join(consumer, 'src/index.css'), 'utf8'), /@import "\.\.\/styles\/werewolf\.css";/);
  assert.deepEqual(JSON.parse((await run(['init', '--yes', '--json'])).stdout).data.changedFiles, []);
  assert.match((await run(['init', '--yes'])).stdout, /No files changed/);
  await fs.writeFile(path.join(consumer, 'styles/werewolf.css'), '/* user edit */');
  await assert.rejects(run(['init', '--yes', '--json']), error => {
    assert.equal(error.code, 1);
    assert.equal(JSON.parse(error.stdout).diagnostics[0].code, 'WW_CONFLICT');
    assert.equal(error.stderr, '');
    return true;
  });
  assert.equal(await fs.readFile(path.join(consumer, 'styles/werewolf.css'), 'utf8'), '/* user edit */');
  const added = JSON.parse((await run(['add', 'button', 'input', 'dialog', '--yes', '--json'])).stdout);
  assert.equal(added.ok, true, JSON.stringify(added));
  assert.deepEqual(added.data.componentNames, ['button', 'input', 'dialog']);
  assert.ok(added.data.installedDependencies.includes('cn@0.4.0'));
  assert.equal(await fs.readFile(path.join(consumer, 'styles/werewolf.css'), 'utf8'), '/* user edit */');
  const addedSource = await fs.readFile(path.join(consumer, 'src/components/ui/dialog.tsx'), 'utf8');
  assert.match(addedSource, /^"use client"/);
  assert.ok(!addedSource.includes('@/registry/werewolf/'));
  assert.match(addedSource, /@tabler\/icons-react/);
  const consumerManifest = JSON.parse(await fs.readFile(path.join(consumer, 'package.json'), 'utf8'));
  assert.equal(consumerManifest.dependencies.cn, '0.4.0');
  assert.ok(!consumerManifest.dependencies.utils && !consumerManifest.dependencies.tokens);
  const repeatedAdd = JSON.parse((await run(['add', 'button', 'input', 'dialog', '--yes', '--json'])).stdout);
  assert.deepEqual(repeatedAdd.data.changedFiles, []);
  assert.deepEqual(repeatedAdd.data.installedDependencies, []);
  assert.deepEqual(repeatedAdd.data.dependencyChanges, []);
  await fs.writeFile(path.join(consumer, 'src/components/ui/button.tsx'), '// user-owned button\n');
  await assert.rejects(run(['add', 'button', '--yes', '--json']), error => {
    assert.equal(error.code, 1);
    assert.equal(JSON.parse(error.stdout).diagnostics[0].code, 'WW_CONFLICT');
    assert.equal(error.stderr, '');
    return true;
  });
  assert.equal(await fs.readFile(path.join(consumer, 'src/components/ui/button.tsx'), 'utf8'), '// user-owned button\n');
  const seedBeforeTheme = await fs.readFile(path.join(consumer, 'tokens/seed.json'), 'utf8');
  await assert.rejects(run(['theme', '--accent', '#7c5cff', '--yes', '--json']), error => {
    assert.equal(JSON.parse(error.stdout).diagnostics[0].code, 'WW_CONFLICT');
    return true;
  });
  assert.equal(await fs.readFile(path.join(consumer, 'tokens/seed.json'), 'utf8'), seedBeforeTheme);
  const themed = JSON.parse((await run(['theme', '--accent', '#7c5cff', '--gray-tint', '0.25', '--radius-base', '6px', '--overwrite', 'styles/werewolf.css', '--yes', '--json'])).stdout);
  assert.equal(themed.ok, true, JSON.stringify(themed));
  assert.ok(themed.data.changedFiles.includes('tokens/seed.json'));
  assert.deepEqual(JSON.parse((await run(['theme', '--accent', '#7c5cff', '--yes', '--json'])).stdout).data.changedFiles, []);
  assert.deepEqual(JSON.parse((await run(['init', '--yes', '--json'])).stdout).data.changedFiles, []);
  assert.equal(await fs.readFile(path.join(consumer, 'src/components/ui/button.tsx'), 'utf8'), '// user-owned button\n');
  const exportSeed = await fs.readFile(path.join(consumer, 'tokens/seed.json'));
  const exportCss = await fs.readFile(path.join(consumer, 'styles/werewolf.css'));
  for (const platform of ['web', 'ios', 'android']) {
    const out = 'export-' + platform;
    const args = ['tokens', 'build', '--platform', platform, '--out', out, '--yes', '--json'];
    const exported = JSON.parse((await run(args)).stdout);
    assert.equal(exported.command, 'tokens build');
    assert.equal(exported.ok, true);
    assert.deepEqual((await fs.readdir(path.join(consumer, out))).sort(), ['json', platform].sort());
    assert.equal(exported.data.files.length, platform === 'web' ? 9 : 8);
    if (platform !== 'web') assert.ok(exported.data.files.some(file => file.endsWith(platform === 'ios' ? 'ios/WerewolfTokens.swift' : 'android/WerewolfTokens.kt')));
    const mode = readBuiltTokens(path.join(consumer, out, 'json'), { theme: 'dark' });
    assert.equal(mode.tokens['radius-element'], '6px');
    if (platform === 'ios') assert.match(await fs.readFile(path.join(consumer, out, 'ios/WerewolfDark.swift'), 'utf8'), /fontSizeInput: CGFloat = 16\n/);
    if (platform === 'android') assert.match(await fs.readFile(path.join(consumer, out, 'android/WerewolfLight.kt'), 'utf8'), /sizeElementMd = 36\.dp\n/);
    assert.deepEqual(JSON.parse((await run(args)).stdout).data.changedFiles, []);
    assert.deepEqual(await fs.readFile(path.join(consumer, 'tokens/seed.json')), exportSeed);
    assert.deepEqual(await fs.readFile(path.join(consumer, 'styles/werewolf.css')), exportCss);
  }
  await fs.writeFile(path.join(consumer, 'export-ios/ios/WerewolfDark.swift'), '// user edit');
  await assert.rejects(run(['tokens', 'build', '--platform', 'ios', '--out', 'export-ios', '--yes', '--json']), error => {
    assert.equal(error.code, 1);
    assert.equal(JSON.parse(error.stdout).diagnostics[0].code, 'WW_CONFLICT');
    assert.equal(error.stderr, '');
    return true;
  });
  assert.equal(await fs.readFile(path.join(consumer, 'export-ios/ios/WerewolfDark.swift'), 'utf8'), '// user edit');
  await assert.rejects(run(['tokens', 'build', '--platform', 'desktop', '--out', 'invalid-platform', '--json']), error => {
    assert.equal(error.code, 2);
    assert.equal(JSON.parse(error.stdout).diagnostics[0].code, 'WW_PLATFORM');
    assert.equal(error.stderr, '');
    return true;
  });
  await assert.rejects(fs.access(path.join(consumer, 'invalid-platform')), { code: 'ENOENT' });
  const coreUrl = pathToFileURL(path.join(installed, 'dist', 'core.mjs')).href;
  const dataUrl = pathToFileURL(path.join(installed, 'data', 'manifest.json')).href;
  const script = `
    import {createCore} from ${JSON.stringify(coreUrl)};
    import assert from 'node:assert/strict';
    const core = await createCore({dataUrl:new URL(${JSON.stringify(dataUrl)})});
    const defaultTheme = core.generateTheme({seed:{}});
    const violetTheme = core.generateTheme({seed:{accent:'#7c5cff','gray-tint':0.25,'radius-base':'8px'}});
    for (const [name, seed] of [['default', {}], ['violet', violetTheme.seed]]) {
      const built = await core.buildTokens({seed,out:${JSON.stringify(consumer)} + '/tokens-' + name,platforms:['web','ios','android'],colorMode:'dark'});
      assert.equal(built.files.length, 15);
    }
    const web = await core.buildTokens({seed:{},out:${JSON.stringify(consumer)} + '/web-only',platforms:['web']});
    assert.equal(web.files.length, 9);
    await assert.rejects(core.buildTokens({seed:{},out:${JSON.stringify(consumer)} + '/invalid',platforms:[]}), {code:'WW_ARGUMENT',exitCode:2});
    assert.throws(() => core.generateTheme({seed:{'gray-tint':'0.25'}}), {code:'WW_SEED',exitCode:2});
    assert.throws(() => core.generateTheme({seed:{},colorMode:'auto'}), {code:'WW_ARGUMENT',exitCode:2});
    violetTheme.checks[0].pass = false;
    assert.ok(core.generateTheme({seed:{accent:'#7c5cff','gray-tint':0.25,'radius-base':'8px'}}).checks.every(check => check.pass));
    console.log(JSON.stringify({sheet:core.getComponent({name:'sheet'}),defaultTheme,
      violetTheme:core.generateTheme({seed:{accent:'#7c5cff','gray-tint':0.25,'radius-base':'8px'}})}));
  `;
  const result = await execute(process.execPath, ['--input-type=module', '-e', script], { cwd: consumer, timeout: 120000 });
  const { sheet, defaultTheme, violetTheme } = JSON.parse(result.stdout);
  assert.equal(sheet.spec.name, 'sheet');
  assert.equal(sheet.dataVersion, metadata.version);
  assert.ok(sheet.registryDependencies.includes('dialog'));
  assert.equal(defaultTheme.dataVersion, metadata.version);
  assert.equal(defaultTheme.colorMode, 'light');
  const manifest = JSON.parse(await fs.readFile(path.join(installed, 'data', 'manifest.json'), 'utf8'));
  for (const theme of [defaultTheme, violetTheme]) {
    const expected = resolveTheme(theme.seed, manifest.tokens.alias, { colorMode: theme.colorMode });
    assert.equal(theme.artifacts[0].content, expected.tailwind);
    assert.deepEqual(theme.checks, expected.checks);
  }
  const hashes = JSON.parse(await fs.readFile(new URL('../../tokens/test/fixtures/build-sha256.json', import.meta.url), 'utf8'));
  for (const [name, files] of Object.entries(hashes)) {
    for (const [file, hash] of Object.entries(files)) {
      assert.equal(createHash('sha256').update(legacyOutputBytes(file, await fs.readFile(path.join(consumer, `tokens-${name}`, file)))).digest('hex'), hash, `${name}/${file}`);
    }
  }
  assert.deepEqual((await fs.readdir(path.join(consumer, 'web-only'))).sort(), ['json', 'web']);
  await assert.rejects(fs.access(path.join(consumer, 'invalid')), { code: 'ENOENT' });
  const license = await fs.readFile(path.join(installed, 'LICENSE'), 'utf8');
  assert.match(license, /^MIT License\n\nCopyright \(c\) 2026 Nguyễn Duy Khánh\n/);
  const notices = await fs.readFile(path.join(installed, 'dist/THIRD-PARTY-NOTICES.txt'), 'utf8');
  assert.match(notices, /culori@/);
  assert.match(notices, /colorjs\.io@/);
  assert.match(notices, /semver@7\.8\.5/);
  assert.match(notices, /typescript@5\.9\.3/);
  assert.match(notices, /ThirdPartyNoticeText\.txt/);
  assert.match(notices, /jsonc-parser@3\.3\.1/);
  assert.match(notices, /style-dictionary@5\.8\.0/);
  assert.match(notices, /Copyright Style Dictionary Contributors/);
  assert.match(notices, /Apache License/);
  assert.match(notices, /Blue Oak Model License/);
  assert.match(notices, /BSD 3-Clause License/);
  assert.match(notices, /Copyright \(c\) 2014 Blake Embrey/);
  assert.match(notices, /tree-dump/);
  for (const file of details.files) {
    const contents = await fs.readFile(path.join(installed, file.path), 'utf8');
    assert.ok(!contents.includes(repo), `Checkout path leaked into ${file.path}`);
  }
});
