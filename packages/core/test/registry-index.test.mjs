import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import Ajv2020 from 'ajv/dist/2020.js';
import { normalizeIndex, cleanLine, cleanText } from '../src/registry-index.mjs';
import { screen, effect, motion, remoteIndex, source } from './fixtures/remote-index.mjs';

const schema = JSON.parse(await fs.readFile(new URL('../../../components/registry-index.schema.json', import.meta.url), 'utf8'));
const validate = new Ajv2020({ strict: true }).compile(schema);
const options = { namespace: '@acme', ...source };

test('a valid index keeps every entry, named <namespace>/<entry> and labelled with its source', () => {
  const { entries, dropped } = normalizeIndex(remoteIndex(), options);
  assert.equal(dropped, 0);
  assert.deepEqual(entries.map(entry => entry.name), ['@acme/team-members', '@acme/glow', '@acme/count-up']);
  for (const entry of entries) {
    assert.equal(entry.namespace, '@acme');
    assert.deepEqual(entry.source, { ...source, trust: 'untrusted' });
  }
  const [team, glow, count] = entries;
  assert.equal(team.item, 'settings');
  assert.deepEqual(team.recipe, screen.recipe);
  assert.equal(team.usage.example, screen.usage.example, 'line breaks and tabs stay in the example');
  assert.equal(glow.appliesTo, 'attribute');
  assert.equal(glow.forcedColors, 'The glow is hidden.');
  assert.equal(count.access, 'open');
  assert.equal(count.forcedColors, undefined);
});

test('cleaned entries still match the published schema once the local labels are removed', () => {
  const { entries } = normalizeIndex(remoteIndex(), options);
  const back = entries.map(({ name, namespace: _namespace, source: _source, ...rest }) => ({ ...rest, name: name.split('/')[1] }));
  assert.equal(validate(remoteIndex(back)), true, JSON.stringify(validate.errors));
});

test('the envelope must be version 1, for the expected namespace, with a list of entries', () => {
  for (const data of [null, [], { ...remoteIndex(), schemaVersion: 2 }, { ...remoteIndex(), entries: {} }, remoteIndex(undefined, '@other')]) {
    assert.throws(() => normalizeIndex(data, options), { code: 'WW_REMOTE_INDEX' });
  }
});

test('control and bidirectional override characters are removed and every field is capped', () => {
  assert.equal(cleanLine('Team\u0000 ‮members\u0007\nnow', 100), 'Team members now');
  assert.equal(cleanLine('x'.repeat(300), 120).length, 120);
  assert.equal(cleanText('a\r\nb\tc\u0000⁦d', 100), 'a\nb\tcd');
  const long = { ...screen, title: 't'.repeat(500), summary: 's'.repeat(900), useWhen: Array.from({ length: 30 }, (_, i) => `${i} ${'w'.repeat(300)}`),
    usage: { api: 'a'.repeat(900), example: 'e'.repeat(9000) } };
  const [entry] = normalizeIndex(remoteIndex([long]), options).entries;
  assert.equal(entry.title.length, 120);
  assert.equal(entry.summary.length, 500);
  assert.equal(entry.useWhen.length, 20);
  assert.ok(entry.useWhen.every(line => line.length <= 200));
  assert.equal(entry.usage.api.length, 500);
  assert.equal(entry.usage.example.length, 4000);
});

test('an invalid entry is dropped and counted; the rest stay', () => {
  const broken = [
    { ...screen, name: 'Bad Name' },
    { ...screen, name: 'no-recipe', recipe: undefined },
    { ...effect, name: 'no-applies', appliesTo: undefined },
    { ...effect, name: 'bad-access', access: 'free' },
    { ...effect, name: 'no-item', item: undefined },
    { ...effect, name: 'blank-title', title: '\u0000 ' },
    { ...screen, name: 'bad-shell', recipe: { shell: 'dashboard', regions: [{ region: 'list', components: ['table'] }] } },
    'not an entry',
    effect,
    { ...effect, title: 'Duplicate glow' },
  ];
  const { entries, dropped } = normalizeIndex(remoteIndex(broken), options);
  assert.deepEqual(entries.map(entry => entry.name), ['@acme/glow']);
  assert.equal(entries[0].title, 'Glow', 'the first entry with a name wins');
  assert.equal(dropped, 9);
});

test('preview and guide links must be https without credentials, else they are left out', () => {
  const [entry] = normalizeIndex(remoteIndex([{ ...screen, guide: 'http://registry.example/guide',
    preview: { image: 'javascript:alert(1)', video: 'https://user:pass@registry.example/clip.mp4' } }]), options).entries;
  assert.equal(entry.guide, undefined);
  assert.equal(entry.preview, undefined);
});

test('npm names are checked and capped, and an index keeps at most 500 entries', () => {
  const [entry] = normalizeIndex(remoteIndex([{ ...motion, needs: { client: true, npm: ['motion', '../escape', ...Array.from({ length: 30 }, (_, i) => `pkg-${i}`)] } }]), options).entries;
  assert.equal(entry.needs.npm[0], 'motion');
  assert.ok(!entry.needs.npm.includes('../escape'));
  assert.equal(entry.needs.npm.length, 20);
  const many = Array.from({ length: 600 }, (_, i) => ({ ...effect, name: `glow-${i}` }));
  const result = normalizeIndex(remoteIndex(many), options);
  assert.equal(result.entries.length, 500);
  assert.equal(result.dropped, 100);
});

test('platforms are kept, validated by the schema and a bad list drops its entry', () => {
  const withPlatforms = { ...screen, platforms: ['ios', 'android'] };
  const { entries } = normalizeIndex(remoteIndex([withPlatforms]), { namespace: '@acme', ...source });
  assert.deepEqual(entries[0].platforms, ['ios', 'android']);
  assert.equal(validate(remoteIndex([withPlatforms])), true, JSON.stringify(validate.errors));
  assert.equal(validate(remoteIndex([{ ...screen, platforms: ['desktop'] }])), false);
  assert.equal(validate(remoteIndex([{ ...screen, platforms: [] }])), false);
  assert.equal(normalizeIndex(remoteIndex([screen]), { namespace: '@acme', ...source }).entries[0].platforms, undefined);
  for (const bad of [['desktop'], [], 'ios', ['ios', 'ios']]) {
    assert.deepEqual(normalizeIndex(remoteIndex([{ ...screen, platforms: bad }]), { namespace: '@acme', ...source }), { namespace: '@acme', entries: [], dropped: 1 }, JSON.stringify(bad));
  }
});

test('native additions and item overrides are bounded and tied to advertised platforms', () => {
  const region = screen.recipe.regions[0];
  const make = (platformComponents, platformItems = { ios: 'phone' }) => remoteIndex([{
    ...screen, platforms: ['web', 'ios'], platformItems, recipe: { ...screen.recipe, regions: [{ ...region, platformComponents }] },
  }]);
  const valid = make({ ios: ['list'] });
  assert.ok(validate(valid), JSON.stringify(validate.errors));
  assert.deepEqual(normalizeIndex(valid, options).entries[0].recipe, valid.entries[0].recipe);
  for (const invalid of [make({}), make({ web: ['list'] }), make({ ios: [] }), make({ ios: ['list', 'list'] }),
    make({ ios: ['../escape'] }), make({ ios: ['a'.repeat(65)] }), make({ ios: Array.from({ length: 21 }, (_, i) => 'a' + i) }),
    make({ ios: ['list'] }, { ios: '../escape' })]) {
    assert.equal(validate(invalid), false);
    assert.equal(normalizeIndex(invalid, options).dropped, 1);
  }
  assert.equal(normalizeIndex(make({ android: ['list'] }), options).dropped, 1);
  assert.equal(normalizeIndex(make({ ios: ['list'] }, { android: 'phone' }), options).dropped, 1);
});
