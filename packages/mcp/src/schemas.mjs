import { z } from 'zod';
import { RULE_CODES } from '../../core/src/lint/rules.mjs';
import { COLOR_MODES, RADIUS_PRESET_NAMES } from '../../core/src/theme.mjs';
import { FINDINGS } from '../../cli/src/render-check.mjs';
import { MAX_ACTIONS } from '../../cli/src/page-bridge.mjs';
import { REMOTE_KINDS } from '../../core/src/registry-index.mjs';

const nonempty = z.string().min(1).regex(/\S/, 'Must contain non-whitespace text.');
const version = nonempty;
const status = z.enum(['draft', 'stable', 'deprecated']);
const platform = z.enum(['web', 'ios', 'android']);
// A range Slider takes a list of numbers, a multiple ToggleGroup a list of values, a range DatePicker { from, to }.
const bridgeValue = z.union([z.string().max(10000), z.number(), z.boolean(), z.null(),
  z.array(z.union([z.number(), z.string().max(200)])).max(100),
  z.strictObject({ from: z.string().max(40), to: z.string().max(40).optional() })])
  .describe('The action\'s value: text, a number, true or false, null, a list such as [20, 80], or a date range such as {"from":"2026-01-05","to":"2026-01-09"}.');
const pagination = { cursor: nonempty.optional(), limit: z.number().int().min(1).max(100).optional() };
const seed = z.strictObject({
  accent: z.string().regex(/^#(?:[\da-f]{3}|[\da-f]{6})$/i).optional(),
  'gray-tint': z.number().min(0).max(1).optional(),
  'radius-base': z.union([z.enum(RADIUS_PRESET_NAMES),
    z.string().regex(/^(?:\d+(?:\.\d+)?|\.\d+)px$/).refine(value => {
      const n = Number(value.slice(0, -2));
      return Number.isFinite(n) && !/[eE]/.test(String(n));
    }, 'Use a finite non-negative decimal px value.')]).optional(),
});
const sourceFile = z.strictObject({ path: nonempty.describe('Display label only; never read from disk.'),
  content: z.string().max(1048576).refine(value => Buffer.byteLength(value, 'utf8') <= 1048576, 'Source exceeds 1 MiB.') });

export const inputSchemas = Object.freeze({
  list_components: z.strictObject({ category: nonempty.optional(), status: status.optional(), platform: platform.optional(), ...pagination }),
  search: z.strictObject({ query: nonempty.max(500), kind: z.enum(['all', 'component', 'token', 'rule', ...REMOTE_KINDS]).optional(), platform: platform.optional(), ...pagination }),
  get_component: z.strictObject({ name: nonempty, platform: platform.optional(), includeSource: z.boolean().optional() }),
  get_skill_file: z.strictObject({ path: nonempty.optional() }),
  generate_theme: z.strictObject({ seed, colorMode: z.enum(COLOR_MODES).optional() }),
  lint: z.strictObject({ files: z.array(sourceFile).max(500).optional(), paths: z.array(nonempty).min(1).max(500).optional(),
    rules: z.array(z.enum(RULE_CODES)).optional() }).superRefine((value, ctx) => {
    if ((value.files === undefined) === (value.paths === undefined)) ctx.addIssue({ code: 'custom', message: 'Supply exactly one of files or paths.' });
    if (value.files && new Set(value.files.map(file => file.path)).size !== value.files.length) ctx.addIssue({ code: 'custom', message: 'File display labels must be unique.' });
  }).meta({ oneOf: [{ required: ['files'], not: { required: ['paths'] } }, { required: ['paths'], not: { required: ['files'] } }] }),
  check_page: z.strictObject({ url: nonempty.max(2048).describe('A page of the app running on this computer, such as http://localhost:3000/.') }),
  operate_page: z.strictObject({ url: nonempty.max(2048).describe('A page of the app running on this computer that mounts AgentBridge, such as http://localhost:3000/settings.'),
    actions: z.array(z.strictObject({ name: nonempty.max(200).describe('A control name from the snapshot, such as Email alerts.'),
      action: nonempty.max(40).describe('One of the actions the snapshot lists for the control: such as setValue, clear, toggle, setChecked, select, stepUp, stepDown, press or follow.'),
      value: bridgeValue.optional() })).max(MAX_ACTIONS).optional()
      .describe('Actions to run in order. Leave out to only read the snapshot.') }),
});

const strings = z.array(z.string());
const point = z.strictObject({ line: z.number().int().min(1), column: z.number().int().min(1) });
const offsets = z.strictObject({ start: z.number().int().min(0), end: z.number().int().min(0) });
const fix = z.strictObject({ start: z.number().int().min(0), end: z.number().int().min(0), replacement: z.string() });
const diagnostic = z.strictObject({ code: nonempty, severity: z.enum(['error', 'warning']), message: nonempty,
  file: z.string().optional(), offsets: offsets.optional(), range: z.strictObject({ start: point, end: point }).optional(),
  suggestions: strings.max(3), fix: fix.nullable() });
const count = z.number().int().min(0);
const dependencyCount = z.strictObject({ npm: z.strictObject({ direct: count, total: count }),
  registry: z.strictObject({ direct: count, total: count }) });
const spec = z.object({ name: nonempty, status, examples: z.array(z.object({ title: z.string(), code: z.string() }).passthrough()) }).passthrough();
const summary = z.object({ name: nonempty, type: z.literal('registry:ui'), title: z.string(), description: z.string(),
  categories: strings, dependencies: strings, registryDependencies: strings, dependencyCount, status,
  usage: z.strictObject({ when: strings, whenNot: strings }) }).passthrough();
const file = z.strictObject({ path: nonempty, content: z.string(), type: nonempty, target: nonempty.optional() });
const nativeLifecycle = z.enum(['draft', 'pilot', 'stable', 'deprecated']);
const nativeInfo = z.strictObject({
  status: z.strictObject({ ios: nativeLifecycle.optional(), android: nativeLifecycle.optional() }),
  deferred: z.record(z.string().regex(/^[a-z][a-zA-Z0-9]*$/), z.array(nonempty).min(1)),
  dataVersion: version,
  source: z.strictObject({ path: nonempty, content: z.string() }).optional(),
});
// Remote warnings sit in data, because a successful envelope has no diagnostics. Present only when there is one.
const warnings = z.array(diagnostic).max(100).optional();
const page = item => z.strictObject({ dataVersion: version, items: z.array(item).max(100), nextCursor: nonempty.nullable(), warnings });
const score = z.number().int().min(1).max(3);
const catalogSearchRecord = z.strictObject({ kind: z.enum(['component', 'token', 'rule']), name: nonempty,
  description: z.string(), title: z.string().optional(), categories: strings.optional(), dependencyCount: dependencyCount.optional(), score });

// Entries from remote registry indexes: untrusted text, labelled with where it came from. Never source code.
const remoteKind = z.enum(REMOTE_KINDS);
const access = z.enum(['key', 'open']);
const remoteSource = z.strictObject({ registry: nonempty, index: nonempty, trust: z.literal('untrusted') });
const remoteBase = { platforms: z.array(z.enum(['web', 'ios', 'android'])).min(1).optional(), name: nonempty, namespace: nonempty, kind: remoteKind, title: nonempty, item: nonempty, access, source: remoteSource };
const remoteListRecord = z.strictObject({ ...remoteBase, summary: nonempty, useWhen: strings });
const remoteSearchRecord = z.strictObject({ ...remoteBase, description: nonempty, score });
const shell = nonempty;
const remoteDetail = z.strictObject({ ...remoteBase, summary: nonempty, useWhen: strings, avoidWhen: strings.optional(),
  preview: z.strictObject({ image: nonempty.optional(), video: nonempty.optional() }).optional(),
  usage: z.strictObject({ api: nonempty, example: nonempty }), needs: z.strictObject({ client: z.boolean(), npm: strings }), guide: nonempty.optional(),
  recipe: z.strictObject({ shell: shell.optional(), shells: z.array(shell).optional(), layout: nonempty.optional(),
    regions: z.array(z.strictObject({ region: nonempty, components: strings })) }).optional(),
  appliesTo: z.enum(['attribute', 'wrapper', 'hook', 'component']).optional(), reducedMotion: nonempty.optional(), forcedColors: nonempty.optional(),
  installCommand: nonempty, keyAvailable: z.boolean(), signIn: nonempty.nullable(), dataVersion: version, warnings });
const tokenMap = z.record(z.string(), z.union([z.string(), z.number()]));
const dataSchemas = {
  list_components: page(z.union([summary, remoteListRecord])),
  search: page(z.union([catalogSearchRecord, remoteSearchRecord])),
  get_component: z.union([summary.extend({ spec, files: z.array(file).optional(), dataVersion: version, installCommand: nonempty,
    destinations: z.array(z.strictObject({ sourcePath: nonempty, target: nonempty })), native: nativeInfo }), remoteDetail]),
  get_skill_file: z.strictObject({ path: nonempty, content: nonempty, references: z.array(nonempty).optional() }),
  generate_theme: z.strictObject({ schemaVersion: z.literal(1), dataVersion: version, seed, colorMode: z.enum(COLOR_MODES),
    modes: z.strictObject({ dark: tokenMap, light: tokenMap }), touch: tokenMap,
    artifacts: z.array(z.strictObject({ path: nonempty, content: z.string() })),
    checks: z.array(z.object({ mode: z.enum(['dark', 'light']), token: nonempty, on: nonempty,
      metric: nonempty, value: z.union([z.number(), z.string()]), min: z.union([z.number(), z.string()]), pass: z.boolean() }).passthrough()) }),
  lint: z.strictObject({ schemaVersion: z.literal(1), dataVersion: version, checkedFiles: strings.max(500),
    diagnostics: z.array(diagnostic).max(1000), coverage: z.strictObject({ staticSites: z.number().int().min(0),
      dynamicSites: z.number().int().min(0), parseFailures: z.number().int().min(0), limitFailures: z.number().int().min(0) }) }),
};

const finding = z.strictObject({ name: z.enum(FINDINGS),
  where: z.string(), note: z.string() });
dataSchemas.check_page = z.strictObject({ screenshotsDir: nonempty,
  pages: z.array(z.strictObject({ url: nonempty, view: z.enum(['desktop', 'phone']), theme: z.enum(['dark', 'light']),
    screenshot: nonempty, findings: z.array(finding) })).max(4) });

const bridgeEntry = z.strictObject({ name: nonempty, kind: nonempty, state: z.record(z.string(), z.unknown()), actions: strings, disabled: z.boolean() });
const bridgeResult = z.strictObject({ name: nonempty, action: nonempty, ok: z.boolean(), reason: nonempty.optional(), message: z.string().optional(), busy: z.literal(true).optional() });
dataSchemas.operate_page = z.strictObject({ url: nonempty, bridge: z.boolean(), message: nonempty.optional(), busy: z.literal(true).optional(),
  controls: z.array(bridgeEntry).max(1000), results: z.array(bridgeResult).max(MAX_ACTIONS), after: z.array(bridgeEntry).max(1000).optional() });

function envelope(data) {
  return z.strictObject({ schemaVersion: z.literal(1), dataVersion: version, ok: z.boolean(),
    data: data.nullable(), diagnostics: z.array(diagnostic).max(1000) }).superRefine((value, ctx) => {
    if (value.ok ? value.data === null || value.diagnostics.length !== 0 : value.data !== null || value.diagnostics.length === 0) {
      ctx.addIssue({ code: 'custom', message: 'Success requires data and no envelope diagnostics; failure requires null data and diagnostics.' });
    }
  }).meta({ anyOf: [
    { properties: { ok: { const: true }, data: { not: { type: 'null' } }, diagnostics: { maxItems: 0 } } },
    { properties: { ok: { const: false }, data: { type: 'null' }, diagnostics: { minItems: 1 } } },
  ] });
}

export const outputSchemas = Object.freeze(Object.fromEntries(Object.entries(dataSchemas).map(([name, data]) => [name, envelope(data)])));
