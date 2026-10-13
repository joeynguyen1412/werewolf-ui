import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createCore, readProjectFiles } from '../../../packages/core/src/index.mjs';

const execute = promisify(execFile);
const repo = fileURLToPath(new URL('../../../', import.meta.url));
const temporary = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-c3-evidence-'));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
try {
  const [packed] = JSON.parse((await execute(npm, ['pack', '--json', '--ignore-scripts', '--workspace', 'werewolf-ui', '--pack-destination', temporary], { cwd: repo })).stdout);
  const app = path.join(temporary, 'consumer with spaces');
  await fs.mkdir(app);
  await fs.writeFile(path.join(app, 'package.json'), '{"name":"c3-evidence","private":true}');
  await execute(npm, ['install', path.join(temporary, packed.filename), '--ignore-scripts', '--engine-strict', '--no-audit', '--no-fund'], { cwd: app });
  const write = async (file, content) => {
    await fs.mkdir(path.dirname(path.join(app, file)), { recursive: true });
    await fs.writeFile(path.join(app, file), content);
  };
  await write('package.json', JSON.stringify({ private: true, type: 'module', dependencies: { react: '^19.0.0', tailwindcss: '^4.0.0' }, devDependencies: { vite: '^6.0.0' } }));
  await write('tsconfig.json', '{"compilerOptions":{"paths":{"@/*":["./src/*"]}}}');
  await write('src/index.css', '@import "tailwindcss";\n');
  await write('src/App.tsx', 'export const App = () => <div className="p-md text-text-primary" />;\n');
  const binary = path.join(app, 'node_modules/werewolf-ui/dist/cli.mjs');
  const run = async args => {
    let result;
    let exitCode = 0;
    try { result = await execute(process.execPath, [binary, 'lint', ...args, '--json'], { cwd: app }); }
    catch (cause) { result = cause; exitCode = cause.code; }
    assert.equal(result.stderr, '');
    assert.equal(result.stdout.trim().split('\n').length, 1);
    return { exitCode, result: JSON.parse(result.stdout) };
  };
  const clean = await run([]);
  assert.equal(clean.exitCode, 0);
  const source = '\uFEFF// 😀 keep #fff\r\nexport const App = () => <div className="text-text-primry" style={{ color: "#123456" }} />;\r\n';
  await write('src/App.tsx', source);
  const before = await run(['src/App.tsx']);
  const fixed = await run(['src/App.tsx', '--fix']);
  const after = await fs.readFile(path.join(app, 'src/App.tsx'), 'utf8');
  const repeated = await run(['src/App.tsx', '--fix', '--yes']);
  assert.deepEqual([before.exitCode, fixed.exitCode, repeated.exitCode], [1, 1, 1]);
  assert.deepEqual(fixed.result.data.changedFiles, ['src/App.tsx']);
  assert.deepEqual(repeated.result.data.changedFiles, []);
  assert.equal(after, source.replace('text-text-primry', 'text-text-primary'));
  assert.deepEqual(fixed.result.diagnostics.map(item => item.code), ['WW_COLOR_LITERAL']);
  const report = { nodeVersion: process.versions.node, source, repairedSource: after, clean, before, fixed, repeated,
    preservedUnrelatedBytes: true, secondPassChangedFiles: 0 };
  const suffix = process.versions.node.startsWith('20.') ? '.node20' : '';
  await fs.writeFile(new URL(`acceptance${suffix}.json`, import.meta.url), JSON.stringify(report, null, 2) + '\n');
  const scanned = await readProjectFiles({ root: repo, paths: ['registry', 'apps/docs/app', 'apps/docs/lib', 'apps/docs/components'] });
  assert.deepEqual(scanned.diagnostics, []);
  const core = await createCore({ dataUrl: new URL('../../../packages/core/data/manifest.json', import.meta.url) });
  const corpus = await core.lint({ files: scanned.files });
  const errors = corpus.diagnostics.filter(item => item.severity === 'error').map(item => ({ ...item,
    substring: scanned.files.find(file => file.path === item.file).content.slice(item.offsets.start, item.offsets.end) }));
  assert.equal(errors.filter(item => item.file.startsWith('registry/')).length, 0);
  assert.deepEqual(errors.map(item => [item.file, item.code, item.substring]), [['apps/docs/app/[lang]/(docs)/components/component-doc.tsx', 'WW_SPACING', 'pr-28']]);
  await fs.writeFile(new URL('corpus.json', import.meta.url), JSON.stringify({ checkedFiles: corpus.checkedFiles, coverage: corpus.coverage,
    errors, scannerDiagnostics: scanned.diagnostics, skippedFiles: scanned.skippedFiles }, null, 2) + '\n');
  console.log(JSON.stringify({ node: process.versions.node, exitCodes: [clean.exitCode, before.exitCode, fixed.exitCode, repeated.exitCode],
    changedFiles: fixed.result.data.changedFiles, secondPassChangedFiles: 0, corpusFiles: corpus.checkedFiles.length, coverage: corpus.coverage, registryErrors: 0 }));
} finally { await fs.rm(temporary, { recursive: true, force: true }); }
