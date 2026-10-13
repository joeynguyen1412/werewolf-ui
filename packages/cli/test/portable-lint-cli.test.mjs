import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execute = promisify(execFile);
const repo = fileURLToPath(new URL('../../../', import.meta.url));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

test('packed CLI scans clean, broken and repaired consumers, reports partial coverage and preserves ambiguous colors', { timeout: 60000 }, async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-cli-lint-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const [packed] = JSON.parse((await execute(npm, ['pack', '--json', '--ignore-scripts', '--workspace', 'werewolf-ui', '--pack-destination', root], { cwd: repo, timeout: 20000 })).stdout);
  const consumer = path.join(root, 'consumer with spaces');
  await fs.mkdir(consumer);
  await fs.writeFile(path.join(consumer, 'package.json'), '{"name":"lint-cli-consumer","private":true}');
  await execute(npm, ['install', path.join(root, packed.filename), '--engine-strict', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: consumer, timeout: 20000 });
  const installed = path.join(consumer, 'node_modules/werewolf-ui');
  const binary = path.join(installed, 'dist/cli.mjs');
  const write = async (file, content) => {
    await fs.mkdir(path.dirname(path.join(consumer, file)), { recursive: true });
    await fs.writeFile(path.join(consumer, file), content);
  };
  await write('package.json', JSON.stringify({ private: true, type: 'module', dependencies: { react: '^19.0.0', tailwindcss: '^4.0.0' }, devDependencies: { vite: '^6.0.0' } }));
  await write('tsconfig.json', '{"compilerOptions":{"paths":{"@/*":["./src/*"]}}}');
  await write('src/index.css', '@import "tailwindcss";\n');
  await write('src/App.tsx', 'export const App = () => <div className="p-md text-text-primary" />;\n');
  await write('vite.config.mjs', 'throw new Error("configuration must never execute");\n');
  const run = async args => {
    let response;
    let exitCode = 0;
    try { response = await execute(process.execPath, [binary, 'lint', ...args, '--json'], { cwd: consumer, timeout: 20000 }); }
    catch (error) { response = error; exitCode = error.code; }
    assert.equal(response.stderr, '');
    const result = JSON.parse(response.stdout);
    assert.equal(response.stdout.trim().split('\n').length, 1);
    return { exitCode, result };
  };
  const clean = await run([]);
  assert.equal(clean.exitCode, 0, JSON.stringify(clean));
  assert.deepEqual(clean.result.diagnostics, []);
  const broken = '\uFEFF// 😀 retain #fff\r\nimport "./never-execute.mjs";\r\nexport const App = () => <div className="text-text-primry" style={{ color: "#123456" }} />;\r\n';
  await write('src/App.tsx', broken);
  await write('ignored.tsx', broken);
  await write('.gitignore', 'ignored.tsx\n');
  const before = await run(['src/App.tsx']);
  assert.equal(before.exitCode, 1);
  assert.deepEqual(before.result.diagnostics.map(d => d.code), ['WW_TOKEN_UNKNOWN', 'WW_COLOR_LITERAL']);
  assert.equal(await fs.readFile(path.join(consumer, 'src/App.tsx'), 'utf8'), broken);
  const fixed = await run(['src', '--fix', '--yes']);
  assert.equal(fixed.exitCode, 1);
  assert.deepEqual(fixed.result.data.changedFiles, ['src/App.tsx']);
  assert.equal(fixed.result.data.applied.length, 1);
  assert.deepEqual(fixed.result.diagnostics.map(d => d.code), ['WW_COLOR_LITERAL']);
  assert.equal(await fs.readFile(path.join(consumer, 'src/App.tsx'), 'utf8'), broken.replace('text-text-primry', 'text-text-primary'));
  assert.equal(await fs.readFile(path.join(consumer, 'ignored.tsx'), 'utf8'), broken);
  const repeated = await run(['src', '--fix']);
  assert.equal(repeated.exitCode, 1);
  assert.deepEqual(repeated.result.data.changedFiles, []);
  await write('src/App.tsx', 'const x = <div className={runtime} />;\n');
  const warning = await run(['src/App.tsx']);
  assert.equal(warning.exitCode, 0);
  assert.equal(warning.result.data.coverage.dynamicSites, 1);
  assert.equal(warning.result.diagnostics[0].code, 'WW_DYNAMIC');
  assert.equal((await run(['--unknown'])).exitCode, 2);
  const notices = await fs.readFile(path.join(installed, 'dist/THIRD-PARTY-NOTICES.txt'), 'utf8');
  assert.match(notices, /ignore@7\.0\.12/);
  assert.match(notices, /Copyright \(c\) 2013 Kael Zhang/);
});
