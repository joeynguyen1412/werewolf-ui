import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execute = promisify(execFile);
const repo = fileURLToPath(new URL('../../../', import.meta.url));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

test('installed extraction bundle parses supplied source offline with versioned data and notices', { timeout: 60000 }, async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-extraction-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const packed = await execute(npm, ['pack', '--json', '--ignore-scripts', '--workspace', 'werewolf-ui', '--pack-destination', root], { cwd: repo, timeout: 20000 });
  const [details] = JSON.parse(packed.stdout);
  const consumer = path.join(root, 'consumer with spaces');
  await fs.mkdir(consumer);
  await fs.writeFile(path.join(consumer, 'package.json'), '{"name":"werewolf-extraction-test","private":true}');
  await execute(npm, ['install', path.join(root, details.filename), '--engine-strict', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: consumer, timeout: 20000 });
  const installed = path.join(consumer, 'node_modules/werewolf-ui');
  const bundle = pathToFileURL(path.join(installed, 'dist/lint.mjs')).href;
  const manifest = JSON.parse(await fs.readFile(path.join(installed, 'data/manifest.json'), 'utf8'));
  const source = String.raw`import {cn as join} from './must-not-be-read.mjs'; throw new Error('must not execute'); const x = <div className={join("\u0070-4", custom)} style={{color:'#fff'}} />;`;
  const script = `
    import { createStyleAnalyzer } from ${JSON.stringify(bundle)};
    const analyzer = createStyleAnalyzer({dataVersion:${JSON.stringify(manifest.dataVersion)}});
    const js = analyzer.extractStyleSites({path:'src/missing.tsx',content:${JSON.stringify(source)}});
    const css = analyzer.extractStyleSites({path:'missing.css',content:'.x { color: #fff; @apply p-md; }'});
    console.log(JSON.stringify({js,css}));
  `;
  const parsed = await execute(process.execPath, ['--input-type=module', '-e', script], { cwd: consumer, timeout: 10000 });
  assert.equal(parsed.stderr, '');
  const { js, css } = JSON.parse(parsed.stdout);
  assert.equal(js.dataVersion, manifest.dataVersion);
  assert.deepEqual(js.sites.map(site => site.value), ['p-4', '#fff']);
  assert.equal(source.slice(js.sites[0].offsets.start, js.sites[0].offsets.end), String.raw`\u0070-4`);
  assert.equal(js.coverage.dynamicSites, 1);
  assert.deepEqual(css.sites.map(site => site.value), ['#fff', 'p-md']);
  const notices = await fs.readFile(path.join(installed, 'dist/THIRD-PARTY-NOTICES.txt'), 'utf8');
  assert.match(notices, /postcss@8\.5\.29/);
  assert.match(notices, /Copyright 2013 Andrey Sitnik/);
  assert.match(notices, /typescript@5\.9\.3/);
  assert.match(notices, /ThirdPartyNoticeText\.txt/);
});
