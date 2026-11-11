import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { packRelease, packedConsumer, recordConsumer, repository } from './packed.mjs';
import { verifyInstall, verifyLifecycle, verifyLint, verifyMcp } from './checks.mjs';
import { verifyBrowser } from './browser.mjs';
import { copyNativeFixture, exerciseNativeLayout, installPackedCli } from './native-layout.mjs';
import { runProcess } from './process.mjs';

function selected(name, allowed, defaults) {
  const value = process.env[name];
  if (!value) return defaults;
  const values = value.split(',');
  if (!values.every(value => allowed.includes(value))) throw new Error(`Invalid ${name}: ${value}`);
  return [...new Set(values)];
}

const frameworks = selected('WW_CONSUMER_FRAMEWORKS', ['next', 'vite'], ['next', 'vite']);
const managers = selected('WW_CONSUMER_MANAGERS', ['npm', 'pnpm', 'yarn', 'bun'], ['npm']);
const evidence = path.join(repository, 'dist/release', `${process.platform}-node${process.versions.node}-${managers.join('-')}`);
await fs.mkdir(evidence, { recursive: true });
const report = { node: process.version, platform: process.platform, startedAt: new Date().toISOString(), cases: [] };

test('packed release consumer matrix', { timeout: 1800000 }, async t => {
  t.after(() => fs.writeFile(path.join(evidence, 'report.json'), JSON.stringify(report, null, 2) + '\n'));
  const packed = await packRelease(t, report);
  await fs.copyFile(packed.tarball, path.join(evidence, packed.metadata.filename));
  for (const framework of frameworks) {
    for (const manager of managers) {
      await t.test(`${framework} / ${manager}`, { timeout: 600000 }, async () => {
        const entry = { framework, manager, commands: [], status: 'running' };
        report.cases.push(entry);
        try {
          const app = await packedConsumer({ packed, framework, manager, report: entry });
          await verifyInstall(app, packed);
          await verifyLifecycle(app);
          await recordConsumer(app, entry, evidence);
          await verifyLint(app);
          await verifyMcp(app, packed.metadata.version);
          const built = await app.build();
          assert.equal(built.code, 0, built.stdout + built.stderr);
          entry.build = 'passed';
          await verifyBrowser(app, framework, entry, evidence);
          entry.status = 'passed';
        } catch (error) {
          entry.status = 'failed';
          entry.error = error.stack;
          throw error;
        }
      });
    }
  }
  await verifyNativeConsumers(packed, report, evidence);
  report.completedAt = new Date().toISOString();
  console.log(`Release evidence: ${evidence}`);
});

async function verifyNativeConsumers(packed, report, evidence) {
  const entry = { layout: 'native', commands: [], status: 'running' };
  report.cases.push(entry);
  const parent = path.join(packed.root, 'native layouts');
  await fs.mkdir(parent, { recursive: true });
  const roots = {};
  try {
    for (const platform of ['ios', 'android']) {
      const destination = path.join(parent, platform);
      await copyNativeFixture({ platform, destination });
      const spec = `werewolf-ui@file:${packed.tarball.replaceAll('\\', '/')}`;
      const binary = await installPackedCli({ root: destination, spec, run: (executable, args, options) => runLogged(entry, executable, args, options) });
      const cli = async (args) => {
        const result = await runLogged(entry, process.execPath, [binary, ...args, '--cwd', destination, '--yes', '--json'], { cwd: destination });
        assert.equal(result.stderr, '', JSON.stringify(result));
        const parsed = JSON.parse(result.stdout);
        assert.equal(result.code, 0, result.stdout);
        return { exitCode: result.code, result: parsed };
      };
      await exerciseNativeLayout({ root: destination, platform, cli });
      roots[platform] = destination;
    }
    const gate = await runLogged(entry, process.execPath, [path.join(repository, 'scripts/native-gate.mjs')], {
      cwd: repository,
      env: {
        ...process.env,
        WW_NATIVE_REGENERATE: '0',
        WW_NATIVE_IOS: roots.ios,
        WW_NATIVE_ANDROID: roots.android,
      },
    });
    entry.gate = { code: gate.code, stdout: gate.stdout.slice(-4000), stderr: gate.stderr.slice(-4000) };
    assert.equal(gate.code, 0, gate.stdout + gate.stderr);
    await fs.writeFile(path.join(evidence, 'native-gate.txt'), `${gate.stdout}\n${gate.stderr}`);
    entry.status = 'passed';
  } catch (error) {
    entry.status = 'failed';
    entry.error = error.stack;
    throw error;
  }
}

async function runLogged(report, executable, args, options) {
  try {
    const result = await runProcess(executable, args, options);
    report.commands.push({ executable, args, ...result });
    return result;
  } catch (error) {
    report.commands.push({ executable, args, ...error.processResult, error: error.message, cleanupError: error.cleanupError });
    throw error;
  }
}
