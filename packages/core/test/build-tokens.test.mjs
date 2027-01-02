import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { readBuiltTokens } from '@werewolf-ui/tokens/read';
import { formatSeedDocument } from '@werewolf-ui/tokens/seed';
import { createCore } from '../src/index.mjs';
import { pathToFileURL } from 'node:url';

const dataUrl = new URL('../data/manifest.json', import.meta.url);

test('web export emits only requested platform artifacts from packaged data', async t => {
  const out = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-build-'));
  t.after(() => fs.rm(out, { recursive: true, force: true }));
  const core = await createCore({ dataUrl });
  const result = await core.buildTokens({ seed: { accent: '#111111' }, out, platforms: ['web'] });
  assert.equal(result.out, out);
  assert.deepEqual(result.files, [
    'json/base.tokens.json',
    'json/dark.tokens.json',
    'json/light.tokens.json',
    'json/touch.tokens.json',
    'json/werewolf.resolver.json',
    'web/dark.css',
    'web/light.css',
    'web/tailwind.css',
    'web/werewolf.css',
  ]);
  await fs.access(path.join(out, 'web/tailwind.css'));
  await assert.rejects(fs.access(path.join(out, 'ios')));
  await assert.rejects(fs.access(path.join(out, 'android')));
});

test('invalid seeds and output options reject with structured errors before writing', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-build-invalid-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const out = path.join(root, 'output');
  const core = await createCore({ dataUrl });
  for (const seed of [null, { accent: 'red' }, { density: 'compact' }, { 'gray-tint': '0.25' }]) {
    await assert.rejects(core.buildTokens({ seed, out, platforms: ['web'] }), { code: 'WW_SEED', exitCode: 2 });
  }
  for (const platforms of [undefined, [], ['web', 'web'], ['unknown'], ['ios', null]]) {
    await assert.rejects(core.buildTokens({ seed: {}, out, platforms }), { code: 'WW_ARGUMENT', exitCode: 2 });
  }
  for (const invalidOut of [undefined, '', null, 12]) {
    await assert.rejects(core.buildTokens({ seed: {}, out: invalidOut, platforms: ['web'] }), { code: 'WW_ARGUMENT', exitCode: 2 });
  }
  await assert.rejects(fs.access(out), { code: 'ENOENT' });
});

test('writer inherits defaults and chart order from the selected manifest', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-build-data-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const manifest = JSON.parse(await fs.readFile(dataUrl, 'utf8'));
  const seed = { accent: '#7c5cff', 'gray-tint': 0.25, 'radius-base': '8px' };
  manifest.tokens.seed = formatSeedDocument(seed, manifest.tokens.seed);
  delete manifest.tokens.chart;
  for (const [index, hue] of ['green', 'blue'].entries()) {
    const key = String(index + 1);
    manifest.tokens.alias.color.chart[key].$value = `{color.${hue}}`;
    manifest.tokens.alias.color.background.chart[key].$value = `{color.background.${hue}}`;
    manifest.tokens.alias.color.background['chart-strong'][key].$value = `{_derived.hue.${hue}.strong}`;
    manifest.tokens.alias.color.text['on-chart'][key].$value = `{_derived.hue.${hue}.on-solid}`;
  }
  for (let i = 3; i <= 8; i++) {
    const key = String(i);
    delete manifest.tokens.alias.color.chart[key];
    delete manifest.tokens.alias.color.background.chart[key];
    delete manifest.tokens.alias.color.background['chart-strong'][key];
    delete manifest.tokens.alias.color.text['on-chart'][key];
  }
  const customUrl = pathToFileURL(path.join(root, 'manifest.json'));
  await fs.writeFile(customUrl, JSON.stringify(manifest));
  const core = await createCore({ dataUrl: customUrl });
  const out = path.join(root, 'output');
  const result = await core.buildTokens({ seed: {}, out, platforms: ['ios', 'android'] });
  assert.equal(result.files.length, 11);
  await assert.rejects(fs.access(path.join(out, 'web')), { code: 'ENOENT' });
  const generated = readBuiltTokens(path.join(out, 'json'), { theme: 'light' });
  assert.deepEqual(generated.tokens, core.generateTheme({ seed }).modes.light);
  assert.deepEqual(generated.chartPalette, ['color-chart-1', 'color-chart-2']);
  const swift = await fs.readFile(path.join(out, 'ios/WerewolfLight.swift'), 'utf8');
  const kotlin = await fs.readFile(path.join(out, 'android/WerewolfDark.kt'), 'utf8');
  assert.match(swift, /sizeElementMd: CGFloat = 36/);
  assert.match(kotlin, /sizeElementMd = 36\.dp/);
  assert.match(swift, /chartPalette:.*\[colorChart1, colorChart2\]/);
  assert.match(kotlin, /chartPalette = listOf\(colorChart1, colorChart2\)/);
});

test('renderTokens matches writer bytes and returns isolated selected artifacts', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-render-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const core = await createCore({ dataUrl });
  const seed = { accent: '#7c5cff', 'gray-tint': 0.25, 'radius-base': '6px' };
  const artifacts = await core.renderTokens({ seed, platforms: ['web'] });
  const out = path.join(root, 'written');
  const built = await core.buildTokens({ seed, out, platforms: ['web'] });
  assert.deepEqual(artifacts.map(file => file.path), built.files);
  for (const file of artifacts) assert.equal(file.content, await fs.readFile(path.join(out, file.path), 'utf8'));
  artifacts[0].content = 'consumer mutation';
  assert.notEqual((await core.renderTokens({ seed, platforms: ['web'] }))[0].content, 'consumer mutation');
  await assert.rejects(core.renderTokens({ seed: { density: 'compact' }, platforms: ['web'] }), { code: 'WW_SEED' });
  await assert.rejects(core.renderTokens({ seed: {}, platforms: ['desktop'] }), { code: 'WW_ARGUMENT' });
});
