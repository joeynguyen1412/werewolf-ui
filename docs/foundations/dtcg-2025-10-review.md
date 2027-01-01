# Design Tokens 2025.10 review of the token JSON

Milestone M1.4 of the AX roadmap. This report changes no token, build code or output format.

| | |
| --- | --- |
| Reviewed commit | `7852d3487492f697440fa385dad8aa3aa0d17aa6` (`main`, 2027-01-01) |
| Format module | [Design Tokens Format Module 2025.10](https://w3c.github.io/cg-reports/design-tokens/CG-FINAL-format-20251028/) |
| Color module | [Design Tokens Color Module 2025.10](https://w3c.github.io/cg-reports/design-tokens/CG-FINAL-color-20251028/) |
| Spec source read | `w3c/cg-reports` at `28bbd69` (the repository that publishes the two pages) |
| Build tool | `style-dictionary` 5.8.0 as installed; 5.8.1, the latest release, gives the same trial results |
| Values counted | Default seed, by script ([appendix](#appendix-the-check-script)). The violet fixture and the `sharp`, `round`, `pill` and `6px` radius seeds give the same counts per type and result, except that the violet fixture types `radius-base` as `dimension` with the string `"8px"` |

Section numbers below are `F §` for the Format module and `C §` for the Color module. The Resolver module of the same release was not reviewed.

## 1. Conclusion

No layer conforms to 2025.10. The files use the DTCG shape (`$value`, `$type`, `{references}`), but most values are written as CSS strings.

| Layer | Conforms | Tokens that pass | Why not |
| --- | --- | --- | --- |
| `tokens/seed.json` | No | 1 of 3 | Hex string color; `$type: "string"` is not a type |
| `tokens/alias.json` | No | 0 of 292 read alone; 32 of 292 with `_derived` merged in | Every reference points outside the file; the resolved values are CSS strings; `$type: "easing"` is not a type |
| `tokens/chart-palette.json` | Not a token file | 0 tokens | It is a list of hue names, which is fine for a setting |
| `_derived` (in memory, never shipped) | No | 31 of 283 per mode | Same string values; one wrong `$type` |
| `json/light.json`, `json/dark.json` | Not token files | 0 tokens | A flat `name -> value` map with no `$value` or `$type`; a 2025.10 reader finds no token in its 292 entries |

Nothing Werewolf ships to web, iOS or Android is wrong because of this. The cost is interoperability: `tokens/seed.json` (written into every app by `init`) and the JSON export (written by `tokens build`) cannot be read as 2025.10 files by another tool.

**Recommendation:** leave the source values and the existing outputs as they are, add a conforming export beside them, fix the one wrong type, and correct the sentences that call these files DTCG without qualification.

### The six suspicions

| Suspicion | Verdict |
| --- | --- |
| Colors are hex strings, the spec wants objects | Confirmed (C §4.1) |
| `dimension` and `duration` are strings, the spec wants `{ value, unit }` | Confirmed (F §8.2, §8.5) |
| Letter spacing uses `em`, the spec allows only `px` and `rem` | Confirmed, 5 tokens (F §8.2.1). Also found: 4 safe-area tokens are `env()` strings, which no unit can express |
| `ease.spring` is `"easing"`, `seed.radius-base` is `"string"` | Confirmed, neither is a type. The one `"string"` in the spec is Example 12 (F §6.3). Examples are non-normative (F §1), while F §5.2.2 and §8 require a type the spec defines |
| `alias.json` refers to `{_derived.*}`, which exists only during the build | Confirmed, 292 of 292 references cannot be resolved from the file alone (F §7.4.5) |
| `color.border` and `color.accent` use `DEFAULT` instead of `$root` | Rejected as a violation. `DEFAULT` is a legal token name (F §5.1.1). `$root` is the reserved name the spec offers (F §6.2), and moving to it today drops both tokens from the JSON export and Tailwind CSS (section 4) |

Two things that were not on the list: `_derived.corner.smoothing` is typed `dimension` while `alias.json` types the token that references it `number`, and the exported JSON is not a token file at all.

## 2. By `$type`

Counts are tokens per mode. Light and dark have the same counts; only the split between 6 and 8 digit hex differs. The export has no `$type`, so its column counts each entry under the type of the `alias.json` token of the same name.

| `$type` | seed | alias | `_derived` | export | Form today (source and `_derived`) | Form today (export) | Form 2025.10 requires | Result | Section |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `color` | 1 | 167 | 158 | 167 | Hex string. Light `_derived`: 131 with 6 digits, 27 with 8; dark: 130 and 28 | Hex string. Light: 139 and 28; dark: 138 and 29 | `{ colorSpace, components, alpha?, hex? }` | Does not match | C §4.1, F §8.1 |
| `dimension` | 0 | 77 | 78 | 77 | 68 `px` strings, 5 `em` strings, 4 `env()` strings; `_derived` has 1 more, a number (`corner.smoothing`) | Same strings | `{ value: number, unit: "px" or "rem" }` | Does not match | F §8.2 |
| `duration` | 0 | 7 | 7 | 7 | `"160ms"` | Same | `{ value: number, unit: "ms" or "s" }` | Does not match | F §8.5 |
| `number` | 1 | 16 | 15 | 16 | JSON number | JSON number | JSON number | Matches | F §8.7 |
| `fontFamily` | 0 | 2 | 2 | 2 | Array of names | One comma-separated string | A name or an array of names | Source matches, export does not | F §8.3 |
| `fontWeight` | 0 | 9 | 9 | 9 | Number | Number | Number 1 to 1000, or a keyword | Matches | F §8.4 |
| `cubicBezier` | 0 | 5 | 5 | 5 | Array of 4 numbers | `cubic-bezier()` string | Array of 4 numbers | Source matches, export does not | F §8.6 |
| `shadow` | 0 | 8 | 8 | 8 | Layer object or array of layers (14 layers light, 15 dark) with string color and offsets | CSS `box-shadow` string | The same objects, with a color object and dimension objects | Does not match | F §9.6 |
| `string` | 1 | 0 | 0 | 0 | `"default"` | Not exported | Not a defined type | Does not match | F §5.2.2, §8 |
| `easing` | 0 | 1 | 1 | 1 | `linear()` string | Same | Not a defined type | Does not match | F §5.2.2, §8 |
| **Total** | **3** | **292** | **283** | **292** | | | | | |

The export column shows value forms only. Even where a form matches, the entry is not a token, because it is not an object with `$value`.

### Structure, references and names

| Check | Result | Section |
| --- | --- | --- |
| `$type` present | Every token declares its own (seed 3 of 3, alias 292 of 292, `_derived` 283 of 283), so no type is inherited from a group or a reference. The export has none | F §5.2.2 |
| `alias.json` read alone | 292 references, 292 missing targets | F §7.4.5 |
| `alias.json` with `_derived` merged in | 292 references, 0 missing, 0 circular, 0 partial references inside a longer string | F §7.1.1, §7.2.3 |
| Declared type against referenced type | 1 mismatch: `corner.smoothing` is `number`, its target is `dimension` | F §7.4.5 |
| `$ref`, `$extends`, `$root` | Not used | F §6.2, §6.4, §7.1.2 |
| Names containing `{`, `}` or `.`, or starting with `$` | None | F §5.1.1 |
| Names that differ only in case | None | F §5.1 |
| Objects that are both a token and a group | None | F §6.1 |
| Root token of a group | `color.border.DEFAULT` and `color.accent.DEFAULT`, legal names | F §6.2 |
| File extension | `.json`. The spec recommends `.tokens` or `.tokens.json`, which is not a MUST | F §4.2 |

## 3. Each deviation

Three groups of people can be affected: **app owners** (the files `init` and `tokens build` write into their app), **tool users** (anyone who feeds those files to another 2025.10 tool) and **contributors** (the files in this repository). "Export only" means the fix goes in a new output and no source or existing output changes.

| # | Deviation | Tokens | Who is affected | Recommendation |
| --- | --- | --- | --- | --- |
| D1 | Hex string colors | 1 seed, 158 `_derived`, 167 exported | Tool users, app owners | Export only. Keep the hex string in `seed.json`: it is what `theme --accent` takes, and today's CLI rejects an object (section 4) |
| D2 | `px` dimension strings | 68 | Tool users | Export only |
| D3 | Duration strings | 7 | Tool users | Export only |
| D4 | String fields inside shadows | 8 | Tool users | Export only |
| D5 | `em` letter spacing | 5 | Tool users | Export only, as `number` with the unit in `$extensions`. The value is a multiple of the font size, so a `px` or `rem` value would be wrong for some type styles |
| D6 | `env()` safe-area insets | 4 | Tool users | Keep. They are web only and already left out of Swift and Kotlin. The export carries the strings in the group's `$extensions` |
| D7 | `ease.spring` is a `linear()` string typed `easing` | 1 | Tool users, contributors | Keep. A cubic Bézier would change the motion. The export carries the string in the group's `$extensions` |
| D8 | `seed.radius-base` typed `string` | 1 | App owners who validate their `seed.json` | Keep for now. It names a preset for the generator, and no type can hold `"default"`. If the seed format ever changes, move it to `$extensions` on the `seed` group |
| D9 | `alias.json` refers to tokens that are not in it | 292 | Tool users who read the repository, contributors | Keep. `_derived` must never ship and its values depend on the seed. The export gives other tools resolved values |
| D10 | `json/<mode>.json` is not a token file; its font families and curves are CSS strings | 292 entries | Tool users, app owners | Keep the file, which the docs site, the tests and any script of an app owner read as a flat map. Add a conforming file beside it |
| D11 | `_derived.corner.smoothing` typed `dimension` | 1 | Contributors | Fix the source (`typeOf` in `packages/tokens/src/derive.mjs` falls through to `dimension`). No output changes: a patched copy built the same 12 web, iOS, Android and JSON files byte for byte |

Not a deviation: `DEFAULT` (keep it in the source; the new export can write `$root`) and `chart-palette.json` (keep it as a setting, and do not call it a token file).

## 4. Style Dictionary trial

The installed version knows the 2025.10 color object, `{ value, unit }` and `$root`, but only in some of its transforms, and Werewolf's own writers read strings. Each row below was run, not read from documentation.

| Input | Result |
| --- | --- |
| Color objects through Werewolf's CSS transforms | Works. 21 alpha colors print every digit (`rgba(0, 0, 0, 0.0392156862745098)` instead of `0.04`). An `oklch` object converts too |
| Dimension and duration objects through the same transforms | 80 CSS variables (73 and 7) come out as `[object Object]`. The build reports no error |
| Shadow objects through the same transforms | 8 valid values, written differently (`rgb(0% 0% 0% / 0.05882)`) |
| Stock `css` transform group | Color, `px`, `rem` and duration objects render correctly. Werewolf does not use this group |
| Werewolf's own resolver (JSON export, Tailwind CSS, theme generator) | 255 of 292 values differ; 247 stay objects and the 8 shadows become broken strings |
| `werewolf/swift`, `werewolf/kotlin`, `WerewolfTokens` with color objects | Throw |
| `werewolf/swift`, `werewolf/kotlin` with only dimension and duration objects | No error, 74 lines of `NaN` in each |
| `{color.accent.$root}` | Resolves. Werewolf's name transform keeps the segment (`--color-accent-$root`) |
| `DEFAULT` renamed to `$root` | CSS gets `--color-border-$root`. Werewolf's resolver skips every `$` key, so `color-border` and `color-accent` disappear without an error (290 of 292) |
| `$type` on a group | Inherited |
| `$ref` (JSON Pointer) | The token is skipped without an error. The spec requires tools to support it (F §7.1.2); no Werewolf file uses it |
| `alias.json` alone | Fails with 292 reference errors |
| `json/light.json` as input | 0 tokens |

### What would break

| Surface | Adding a new export (recommended) | Changing values in `seed.json` or `_derived` |
| --- | --- | --- |
| CLI | `tokens build` writes one more file per mode; the file list and the pinned build hashes change | Tested: an object accent fails the seed validator that `init`, `theme` and `tokens build` all go through (`WW_SEED`), and the repository's own `readSeed`. Every existing app has a string `seed.json`, and older CLI versions could not read a new one |
| MCP | Nothing | The theme output schema accepts only strings and numbers (`packages/mcp/src/schemas.mjs:90`) |
| Tailwind | Nothing | `tailwind.css` comes from the resolver, so objects would reach the CSS |
| iOS and Android | Nothing | Throws for colors, silent `NaN` for dimensions |
| `$root` in place of `DEFAULT` | Only inside the new file | The same `$` skip is in `resolve.mjs:10`, `write.mjs:33`, `core/src/catalog.mjs:42` (token search) and `core/src/native/resolve.mjs:167`. All four need to change together (the last two from reading the code, not run) |

## 5. Plan

Small PRs, in this order. PR 3 adds to the public output of the CLI, so it needs approval first.

1. **Fix the derived type** (D11). Type `corner.smoothing` as `number`, and add a test that every `alias.json` token has the same `$type` as its target. No output changes.
2. **Say what is true today** (section 6). Wording only. It can land before or after PR 3.
3. **Add `json/<mode>.tokens.json`** (D1 to D7, D10). A new writer beside `tokensJson`, fed by the resolved values and the types in `alias.json`:
   - resolved values, no references, so `_derived` stays out;
   - colors, dimensions, durations and shadows as objects;
   - `DEFAULT` written as `$root`;
   - letter spacing as `number`, and the 5 web-only values in `$extensions` under `dev.werewolf-ui`;
   - a test that applies the appendix rules to the file, so it cannot drift.

   A script prototype of this file, built outside the repository for light mode, has 287 tokens and all 287 pass the check. The stock `css` transform group of the build tool reads it with no `[object Object]`, and every variable name is a public token name. The prototype prints alpha with every digit and was not tried in a second tool.
4. **Not recommended now: object values in `seed.json`.** If it is ever wanted, ship a CLI that reads both forms first, and only later let `init` and `theme` write objects. It touches the seed validator, the CLI reader, `readSeed`, the packaged defaults, the docs theming page and the docs Theme panel.

Decisions needed before PR 3:

- Add the new export at all, and its name.
- Letter spacing as `number` plus unit (recommended), or left out of the file.
- `$root` in the new file (recommended), or `DEFAULT` to mirror `alias.json`.

## 6. Sentences that call these files DTCG

None names 2025.10. Each is fair if DTCG means the shape, and wrong if it means conformance to 2025.10. Nothing is edited here.

| Where | Says | What is not true under 2025.10 |
| --- | --- | --- |
| `README.md:104` | "two DTCG JSON layers" | Neither file conforms |
| `README.md:124` | "Export DTCG tokens to CSS, Tailwind v4, JSON, SwiftUI or Compose" | The JSON export is not a token file |
| `README.md:198` | "Seed, alias and chart palette DTCG JSON" | `chart-palette.json` has no tokens |
| `DESIGN.md:19`, `DESIGN.md:65` | "DTCG token files"; "Format: DTCG (`$type`, `$value`, `$description`)" | The shape matches, the values and two types do not |
| `AGENTS.md:15`, `AGENTS.md:100` | "DTCG tokens"; "Two DTCG layers only" | Same |
| `packages/tokens/README.md:3`, `packages/tokens/package.json:6`, `docs/STATUS.md:85` | "two DTCG files"; "(DTCG)"; "Two-layer DTCG tokens" | Same |
| `apps/docs/lib/docs/references.ts:290` (public page) | "The JSON shape of `tokens/seed.json` and `tokens/alias.json` (DTCG...)" | Accurate about the shape; does not say which values differ |
| `packages/cli/src/seed.mjs:7` (error message) | "Expected a DTCG seed document" | The seed it expects is not 2025.10 |

Suggested wording until PR 3 lands: "JSON in the DTCG shape (`$value`, `$type`, `{references}`) with CSS string values; not yet conforming to Design Tokens 2025.10."

## Appendix: the check script

It applies the value, type, reference and name rules above to each layer and prints the counts as JSON. It covers the rules these files can hit, and it is not a general validator: it has no value rule for the five composite types Werewolf does not use, and does not follow `$ref` or `$extends`. Save it outside the repository, run `npm ci`, then:

```bash
node check.mjs path/to/werewolf-ui
```

A second argument checks one more token file, reported as `extra`. `SEED=tokens/fixtures/seed.violet.json` before the command changes the seed.

<details>
<summary>check.mjs</summary>

```js
// Checks the three token layers against Design Tokens Format and Color 2025.10.
// Usage: node check.mjs <repo root>   (needs `npm ci`; writes nothing in the repo)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(process.argv[2] ?? '.');
const load = (f) => import(pathToFileURL(path.join(root, 'packages/tokens/src', f)));
const json = (f) => JSON.parse(fs.readFileSync(path.resolve(root, f), 'utf8'));
const { derivedTokens } = await load('derive.mjs');
const { renderTokens } = await load('write.mjs');
const { aliasForChart } = await load('resolve.mjs');
const { readSeed } = await load('build.mjs');

const seedDoc = json(process.env.SEED ?? 'tokens/seed.json');
const seed = readSeed(path.resolve(root, process.env.SEED ?? 'tokens/seed.json'));
const alias = json('tokens/alias.json');
const chartDoc = json('tokens/chart-palette.json');

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isToken = (v) => isObj(v) && '$value' in v;
const REF = /^\{[^{}]+\}$/;

// ---- value rules (Format 8 and 9, Color 4) ----
const num = (v) => typeof v === 'number' && Number.isFinite(v);
const measure = (units) => (v) => isObj(v) && num(v.value) && units.includes(v.unit);
// [max of each component] per color space; Infinity where the module gives no bound.
const I = Infinity;
const SPACES = { srgb: [1, 1, 1], 'srgb-linear': [1, 1, 1], hsl: [360, 100, 100], hwb: [360, 100, 100], lab: [100, I, I],
  lch: [100, I, 360], oklab: [1, I, I], oklch: [1, I, 360], 'display-p3': [1, 1, 1], 'a98-rgb': [1, 1, 1],
  'prophoto-rgb': [1, 1, 1], rec2020: [1, 1, 1], 'xyz-d65': [1, 1, 1], 'xyz-d50': [1, 1, 1] };
const color = (v) => isObj(v) && Object.hasOwn(SPACES, v.colorSpace) && Array.isArray(v.components) && v.components.length === 3 &&
  v.components.every((c, i) => c === 'none' || (num(c) && c <= SPACES[v.colorSpace][i])) &&
  (v.alpha === undefined || (num(v.alpha) && v.alpha >= 0 && v.alpha <= 1)) &&
  (v.hex === undefined || /^#[0-9a-f]{6}$/i.test(v.hex));
const dimension = measure(['px', 'rem']);
const layer = (s) => REF.test(s) || (isObj(s) && (color(s.color) || REF.test(s.color)) &&
  ['offsetX', 'offsetY', 'blur', 'spread'].every((k) => dimension(s[k]) || REF.test(s[k])) &&
  (s.inset === undefined || typeof s.inset === 'boolean'));
const RULES = {
  color,
  dimension,
  duration: measure(['ms', 's']),
  number: num,
  fontFamily: (v) => typeof v === 'string' || (Array.isArray(v) && v.every((x) => typeof x === 'string')),
  fontWeight: (v) => (num(v) && v >= 1 && v <= 1000) || /^(thin|hairline|(extra|ultra)-light|light|normal|regular|book|medium|(semi|demi)-bold|bold|(extra|ultra)-bold|black|heavy|(extra|ultra)-black)$/.test(v),
  cubicBezier: (v) => Array.isArray(v) && v.length === 4 && v.every(num) && [v[0], v[2]].every((x) => x >= 0 && x <= 1),
  shadow: (v) => (Array.isArray(v) ? v.every(layer) : layer(v)),
  strokeStyle: null, border: null, transition: null, gradient: null, typography: null,
};

const form = (v) => {
  if (typeof v === 'number') return 'number';
  if (Array.isArray(v)) return v.every(num) ? `array of ${v.length} numbers`
    : v.every((x) => typeof x === 'string') ? 'array of strings' : 'array of layer objects with string fields';
  if (isObj(v)) return 'layer object with string fields';
  if (REF.test(v)) return 'reference';
  if (/^#[0-9a-f]{6}$/i.test(v)) return 'hex string, 6 digits';
  if (/^#[0-9a-f]{8}$/i.test(v)) return 'hex string, 8 digits';
  if (v.startsWith('env(')) return 'env() string';
  if (v.startsWith('linear(')) return 'linear() string';
  if (v.startsWith('cubic-bezier(')) return 'cubic-bezier() string';
  const unit = /^-?[\d.]+(px|rem|em|ms|s)$/.exec(v)?.[1];
  if (unit) return `string in ${unit}`;
  return 'other string';
};

// ---- walking, names, references ----
function walk(tree, inherited, trail, out, names) {
  const seen = new Map();
  for (const [name, node] of Object.entries(tree)) {
    if (name.startsWith('$') && name !== '$root') continue;
    const at = [...trail, name];
    if (/[{}.]/.test(name)) names.forbidden.push(at.join('/'));
    if (name === 'DEFAULT') names.defaultNamed.push(at.join('.'));
    if (seen.has(name.toLowerCase())) names.caseOnly.push(at.join('.'));
    seen.set(name.toLowerCase(), true);
    if (isToken(node)) {
      if (Object.keys(node).some((k) => !k.startsWith('$'))) names.tokenAndGroup.push(at.join('.'));
      out.set(at.join('.'), { path: at, node, group: inherited });
    } else if (isObj(node)) walk(node, node.$type ?? inherited, at, out, names);
    else names.notTokenOrGroup.push(at.join('.'));
  }
}
function parse(doc) {
  const names = { forbidden: [], defaultNamed: [], caseOnly: [], tokenAndGroup: [], notTokenOrGroup: [] };
  const tokens = new Map();
  walk(doc, doc.$type, [], tokens, names);
  return { tokens, names };
}
function resolve(tokens, key, seen = []) {
  const t = tokens.get(key);
  if (!t) return { error: 'missing target', key };
  if (seen.includes(key)) return { error: 'cycle', key };
  const v = t.node.$value;
  if (typeof v === 'string' && REF.test(v)) {
    const r = resolve(tokens, v.slice(1, -1), [...seen, key]);
    return r.error ? r : { ...r, type: t.node.$type ?? r.type };
  }
  return { type: t.node.$type ?? t.group, value: v };
}
function check(doc, known = parse(doc).tokens) {
  const { tokens, names } = parse(doc);
  const rows = [];
  const refs = { total: 0, missing: [], cycle: [], typeMismatch: [], partial: [] };
  for (const [key, t] of tokens) {
    const raw = t.node.$value;
    const isRef = typeof raw === 'string' && REF.test(raw);
    const full = resolve(known, key);
    if (typeof raw === 'string' && !isRef && /\{[^}]*\}/.test(raw)) refs.partial.push(key);
    if (isRef) {
      refs.total++;
      if (full.error === 'missing target') refs.missing.push(`${key} -> ${raw}`);
      if (full.error === 'cycle') refs.cycle.push(key);
      const target = resolve(known, raw.slice(1, -1));
      if (!target.error && t.node.$type && t.node.$type !== target.type) {
        refs.typeMismatch.push(`${key}: ${t.node.$type} -> ${target.type}`);
      }
    }
    const type = t.node.$type ?? (full.error ? t.group : full.type);
    const value = full.error ? raw : full.value;
    const defined = Object.hasOwn(RULES, type);
    rows.push({ key, type: type ?? '(none)', declared: t.node.$type !== undefined, isRef,
      form: form(value), definedType: defined, ok: Boolean(defined && !full.error && RULES[type]?.(value)) });
  }
  return { rows, refs, names };
}

// ---- layers ----
const group = (rows) => {
  const g = {};
  for (const r of rows) {
    const e = (g[r.type] ??= { count: 0, ok: 0, forms: {} });
    e.count++; e.ok += r.ok; e.forms[r.form] = (e.forms[r.form] ?? 0) + 1;
  }
  return g;
};
const merged = (mode) => ({ ...aliasForChart(alias, chartDoc.order), ...derivedTokens(seed, mode) });
const report = { seed: check(seedDoc), chart: check(chartDoc), aliasAlone: check(alias) };
for (const mode of ['light', 'dark']) {
  const known = parse(merged(mode)).tokens;
  report[`derived ${mode}`] = check(derivedTokens(seed, mode), known);
  report[`alias ${mode}`] = check(aliasForChart(alias, chartDoc.order), known);
}

const files = await renderTokens({ seed, alias, chart: chartDoc.order, platforms: ['web'] });
const aliasTypes = new Map(report['alias light'].rows.map((r) => [r.key.split('.').filter((p) => p !== 'DEFAULT').join('-'), r.type]));
for (const mode of ['light', 'dark']) {
  const doc = JSON.parse(files.find((f) => f.path === `json/${mode}.json`).content);
  const rows = Object.entries(doc.tokens).map(([name, v]) => ({ type: aliasTypes.get(name) ?? '(unknown name)', form: form(v), ok: false }));
  report[`export ${mode}`] = { rows, spec: check(doc), topKeys: Object.keys(doc) };
}

// Any other token file given as the second argument is checked on its own.
if (process.argv[3]) report.extra = check(json(path.resolve(process.argv[3])));

const out = {};
for (const [layer, r] of Object.entries(report)) {
  out[layer] = {
    tokens: r.rows.length,
    declaredType: r.rows.filter((x) => x.declared).length,
    undefinedType: r.rows.filter((x) => x.definedType === false).map((x) => `${x.key}: ${x.type}`),
    byType: group(r.rows),
    ...(r.refs && { refs: { total: r.refs.total, missing: r.refs.missing.length, cycle: r.refs.cycle.length,
      typeMismatch: r.refs.typeMismatch, partial: r.refs.partial.length, firstMissing: r.refs.missing[0] } }),
    ...(r.names && { names: r.names }),
    ...(r.spec && { tokensASpecReaderFinds: r.spec.rows.length, membersThatAreNeitherTokenNorGroup: r.spec.names.notTokenOrGroup.length, topKeys: r.topKeys }),
  };
}
console.log(JSON.stringify(out, null, 1));
```

</details>
