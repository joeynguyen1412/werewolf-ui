import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import Ajv from 'ajv';
import { consumer } from './helpers/consumer.mjs';
import { createCore } from '../../core/src/index.mjs';
import { runCli } from '../src/run.mjs';
import { formatGithubAnnotations } from '../src/output.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
const source = '\uFEFF// 😀 keep #fff\r\nexport const App = () => <div className="text-text-primry" style={{ color: "#123456" }} />;\r\n';
async function appFixture(t) {
  const app = await consumer(t);
  await app.write('src/App.tsx', source);
  return { app, io: { cwd: app.root, core } };
}

test('lint reads selected files without writes and JSON contains exactly one result with real diagnostics', async t => {
  const { app, io } = await appFixture(t);
  let stdout = '', stderr = '';
  const response = await runCli(['lint', 'src/App.tsx', '--json', '--yes'], { ...io,
    stdout: { write: value => stdout += value }, stderr: { write: value => stderr += value } });
  assert.equal(response.exitCode, 1, JSON.stringify(response));
  assert.equal(response.result.ok, false);
  assert.deepEqual(JSON.parse(stdout), response.result);
  assert.equal(stderr, '');
  assert.deepEqual(response.result.data.checkedFiles, ['src/App.tsx']);
  assert.deepEqual(response.result.data.changedFiles, []);
  assert.deepEqual(response.result.diagnostics.map(d => d.code), ['WW_TOKEN_UNKNOWN', 'WW_COLOR_LITERAL']);
  const typo = response.result.diagnostics[0];
  assert.equal(source.slice(typo.offsets.start, typo.offsets.end), 'text-text-primry');
  assert.equal(typo.range.start.line, 2);
  assert.equal(await app.read('src/App.tsx'), source);
});

test('fix commits only proven repairs, preserves bytes and second pass performs no edits', async t => {
  const { app, io } = await appFixture(t);
  const first = await runCli(['lint', 'src/App.tsx', '--fix', '--json'], io);
  assert.equal(first.exitCode, 1, JSON.stringify(first));
  assert.deepEqual(first.result.data.changedFiles, ['src/App.tsx']);
  assert.equal(first.result.data.applied.length, 1);
  assert.equal(first.result.data.remaining.length, 1);
  assert.equal(first.result.diagnostics[0].code, 'WW_COLOR_LITERAL');
  const repaired = source.replace('text-text-primry', 'text-text-primary');
  assert.equal(await app.read('src/App.tsx'), repaired);
  assert.equal(repaired.slice(first.result.diagnostics[0].offsets.start, first.result.diagnostics[0].offsets.end), '#123456');
  const second = await runCli(['lint', 'src/App.tsx', '--fix', '--yes'], io);
  assert.equal(second.exitCode, 1);
  assert.deepEqual(second.result.data.changedFiles, []);
  assert.deepEqual(second.result.data.applied, []);
  assert.equal(await app.read('src/App.tsx'), repaired);
});

test('default scanning excludes generated theme, build output and ignored files; explicit selection honors ignores', async t => {
  const { app, io } = await appFixture(t);
  assert.equal((await runCli(['init', '--yes'], io)).exitCode, 0);
  await app.write('.gitignore', 'ignored.tsx\n');
  await app.write('ignored.tsx', source);
  await app.write('dist/hidden.tsx', source);
  const result = await runCli(['lint', '--json'], io);
  assert.deepEqual(result.result.data.checkedFiles, ['src/App.tsx', 'src/index.css']);
  assert.deepEqual((await runCli(['lint', 'ignored.tsx'], io)).result.data.checkedFiles, []);
});

test('warnings exit zero, errors exit one and invalid options/configuration exit two', async t => {
  const { app, io } = await appFixture(t);
  await app.write('src/App.tsx', 'const x = <div className={dynamic} />;');
  const warning = await runCli(['lint', 'src/App.tsx'], io);
  assert.equal(warning.exitCode, 0);
  assert.equal(warning.result.ok, true);
  assert.equal(warning.result.data.coverage.dynamicSites, 1);
  assert.equal(warning.result.diagnostics[0].code, 'WW_DYNAMIC');
  for (const args of [['--overwrite', 'src/App.tsx'], ['--unknown'], ['--cwd'], ['--fix', '--fix'], ['--seed', 'a.json'], ['--cwd', app.root, '--cwd', app.root]]) {
    assert.equal((await runCli(['lint', ...args], io)).exitCode, 2, JSON.stringify(args));
  }
  assert.equal((await runCli(['lint', '../escape.tsx'], io)).exitCode, 2);
  await app.write('werewolf.json', { schemaVersion: 99 });
  assert.equal((await runCli(['lint'], io)).exitCode, 2);
});

test('human output shows file, location, diagnostics, suggestions, coverage and changes', async t => {
  const { io } = await appFixture(t);
  let stdout = '', stderr = '';
  await runCli(['lint', 'src/App.tsx', '--fix'], { ...io, stdout: { write: value => stdout += value }, stderr: { write: value => stderr += value } });
  assert.match(stdout, /Checked 1 file/);
  assert.match(stdout, /src\/App.tsx/);
  assert.match(stdout, /coverage/i);
  assert.match(stderr, /src\/App.tsx:2:\d+.*WW_COLOR_LITERAL/);
  assert.match(stderr, /Suggestions:/);
});

test('fix refuses analysis that introduces a parser failure before any file is written', async t => {
  const { app, io } = await appFixture(t);
  const originalLint = core.lint;
  let passes = 0;
  const fakeCore = { ...core, lint: async options => {
    const result = await originalLint(options);
    if (++passes === 1) result.diagnostics[0].fix.replacement = '"';
    return result;
  } };
  const result = await runCli(['lint', 'src/App.tsx', '--fix'], { ...io, core: fakeCore });
  assert.equal(result.result.diagnostics[0].code, 'WW_FIX_PARSE');
  assert.equal(await app.read('src/App.tsx'), source);
});

test('concurrent source changes produce WW_CONFLICT and preserve the concurrent edit', async t => {
  const { app, io } = await appFixture(t);
  const concurrent = source + '// concurrent edit\r\n';
  let passes = 0;
  const fakeCore = { ...core, lint: async options => {
    const report = await core.lint(options);
    if (++passes === 1) await app.write('src/App.tsx', concurrent);
    return report;
  } };
  const result = await runCli(['lint', 'src/App.tsx', '--fix'], { ...io, core: fakeCore });
  assert.equal(result.result.diagnostics[0].code, 'WW_CONFLICT');
  assert.equal(await app.read('src/App.tsx'), concurrent);
});

test('failed second file commit rolls back the first without touching seed or unrelated files', async t => {
  const { app, io } = await appFixture(t);
  await app.write('src/B.tsx', source);
  let renames = 0;
  const result = await runCli(['lint', 'src', '--fix'], { ...io, fs: { ...fs, rename: async (...args) => {
    if (++renames === 2) throw new Error('fixture commit failure');
    return fs.rename(...args);
  } } });
  assert.equal(result.result.diagnostics[0].code, 'WW_WRITE');
  assert.equal(await app.read('src/App.tsx'), source);
  assert.equal(await app.read('src/B.tsx'), source);
  assert.ok((await fs.readdir(path.join(app.root, 'src'))).every(file => !file.includes('.werewolf-')));
});

test('cancellation returns 130 with one operational JSON result', async t => {
  const { io } = await appFixture(t);
  const controller = new AbortController();
  controller.abort();
  const result = await runCli(['lint', '--fix', '--json'], { ...io, signal: controller.signal });
  assert.equal(result.exitCode, 130);
  assert.equal(result.result.diagnostics[0].code, 'WW_CANCELLED');
});

test('oversized and unparseable inputs remain errors and prevent a partial fix transaction', async t => {
  const { app, io } = await appFixture(t);
  await app.write('src/huge.tsx', ' '.repeat(1048577));
  const oversized = await runCli(['lint', 'src', '--fix'], io);
  assert.equal(oversized.exitCode, 1);
  assert.equal(oversized.result.data.coverage.limitFailures, 1);
  assert.deepEqual(oversized.result.data.changedFiles, []);
  assert.equal(await app.read('src/App.tsx'), source);
  await fs.unlink(path.join(app.root, 'src/huge.tsx'));
  await app.write('src/broken.tsx', 'const x = <div');
  const broken = await runCli(['lint', 'src', '--fix'], io);
  assert.ok(broken.result.diagnostics.some(d => d.code === 'WW_PARSE'));
  assert.deepEqual(broken.result.data.changedFiles, []);
});

test('lint uses the consumer seed while leaving that seed and managed ownership intact', async t => {
  const { app, io } = await appFixture(t);
  assert.equal((await runCli(['init'], io)).exitCode, 0);
  assert.equal((await runCli(['theme', '--accent', '#7c5cff'], io)).exitCode, 0);
  const seed = await app.read('tokens/seed.json');
  const ledger = await app.read('.werewolf/managed.json');
  let receivedSeed;
  const inspecting = { ...core, lint: options => { receivedSeed = options.options.seed; return core.lint(options); } };
  await runCli(['lint', 'src/App.tsx', '--fix'], { ...io, core: inspecting });
  assert.equal(receivedSeed.accent, '#7c5cff');
  assert.equal(await app.read('tokens/seed.json'), seed);
  assert.equal(await app.read('.werewolf/managed.json'), ledger);
});

test('a newly created ignore policy conflicts with the scan before source changes', async t => {
  const { app, io } = await appFixture(t);
  let passes = 0;
  const changing = { ...core, lint: async options => {
    const report = await core.lint(options);
    if (++passes === 1) await app.write('.gitignore', 'src/App.tsx\n');
    return report;
  } };
  const result = await runCli(['lint', 'src/App.tsx', '--fix'], { ...io, core: changing });
  assert.equal(result.result.diagnostics[0].code, 'WW_CONFLICT');
  assert.equal(await app.read('src/App.tsx'), source);
});

test('cancellation after first commit rolls back with cancellation-independent filesystem operations', async t => {
  const { app, io } = await appFixture(t);
  await app.write('src/B.tsx', source);
  const controller = new AbortController();
  let renames = 0;
  const result = await runCli(['lint', 'src', '--fix'], { ...io, signal: controller.signal, fs: { ...fs,
    rename: async (...args) => {
      await fs.rename(...args);
      if (++renames === 1) controller.abort();
    } } });
  assert.equal(result.exitCode, 130);
  assert.equal(await app.read('src/App.tsx'), source);
  assert.equal(await app.read('src/B.tsx'), source);
});

test('physical source ancestors changing between analysis and write fail even with identical bytes', async t => {
  const { app, io } = await appFixture(t);
  await fs.cp(path.join(app.root, 'src'), path.join(app.root, 'other-src'), { recursive: true });
  let passes = 0;
  const changing = { ...core, lint: async options => {
    const report = await core.lint(options);
    if (++passes === 1) {
      await fs.rename(path.join(app.root, 'src'), path.join(app.root, 'saved-src'));
      await fs.symlink('other-src', path.join(app.root, 'src'));
    }
    return report;
  } };
  const result = await runCli(['lint', 'src/App.tsx', '--fix'], { ...io, core: changing });
  assert.equal(result.result.diagnostics[0].code, 'WW_PATH');
  assert.equal(await app.read('saved-src/App.tsx'), source);
  assert.equal(await app.read('other-src/App.tsx'), source);
});

test('combined loader and analyzer diagnostics are capped with explicit truncation and a failing exit', async t => {
  const { app, io } = await appFixture(t);
  await fs.symlink('src/App.tsx', path.join(app.root, 'alias.tsx'));
  const warnings = { ...core, lint: async options => ({
    schemaVersion: 1, dataVersion: 'fixture', checkedFiles: options.files.map(file => file.path),
    coverage: { staticSites: 0, dynamicSites: 1000, parseFailures: 0, limitFailures: 0 },
    diagnostics: Array.from({ length: 1000 }, (_, index) => ({ code: 'WW_DYNAMIC', severity: 'warning', file: 'src/App.tsx',
      offsets: { start: index, end: index }, range: { start: { line: 1, column: 1 }, end: { line: 1, column: 1 } }, message: 'Fixture unresolved style.', suggestions: [], fix: null })),
  }) };
  const result = await runCli(['lint', '--fix'], { ...io, core: warnings });
  assert.equal(result.result.diagnostics.length, 1000);
  assert.equal(result.result.diagnostics.at(-1).code, 'WW_TRUNCATED');
  assert.equal(result.exitCode, 1);
  assert.deepEqual(result.result.data.changedFiles, []);
});

test('stored output changes between project detection and source loading cannot make lint edit generated output', async t => {
  const { app, io } = await appFixture(t);
  assert.equal((await runCli(['init'], io)).exitCode, 0);
  const config = JSON.parse(await app.read('werewolf.json'));
  let changed = false;
  const result = await runCli(['lint', 'src/App.tsx', '--fix'], { ...io, fs: { ...fs, readFile: async (file, ...args) => {
    if (!changed && String(file).endsWith('werewolf.json')) {
      changed = true;
      await app.write('werewolf.json', { ...config, output: 'src/App.tsx' });
    }
    return fs.readFile(file, ...args);
  } } });
  assert.equal(result.result.diagnostics[0].code, 'WW_CONFLICT');
  assert.equal(await app.read('src/App.tsx'), source);
});

for (const [label, prepare] of [
  ['no lockfile and no packageManager field', async () => {}],
  ['several lockfiles', async app => { await app.write('package-lock.json', '{"lockfileVersion":3}\n'); await app.write('yarn.lock', ''); }],
  ['an unsupported packageManager field', async app => {
    const manifest = JSON.parse(await app.read('package.json'));
    await app.write('package.json', { ...manifest, packageManager: 'unsupported@1.0.0' });
  }],
]) {
  test(`lint before init needs no package manager: ${label}`, async t => {
    const app = await consumer(t);
    await fs.rm(path.join(app.root, 'package-lock.json'));
    await prepare(app);
    await app.write('src/App.tsx', 'export const App = () => <div className="p-md text-text-primary" />;\n');
    const response = await runCli(['lint', 'src', '--json'], { cwd: app.root, core });
    assert.equal(response.exitCode, 0, JSON.stringify(response.result.diagnostics));
    assert.deepEqual(response.result.data.checkedFiles, ['src/App.tsx', 'src/index.css']);
    await assert.rejects(fs.access(path.join(app.root, 'werewolf.json')));
  });
}

test('init still requires a package-manager choice without a lockfile', async t => {
  const app = await consumer(t);
  await fs.rm(path.join(app.root, 'package-lock.json'));
  const response = await runCli(['init', '--yes', '--json'], { cwd: app.root, core });
  assert.equal(response.exitCode, 2);
  assert.equal(response.result.diagnostics[0].code, 'WW_PROJECT_CONFIG');
  assert.match(response.result.diagnostics[0].message, /--package-manager/);
});

const SARIF_2_1_0_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['$schema', 'version', 'runs'],
  properties: {
    $schema: { const: 'https://json.schemastore.org/sarif-2.1.0.json' },
    version: { const: '2.1.0' },
    runs: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['tool', 'results'],
        properties: {
          tool: {
            type: 'object',
            additionalProperties: false,
            required: ['driver'],
            properties: {
              driver: {
                type: 'object',
                additionalProperties: false,
                required: ['name', 'version', 'rules'],
                properties: {
                  name: { type: 'string', minLength: 1 },
                  version: { type: 'string', minLength: 1 },
                  informationUri: { type: 'string', minLength: 1 },
                  rules: {
                    type: 'array',
                    items: {
                      type: 'object',
                      additionalProperties: false,
                      required: ['id', 'shortDescription'],
                      properties: {
                        id: { type: 'string', minLength: 1 },
                        shortDescription: {
                          type: 'object',
                          additionalProperties: false,
                          required: ['text'],
                          properties: { text: { type: 'string', minLength: 1 } },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          results: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['ruleId', 'level', 'message'],
              properties: {
                ruleId: { type: 'string', minLength: 1 },
                level: { enum: ['none', 'note', 'warning', 'error'] },
                message: {
                  type: 'object',
                  additionalProperties: false,
                  required: ['text'],
                  properties: { text: { type: 'string', minLength: 1 } },
                },
                locations: {
                  type: 'array',
                  minItems: 1,
                  items: {
                    type: 'object',
                    additionalProperties: false,
                    required: ['physicalLocation'],
                    properties: {
                      physicalLocation: {
                        type: 'object',
                        additionalProperties: false,
                        required: ['artifactLocation'],
                        properties: {
                          artifactLocation: {
                            type: 'object',
                            additionalProperties: false,
                            required: ['uri'],
                            properties: { uri: { type: 'string', minLength: 1 } },
                          },
                          region: {
                            type: 'object',
                            additionalProperties: false,
                            required: ['startLine', 'startColumn'],
                            properties: {
                              startLine: { type: 'integer', minimum: 1 },
                              startColumn: { type: 'integer', minimum: 1 },
                              endLine: { type: 'integer', minimum: 1 },
                              endColumn: { type: 'integer', minimum: 1 },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};
const validateSarif = new Ajv({ allErrors: true, strict: true }).compile(SARIF_2_1_0_SCHEMA);

test('lint --format sarif produces a valid SARIF 2.1.0 golden log on findings and empty results on clean runs', async t => {
  const app = await consumer(t);
  await app.write('src/Fixture.tsx', [
    'export const Fixture = ({ dynamic }: { dynamic: string }) => (',
    '  <div className="p-4" data-x={dynamic}>',
    '    <span className={dynamic} />',
    '  </div>',
    ');',
    '',
  ].join('\n'));
  let stdout = '', stderr = '';
  const response = await runCli(['lint', 'src/Fixture.tsx', '--format', 'sarif'], {
    cwd: app.root,
    core,
    version: '1.2.3-test',
    stdout: { write: value => stdout += value },
    stderr: { write: value => stderr += value },
  });
  assert.equal(response.exitCode, 1);
  assert.equal(stderr, '');
  const sarif = JSON.parse(stdout);
  assert.equal(validateSarif(sarif), true, JSON.stringify(validateSarif.errors));
  assert.deepEqual(sarif, {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [
      {
        tool: {
          driver: {
            name: 'werewolf-ui',
            version: '1.2.3-test',
            informationUri: 'https://www.werewolf-ui.dev/docs/cli',
            rules: [
              {
                id: 'WW_DYNAMIC',
                shortDescription: { text: 'A style expression that cannot be resolved statically.' },
              },
              {
                id: 'WW_SPACING',
                shortDescription: { text: 'Numeric or arbitrary spacing where a spacing token is required.' },
              },
            ],
          },
        },
        results: [
          {
            ruleId: 'WW_SPACING',
            level: 'error',
            message: { text: 'Use spacing tokens for padding, margin, gap and space. Suggestions: p-4xl, p-lg, p-md' },
            locations: [
              {
                physicalLocation: {
                  artifactLocation: { uri: 'src/Fixture.tsx' },
                  region: { startLine: 2, startColumn: 19, endLine: 2, endColumn: 22 },
                },
              },
            ],
          },
          {
            ruleId: 'WW_DYNAMIC',
            level: 'warning',
            message: { text: 'Cannot statically resolve this style expression. Use a literal or inspect its runtime styles separately.' },
            locations: [
              {
                physicalLocation: {
                  artifactLocation: { uri: 'src/Fixture.tsx' },
                  region: { startLine: 3, startColumn: 22, endLine: 3, endColumn: 29 },
                },
              },
            ],
          },
        ],
      },
    ],
  });

  await app.write('src/Clean.tsx', 'export const Clean = () => <div className="p-md text-text-primary" />;\n');
  let cleanOut = '', cleanErr = '';
  const clean = await runCli(['lint', 'src/Clean.tsx', '--format', 'sarif'], {
    cwd: app.root,
    core,
    version: '1.2.3-test',
    stdout: { write: value => cleanOut += value },
    stderr: { write: value => cleanErr += value },
  });
  assert.equal(clean.exitCode, 0);
  assert.equal(cleanErr, '');
  const cleanSarif = JSON.parse(cleanOut);
  assert.equal(validateSarif(cleanSarif), true, JSON.stringify(validateSarif.errors));
  assert.deepEqual(cleanSarif.runs[0].tool.driver.rules, []);
  assert.deepEqual(cleanSarif.runs[0].results, []);
});

test('lint --format github produces golden workflow annotations and escapes special characters', async t => {
  const app = await consumer(t);
  await app.write('src/Fixture.tsx', [
    'export const Fixture = ({ dynamic }: { dynamic: string }) => (',
    '  <div className="p-4">',
    '    <span className={dynamic} />',
    '  </div>',
    ');',
    '',
  ].join('\n'));
  let stdout = '', stderr = '';
  const response = await runCli(['lint', 'src/Fixture.tsx', '--format', 'github'], {
    cwd: app.root,
    core,
    stdout: { write: value => stdout += value },
    stderr: { write: value => stderr += value },
  });
  assert.equal(response.exitCode, 1);
  assert.equal(stderr, '');
  assert.equal(stdout, [
    '::error file=src/Fixture.tsx,line=2,col=19,title=WW_SPACING::Use spacing tokens for padding, margin, gap and space. Suggestions: p-4xl, p-lg, p-md',
    '::warning file=src/Fixture.tsx,line=3,col=22,title=WW_DYNAMIC::Cannot statically resolve this style expression. Use a literal or inspect its runtime styles separately.',
    '',
  ].join('\n'));

  const escaped = formatGithubAnnotations({
    diagnostics: [{
      code: 'WW_COLOR_LITERAL',
      severity: 'error',
      file: 'src/a,b:c%d.tsx',
      range: { start: { line: 4, column: 2 }, end: { line: 4, column: 10 } },
      message: '100% bad\r\nnext line',
      suggestions: [],
    }],
  });
  assert.equal(escaped, '::error file=src/a%2Cb%3Ac%25d.tsx,line=4,col=2,title=WW_COLOR_LITERAL::100%25 bad%0D%0Anext line\n');

  await app.write('src/Clean.tsx', 'export const Clean = () => <div className="p-md" />;\n');
  let cleanOut = '', cleanErr = '';
  const clean = await runCli(['lint', 'src/Clean.tsx', '--format', 'github'], {
    cwd: app.root,
    core,
    stdout: { write: value => cleanOut += value },
    stderr: { write: value => cleanErr += value },
  });
  assert.equal(clean.exitCode, 0);
  assert.equal(cleanOut, '');
  assert.equal(cleanErr, '');
});

test('lint --format json matches --json and combining --json with another --format exits 2 with WW_ARGUMENT', async t => {
  const { io } = await appFixture(t);
  let jsonOut = '', formatOut = '', stderr = '';
  const a = await runCli(['lint', 'src/App.tsx', '--json'], {
    ...io, stdout: { write: v => jsonOut += v }, stderr: { write: v => stderr += v },
  });
  const b = await runCli(['lint', 'src/App.tsx', '--format', 'json'], {
    ...io, stdout: { write: v => formatOut += v }, stderr: { write: v => stderr += v },
  });
  assert.equal(a.exitCode, 1);
  assert.equal(b.exitCode, 1);
  assert.equal(formatOut, jsonOut);
  assert.equal(stderr, '');

  const same = await runCli(['lint', 'src/App.tsx', '--json', '--format', 'json'], io);
  assert.equal(same.exitCode, 1);

  for (const args of [
    ['--json', '--format', 'sarif'],
    ['--json', '--format', 'github'],
    ['--json', '--format', 'text'],
    ['--format', 'xml'],
    ['--format'],
    ['--format', 'sarif', '--format', 'github'],
    ['--report-unused-ignores', '--report-unused-ignores'],
  ]) {
    const bad = await runCli(['lint', ...args], io);
    assert.equal(bad.exitCode, 2, JSON.stringify(args));
    assert.equal(bad.result.diagnostics[0].code, 'WW_ARGUMENT', JSON.stringify(args));
  }
});

test('lint --report-unused-ignores and --fix preserve ignore comments and waived findings', async t => {
  const app = await consumer(t);
  const content = [
    '// werewolf-lint-disable-next-line WW_TOKEN_UNKNOWN: keep legacy class',
    'export const Keep = () => <div className="text-text-primry" />;',
    '// werewolf-lint-disable-next-line WW_SPACING: stale waiver',
    'export const Stale = () => <div className="p-md" />;',
    '',
  ].join('\n');
  await app.write('src/Ignores.tsx', content);

  const withoutFlag = await runCli(['lint', 'src/Ignores.tsx', '--json'], { cwd: app.root, core });
  assert.equal(withoutFlag.exitCode, 0);
  assert.deepEqual(withoutFlag.result.diagnostics, []);

  const withFlag = await runCli(['lint', 'src/Ignores.tsx', '--report-unused-ignores', '--json'], { cwd: app.root, core });
  assert.equal(withFlag.exitCode, 0);
  assert.deepEqual(withFlag.result.diagnostics.map(d => [d.code, d.severity, d.range.start.line]), [
    ['WW_IGNORE_UNUSED', 'warning', 3],
  ]);

  const fixed = await runCli(['lint', 'src/Ignores.tsx', '--fix', '--report-unused-ignores', '--json'], { cwd: app.root, core });
  assert.equal(fixed.exitCode, 0);
  assert.deepEqual(fixed.result.data.changedFiles, []);
  assert.equal(await app.read('src/Ignores.tsx'), content);
});
