# Theme Panel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: use `subagent-parallel-execution` (recommended) or inline execution via `finishing-execution` to implement task-by-task. Steps use `- [ ]` checkboxes.

**Goal:** Four radius levels (`sharp`, `default`, `round`, `pill`) in the seed, CLI and MCP, and one Theme panel on the docs site for mode, accent, gray tint and radius, with a copyable `npx werewolf-ui theme` command.

**Architecture:** The radius presets move into a small dependency-free module `packages/tokens/src/radius.mjs`, the one list that the token build, core validation, MCP schema and docs panel read. The docs site keeps building themes in the browser with the token build's own `resolveTheme`, now from a full seed instead of an accent. A new `ThemePanel` (Popover) replaces the header's AccentPicker and ThemeSwitch and stores `tint` and `radius` beside the accent in the existing prefs.

**Tech Stack:** Node 20+ ESM (`node --test`), npm workspaces, Next.js docs app with Vitest + jsdom, Tailwind v4 token utilities, registry components (Popover, ToggleGroup, ColorPicker, Tabs, Button, Separator), Tabler icons.

Spec: [docs/specs/2026-10-14-theme-panel-design.md](../specs/2026-10-14-theme-panel-design.md) (approved by Joey, 2026-10-14).

## Global Constraints

- Radius presets (inner / item / element / container / page, px): `sharp` 2/1/4/6/8, `default` 4/7/8/12/16, `round` 6/11/12/16/20, `pill` 6/15/9999/20/28. Order is square to round. `default` stays level 2 and the default seed.
- `radius-inner` is capped at 6px for every seed, presets and px values. px formula: inner `min(max(N - 4, 0), 6)`, element `N`, container `N + 4`, page `N + 8`, item `max(container - 5, 0)`.
- Gray tint steps in the panel: 0, 0.5, 1 (None, Subtle, Strong). Tint is disabled when the accent is an exact gray (r = g = b); the generator ignores tint for those.
- Copied command always carries all three choices: `npx werewolf-ui theme --accent "<hex>" --gray-tint <n> --radius-base <name>`.
- No new public token, no change to `tokens/alias.json`, no change to `tokens/seed.json`. The golden hashes in `packages/tokens/test/fixtures/build-sha256.json` must not change (both covered seeds use 8px radius); if they change, stop and report.
- Always write `npx werewolf-ui ...`, never the short alias.
- No hardcoded colors, no numeric or arbitrary padding, margin or gap classes; use `p-md`, `gap-sm` and the like. No opacity classes except the role tokens.
- Icons: Tabler, outline, `size={16}` on every icon in `sm` controls, `aria-hidden` when a label names the control.
- Never name another design system, library, product or company in code, docs, tests or commit messages (`apps/docs/test/no-references.test.ts`).
- No em dash character in any changed file. Check: `rg -n "\x{2014}" <files>` prints nothing.
- Docs and code comments in English. Vietnamese strings only in `apps/docs/lib/dictionaries/vi.ts` and the VI half of `apps/docs/lib/docs/installation.ts`.
- Conventional Commits. Draft PR only, body ends with "Do not merge before Chief of Staff review".
- Run `npm run build:cli` before core and CLI tests (they read the built catalog).

## File map

| File | Responsibility | Task |
| --- | --- | --- |
| `packages/tokens/src/radius.mjs` (new) | Radius presets, names, inner cap, `radiusScale` | 1 |
| `packages/tokens/src/derive.mjs` | Re-exports the radius module; `deriveScales` uses it | 1 |
| `packages/tokens/package.json` | Export `./radius` | 1 |
| `packages/tokens/test/tokens.test.mjs`, `opacity.test.mjs` | Radius table, cap, sweep with `round` and tint 0.5 | 1 |
| `DESIGN.md`, `packages/tokens/README.md`, `AGENTS.md` | Radius table and preset list | 1 |
| `packages/core/src/theme.mjs` | Validates against `RADIUS_PRESET_NAMES`, re-exports it | 2 |
| `packages/mcp/src/schemas.mjs` | `z.enum(RADIUS_PRESET_NAMES)` | 2 |
| `packages/core/test/theme.test.mjs`, `packages/mcp/test/schemas.test.mjs` (new), `packages/cli/test/theme.test.mjs` | Accept `round`, error text | 2 |
| `docs/cli.md`, `packages/cli/README.md` | Preset list | 2 |
| `apps/docs/lib/theme-defaults.ts` | Seed type, levels, tint steps, `hasHue`, prefs mapping, `themeCommand` (no color math) | 3 |
| `apps/docs/lib/theme.ts` | `themeFor(seed)`, `exportCss(seed)`, `overrideCss` against the default seed | 3 |
| `apps/docs/lib/site-prefs.ts` | Prefs gain `tint` and `radius`; `followSystemTheme` | 3 |
| `apps/docs/test/theme-defaults.test.ts` (new), `apps/docs/test/theme.test.ts` | Pure helpers, seed-based themes | 3 |
| `apps/docs/lib/dictionaries/en.ts`, `vi.ts` | `theme` section, `header.mode`, accent keys moved | 4 |
| `apps/docs/components/theme-switch.tsx` | `aria-label` from `header.mode`, `onChange`, no OS listener | 4 |
| `apps/docs/components/theme-panel.tsx` (new) | The panel | 4 |
| `apps/docs/components/accent-picker.tsx` (deleted) | Replaced by the panel | 4 |
| `apps/docs/components/site-header.tsx` | Renders ThemePanel | 4 |
| `apps/docs/test/header-controls.test.tsx` | Panel tests replace AccentPicker tests | 4 |
| `apps/docs/lib/docs/installation.ts` | "Theme panel in the header" | 4 |
| `docs/DECISIONS.md`, `docs/specs/2026-10-14-theme-panel-design.md` | Decision entry, spec corrections | 5 |

---

### Task 1: Four radius levels in the token build

**Files:**

- Create: `packages/tokens/src/radius.mjs`
- Modify: `packages/tokens/src/derive.mjs:82-104` (the radius block), `packages/tokens/package.json` (exports)
- Modify: `packages/tokens/test/tokens.test.mjs:139-149`, `packages/tokens/test/opacity.test.mjs:15-16`
- Modify: `DESIGN.md` (line 44 seed table, section 8 table), `packages/tokens/README.md:65`, `AGENTS.md:205`

**Interfaces:**

- Consumes: nothing.
- Produces: `@werewolf-ui/tokens/radius` exporting `RADIUS_PRESETS`, `RADIUS_PRESET_NAMES` (frozen `['sharp', 'default', 'round', 'pill']`), `INNER_MAX` (6), `ITEM_INSET` (5), `radiusScale(value): { inner, item, element, container, page }` (px strings). `derive.mjs` re-exports all five, so existing imports keep working.

- [ ] **Step 1: Write the failing tests.** In `packages/tokens/test/tokens.test.mjs`, replace the import line `import { radiusScale, ITEM_INSET, deriveScales, deriveTouchOverrides } from '../src/derive.mjs';` and the test `'radius-base presets and px values'` with:

```js
import { radiusScale, ITEM_INSET, INNER_MAX, RADIUS_PRESET_NAMES, deriveScales, deriveTouchOverrides } from '../src/derive.mjs';
test('radius-base presets and px values', () => {
  assert.deepEqual(radiusScale('default'), radiusScale('8px'));
  assert.equal(radiusScale('pill').element, '9999px');
  assert.equal(radiusScale('6px').container, '10px');
  // radius-item: concentric with radius-container across the 5px inset (spacing-xs + 1px border)
  assert.deepEqual(['sharp', 'default', 'round', 'pill', '6px', '0px'].map((v) => radiusScale(v).item), ['1px', '7px', '11px', '15px', '5px', '0px']);
  assert.throws(() => radiusScale('rounded'), /sharp, default, round, pill/);
});

test('four radius levels from square to round, default at level 2', () => {
  assert.deepEqual(RADIUS_PRESET_NAMES, ['sharp', 'default', 'round', 'pill']);
  assert.ok(Object.isFrozen(RADIUS_PRESET_NAMES));
  const table = Object.fromEntries(RADIUS_PRESET_NAMES.map((name) => [name, radiusScale(name)]));
  assert.deepEqual(table, {
    sharp: { inner: '2px', item: '1px', element: '4px', container: '6px', page: '8px' },
    default: { inner: '4px', item: '7px', element: '8px', container: '12px', page: '16px' },
    round: { inner: '6px', item: '11px', element: '12px', container: '16px', page: '20px' },
    pill: { inner: '6px', item: '15px', element: '9999px', container: '20px', page: '28px' },
  });
  const steps = (step) => RADIUS_PRESET_NAMES.map((name) => parseFloat(table[name][step]));
  for (const step of ['inner', 'item', 'element', 'container', 'page']) {
    const values = steps(step);
    for (let i = 1; i < values.length; i++) assert.ok(values[i] >= values[i - 1], `${step} shrinks at ${RADIUS_PRESET_NAMES[i]}`);
  }
  for (const step of ['element', 'container', 'page']) {
    const values = steps(step);
    for (let i = 1; i < values.length; i++) assert.ok(values[i] > values[i - 1], `${step} does not grow at ${RADIUS_PRESET_NAMES[i]}`);
  }
  // round is the px formula at 12px, so a seed of "12px" looks the same.
  assert.deepEqual(radiusScale('round'), radiusScale('12px'));
});

test('radius-inner never passes 6px, so a 16px checkbox never reads as a circle', () => {
  assert.equal(INNER_MAX, 6);
  for (const value of [...RADIUS_PRESET_NAMES, '10px', '11px', '12px', '20px', '9999px']) {
    assert.ok(parseFloat(radiusScale(value).inner) <= INNER_MAX, value);
  }
  assert.equal(radiusScale('9px').inner, '5px');
  assert.equal(radiusScale('10px').inner, '6px');
  assert.equal(radiusScale('12px').inner, '6px');
});
```

In `packages/tokens/test/opacity.test.mjs` change lines 15-16 to:

```js
const TINTS = [0, 0.25, 0.5, 1];
const RADII = ['sharp', 'default', 'round', 'pill', '6px'];
```

- [ ] **Step 2: Run the tests, verify they fail.** Run: `npm test -w @werewolf-ui/tokens`. Expected: FAIL in `tokens.test.mjs` (`RADIUS_PRESET_NAMES` is undefined, so `assert.deepEqual(undefined, [...])` fails) and in `opacity.test.mjs` (`seed.radius-base must be one of sharp, default, pill or a px value, got "round"`).

- [ ] **Step 3: Create `packages/tokens/src/radius.mjs`.**

```js
// radius-base: a preset name or a px value. Four levels from square to round; `default` is level 2 and the default
// seed. Preset steps (inner / element / container / page, px): sharp 2/4/6/8, default 4/8/12/16, round 6/12/16/20,
// pill 6/full/20/28. No imports: the docs header reads the names without loading the color math.
export const RADIUS_PRESETS = {
  sharp: { inner: 2, element: 4, container: 6, page: 8 },
  default: { inner: 4, element: 8, container: 12, page: 16 },
  round: { inner: 6, element: 12, container: 16, page: 20 },
  pill: { inner: 6, element: 9999, container: 20, page: 28 }, // pill buttons and inputs; full is always 9999
};

/** Preset names from square to round: the one list the build, CLI, MCP and docs accept. */
export const RADIUS_PRESET_NAMES = Object.freeze(Object.keys(RADIUS_PRESETS));

// radius-inner never passes 6px: at 8px the 16px Checkbox becomes a circle and reads as a radio button.
export const INNER_MAX = 6;

// radius-item: a row inside a container (menu item, select option). The row sits spacing-xs (4px) plus the 1px
// border in from the container's outer edge, so a concentric corner is the container radius minus 5px.
export const ITEM_INSET = 5;

export function radiusScale(value = 'default') {
  const px = (n) => `${n}px`;
  let steps = Object.hasOwn(RADIUS_PRESETS, value) ? RADIUS_PRESETS[value] : undefined;
  if (!steps) {
    const base = parseFloat(value);
    if (!Number.isFinite(base) || base < 0) {
      throw new Error(`seed.radius-base must be one of ${RADIUS_PRESET_NAMES.join(', ')} or a px value, got "${value}"`);
    }
    steps = { inner: Math.min(Math.max(base - 4, 0), INNER_MAX), element: base, container: base + 4, page: base + 8 };
  }
  const { inner, element, container, page } = steps;
  return { inner: px(inner), item: px(Math.max(container - ITEM_INSET, 0)), element: px(element), container: px(container), page: px(page) };
}
```

- [ ] **Step 4: Point `derive.mjs` at it.** Delete the block from the comment `// radius-base: a preset name or a px value. Preset steps signed off by Designer ...` through the closing `}` of `radiusScale` (lines 82-104). In its place write:

```js
import { radiusScale } from './radius.mjs';
export { RADIUS_PRESETS, RADIUS_PRESET_NAMES, INNER_MAX, ITEM_INSET, radiusScale } from './radius.mjs';
```

In `packages/tokens/package.json` add the export after `"./resolve"`:

```json
    "./radius": "./src/radius.mjs",
```

- [ ] **Step 5: Run the tests, verify they pass.** Run: `npm test -w @werewolf-ui/tokens`. Expected: PASS, every test, including `portable-build.test.mjs` with unchanged golden hashes.

- [ ] **Step 6: Update the docs that list the presets.**

`DESIGN.md` line 44 (seed table), the `radius-base` row becomes:

```markdown
| `radius-base` | string | `sharp`, `default`, `round`, `pill`, or a px value like `"6px"` | The radius scale (section 8) | `default` |
```

`DESIGN.md` section 8: after the line "Set by `seed.radius-base`. ...", replace the table (from the `| Token | Use for |` header to the `radius-full` row) with the block below, and in the paragraph under the table replace its first two sentences ("Values in px. The presets are listed as signed off ... (see 14).") with the last line of the block:

```markdown
Four levels from square to round: `sharp`, `default` (the default seed), `round`, `pill`.

| Token | Use for | sharp | default | round | pill | px value `N` |
| --- | --- | --- | --- | --- | --- | --- |
| `radius-none` | Tables, full-bleed blocks | 0 | 0 | 0 | 0 | 0 |
| `radius-inner` | Elements inside an element: checkbox, tag inside an input | 2 | 4 | 6 | 6 | min(max(N - 4, 0), 6) |
| `radius-item` | Rows inside a container with `p-xs` and a 1px border: menu item, select and combobox option | 1 | 7 | 11 | 15 | max(container - 5, 0) |
| `radius-element` | Buttons, inputs, badges | 4 | 8 | 12 | 9999 | N |
| `radius-container` | Cards, menus, popovers | 6 | 12 | 16 | 20 | N + 4 |
| `radius-page` | Dialogs, sheets, large panels | 8 | 16 | 20 | 28 | N + 8 |
| `radius-full` | Avatars, status dots, toggles | 9999 | 9999 | 9999 | 9999 | 9999 |

Values in px. `radius-inner` never passes 6px: at 8px the 16px checkbox becomes a circle and reads as a radio button. `round` and the new `pill` values (2026-10-14) wait for the same sign-off as the other presets (see 14).
```

The rest of that paragraph, from "Nested corners must be concentric ...", stays unchanged.

`packages/tokens/README.md` line 65 becomes:

```markdown
- `radius-base` takes a preset (`sharp`, `default`, `round`, `pill`, square to round) or a px value. Preset steps (inner / element / container / page, px): `sharp` 2/4/6/8, `default` 4/8/12/16, `round` 6/12/16/20, `pill` 6/full/20/28; `full` is 9999. `radius-inner` is capped at 6px for every seed. `radius-item` is derived from the container step: `max(container - 5, 0)` (`sharp` 1, `default` 7, `round` 11, `pill` 15), for rows inside a `p-xs` container with a 1px border.
```

`AGENTS.md` line 205 becomes:

```markdown
| `radius-base` presets (sharp, default, round, pill) or px; `radius-inner` capped at 6px | Shipped (sharp, default, pill); `round`, new `pill` values and the cap pending review | `packages/tokens/src/radius.mjs`, [#3](https://github.com/joeynguyen1412/werewolf-ui/pull/3) |
```

- [ ] **Step 7: Check and commit.** Run: `rg -n "\x{2014}" packages/tokens DESIGN.md AGENTS.md` (expected: no output). Then:

```bash
git add packages/tokens DESIGN.md AGENTS.md
git commit -m "feat(tokens): four radius levels with round, rounder pill and a 6px inner cap"
```

---

### Task 2: Core, MCP and CLI accept `round` from the one list

**Files:**

- Modify: `packages/core/src/theme.mjs:1-14`
- Modify: `packages/mcp/src/schemas.mjs:1-12`
- Create: `packages/mcp/test/schemas.test.mjs`
- Modify: `packages/core/test/theme.test.mjs:83-92`, `packages/cli/test/theme.test.mjs` (new test at the end)
- Modify: `docs/cli.md:91`, `packages/cli/README.md:336`

**Interfaces:**

- Consumes: `RADIUS_PRESET_NAMES` from `@werewolf-ui/tokens/radius` (Task 1).
- Produces: `packages/core/src/theme.mjs` re-exports `RADIUS_PRESET_NAMES`; the `WW_SEED` error for `radius-base` has `details.shape === 'sharp, default, round, pill, or a finite non-negative px string'`.

- [ ] **Step 1: Write the failing tests.**

In `packages/core/test/theme.test.mjs`, in the test `'validation accepts tint boundaries, radius presets and finite non-negative px dimensions'`, change the radius loop list to:

```js
  for (const radius of ['sharp', 'default', 'round', 'pill', '0px', '0.5px', '.5px', '8px', '9999px']) {
```

and add after that test:

```js
test('radius-base errors name the four presets, square to round', async () => {
  const core = await createCore({ dataUrl });
  for (const value of ['rounded', 'Round', 'square']) {
    assert.throws(() => core.generateTheme({ seed: { 'radius-base': value } }), error => {
      assert.equal(error.code, 'WW_SEED');
      assert.equal(error.details.shape, 'sharp, default, round, pill, or a finite non-negative px string');
      return true;
    });
  }
});
```

Create `packages/mcp/test/schemas.test.mjs`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { inputSchemas } from '../src/schemas.mjs';
import { RADIUS_PRESET_NAMES } from '../../core/src/theme.mjs';

test('generate_theme accepts every radius preset and rejects unknown names', () => {
  assert.deepEqual([...RADIUS_PRESET_NAMES], ['sharp', 'default', 'round', 'pill']);
  for (const name of RADIUS_PRESET_NAMES) {
    assert.equal(inputSchemas.generate_theme.safeParse({ seed: { 'radius-base': name } }).success, true, name);
  }
  for (const value of ['rounded', 'Round', '12rem', '-1px']) {
    assert.equal(inputSchemas.generate_theme.safeParse({ seed: { 'radius-base': value } }).success, false, value);
  }
});
```

At the end of `packages/cli/test/theme.test.mjs` add:

```js
test('theme --radius-base round writes the round preset and its stylesheet', async t => {
  const { app, io } = await initialized(t);
  assert.equal((await runCli(['theme', '--radius-base', 'round', '--yes', '--json'], io)).exitCode, 0);
  assert.equal(JSON.parse(await app.read('tokens/seed.json')).seed['radius-base'].$value, 'round');
  const css = await app.read('styles/werewolf.css');
  assert.match(css, /--radius-element: 12px;/);
  assert.match(css, /--radius-inner: 6px;/);
  assert.match(css, /--radius-page: 20px;/);
});
```

- [ ] **Step 2: Run the tests, verify they fail.** Run: `npm run build:cli && npm test -w @werewolf-ui/core && npm test -w @werewolf-ui/mcp && npm test -w werewolf-ui`. Expected: FAIL. Core: `round` rejected (`seed.radius-base must be sharp, default, pill, ...`). MCP: `RADIUS_PRESET_NAMES` is not exported from `core/src/theme.mjs` (SyntaxError on import). CLI: exit code 2 for `--radius-base round`.

- [ ] **Step 3: Implement.** In `packages/core/src/theme.mjs`, replace lines 1-14 (imports through `validRadius`) with:

```js
import { resolveTheme } from '@werewolf-ui/tokens/resolve';
import { RADIUS_PRESET_NAMES } from '@werewolf-ui/tokens/radius';
import { WerewolfError } from './errors.mjs';

export { RADIUS_PRESET_NAMES };

const SHAPES = {
  seed: 'a plain object with only accent, gray-tint and radius-base choices',
  accent: 'a 3 or 6 digit hex string starting with #',
  'gray-tint': 'a finite number within [0, 1]',
  'radius-base': `${RADIUS_PRESET_NAMES.join(', ')}, or a finite non-negative px string`,
};
const plainObject = value => value !== null && typeof value === 'object' &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value));
const validRadius = value => typeof value === 'string' &&
  (RADIUS_PRESET_NAMES.includes(value) ||
    /^(?:\d+(?:\.\d+)?|\.\d+)px$/.test(value) && Number.isFinite(Number(value.slice(0, -2))));
```

In `packages/mcp/src/schemas.mjs`, add after the `RULE_CODES` import:

```js
import { RADIUS_PRESET_NAMES } from '../../core/src/theme.mjs';
```

and change `z.enum(['sharp', 'default', 'pill'])` to `z.enum(RADIUS_PRESET_NAMES)`.

- [ ] **Step 4: Run the tests, verify they pass.** Run: `npm run build:cli && npm test -w @werewolf-ui/core && npm test -w @werewolf-ui/mcp && npm test -w werewolf-ui`. Expected: PASS. The MCP equivalence test compares each tool's published input schema with `z.toJSONSchema(inputSchemas[...])`, so it passes with the new enum without fixture edits.

- [ ] **Step 5: Update the CLI docs.** `docs/cli.md` line 91 becomes:

```markdown
| `--radius-base` | `sharp`, `default`, `round`, `pill` (square to round), or a non-negative px value |
```

`packages/cli/README.md` line 336 becomes:

```text
number from 0 to 1, and radius is sharp, default, round, pill or a non-negative px value.
```

The usage line in `packages/cli/src/run.mjs` keeps `--radius-base <preset|px>`; the table in `docs/cli.md` names the presets.

- [ ] **Step 6: Check and commit.** Run: `rg -n "\x{2014}" packages/core packages/mcp packages/cli docs/cli.md` (expected: no output). Then:

```bash
git add packages/core packages/mcp packages/cli docs/cli.md
git commit -m "feat(cli): accept the round radius preset in theme, core and MCP"
```

---

### Task 3: Docs theme library builds from a full seed

**Files:**

- Modify: `apps/docs/lib/theme-defaults.ts` (whole file)
- Modify: `apps/docs/lib/theme.ts:1-30`
- Modify: `apps/docs/lib/site-prefs.ts`
- Create: `apps/docs/test/theme-defaults.test.ts`
- Modify: `apps/docs/test/theme.test.ts` (whole file)

**Interfaces:**

- Consumes: `RADIUS_PRESET_NAMES` from `@werewolf-ui/tokens/radius` (Task 1).
- Produces, from `@/lib/theme-defaults`: `type Seed = { accent: string; "gray-tint": number; "radius-base": string }`, `type RadiusLevel = "sharp" | "default" | "round" | "pill"`, `DEFAULT_SEED: Seed`, `DEFAULT_ACCENT: string`, `RADIUS_LEVELS: readonly RadiusLevel[]`, `TINT_STEPS: readonly [0, 0.5, 1]`, `hasHue(hex: string): boolean`, `seedFromPrefs(stored: StoredChoices): Seed`, `prefsFromSeed(seed: Seed): { accent: string; tint: number | null; radius: string }`, `isDefaultSeed(seed: Seed): boolean`, `themeCommand(seed: Seed): string`.
- Produces, from `@/lib/theme`: `themeFor(seed: Seed): Theme`, `exportCss(seed: Seed): string`, `overrideCss(next: Theme, base?: Theme): string`, `accentNotice`, `usedAccent` (unchanged), `DEFAULT_ACCENT`, `DEFAULT_SEED`.
- Produces, from `@/lib/site-prefs`: `SitePrefs = { theme: ThemePref; accent: string; tint: number | null; radius: string; css: string }`, `followSystemTheme(): () => void`.

- [ ] **Step 1: Write the failing tests.** Create `apps/docs/test/theme-defaults.test.ts`:

```ts
import { describe, expect, test } from "vitest"

import {
  DEFAULT_SEED,
  RADIUS_LEVELS,
  TINT_STEPS,
  hasHue,
  isDefaultSeed,
  prefsFromSeed,
  seedFromPrefs,
  themeCommand,
} from "@/lib/theme-defaults"

const hex = (digits: string) => `#${digits}`

describe("theme choices", () => {
  test("four radius levels from square to round, and three tint steps", () => {
    expect(RADIUS_LEVELS).toEqual(["sharp", "default", "round", "pill"])
    expect(TINT_STEPS).toEqual([0, 0.5, 1])
    expect(DEFAULT_SEED).toEqual({ accent: hex("111111"), "gray-tint": 0, "radius-base": "default" })
  })

  test("an exact gray has no hue; anything else has one", () => {
    for (const gray of ["111111", "808080", "ffffff", "000000"]) expect(hasHue(hex(gray)), gray).toBe(false)
    for (const color of ["12161d", "111112", "fefeff", "7c5cff"]) expect(hasHue(hex(color)), color).toBe(true)
  })
})

describe("stored choices", () => {
  test("nothing stored is the default seed", () => {
    expect(seedFromPrefs({})).toEqual(DEFAULT_SEED)
    expect(isDefaultSeed(seedFromPrefs({}))).toBe(true)
  })

  test("valid choices are read, lowercased where needed", () => {
    expect(seedFromPrefs({ accent: hex("7C5CFF"), tint: 0.5, radius: "round" })).toEqual({
      accent: hex("7c5cff"),
      "gray-tint": 0.5,
      "radius-base": "round",
    })
  })

  test("malformed choices fall back to the default seed's value one by one", () => {
    expect(seedFromPrefs({ accent: "blue", tint: 7, radius: "rounded" })).toEqual(DEFAULT_SEED)
    expect(seedFromPrefs({ accent: hex("e5484d"), tint: "0.5", radius: 3 })).toEqual({
      ...DEFAULT_SEED,
      accent: hex("e5484d"),
    })
  })

  test("a value equal to the default is stored as empty, so the site follows a future default", () => {
    expect(prefsFromSeed(DEFAULT_SEED)).toEqual({ accent: "", tint: null, radius: "" })
    expect(prefsFromSeed({ accent: hex("7c5cff"), "gray-tint": 1, "radius-base": "pill" })).toEqual({
      accent: hex("7c5cff"),
      tint: 1,
      radius: "pill",
    })
    expect(seedFromPrefs(prefsFromSeed({ accent: hex("7c5cff"), "gray-tint": 0.5, "radius-base": "sharp" }))).toEqual({
      accent: hex("7c5cff"),
      "gray-tint": 0.5,
      "radius-base": "sharp",
    })
  })
})

describe("the copied command", () => {
  test("always carries all three choices", () => {
    expect(themeCommand(DEFAULT_SEED)).toBe(`npx werewolf-ui theme --accent "${hex("111111")}" --gray-tint 0 --radius-base default`)
    expect(themeCommand({ accent: hex("7c5cff"), "gray-tint": 0.5, "radius-base": "round" })).toBe(
      `npx werewolf-ui theme --accent "${hex("7c5cff")}" --gray-tint 0.5 --radius-base round`
    )
  })
})
```

Replace `apps/docs/test/theme.test.ts` with:

```ts
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { describe, expect, test } from "vitest"
import { build } from "@werewolf-ui/tokens/build"

import { buildRegistry } from "../scripts/build-registry.mjs"
import { DEFAULT_SEED, accentNotice, exportCss, overrideCss, themeFor, usedAccent } from "@/lib/theme"
import { hasHue, type Seed } from "@/lib/theme-defaults"
import { repoRoot } from "./helpers/tokens"

const hex = (digits: string) => `#${digits}`
const seedWith = (change: Partial<Seed>): Seed => ({ ...DEFAULT_SEED, ...change })
const registryTokens = () =>
  (buildRegistry().items as { name: string; files: { content: string }[] }[]).find((i) => i.name === "tokens")!.files[0]
    .content

// A build from tokens/seed.json with some values changed, the way the CLI does: the file the panel exports must match it.
async function buildWith(change: Partial<Seed>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ww-theme-"))
  const seed = JSON.parse(fs.readFileSync(path.join(repoRoot, "tokens/seed.json"), "utf8"))
  for (const [k, v] of Object.entries(change)) seed.seed[k].$value = v
  fs.writeFileSync(path.join(dir, "seed.json"), JSON.stringify(seed))
  await build({
    seedPath: path.join(dir, "seed.json"),
    out: path.join(dir, "out"),
  })
  return fs.readFileSync(path.join(dir, "out/web/tailwind.css"), "utf8")
}

describe("the exported file", () => {
  test("with the default seed it is byte-identical to /tokens.css and the tokens registry item", () => {
    expect(exportCss(DEFAULT_SEED)).toBe(registryTokens())
  })

  test("with another accent it is byte-identical to the token build for that seed", async () => {
    expect(exportCss(seedWith({ accent: hex("7c3aed") }))).toBe(await buildWith({ accent: hex("7c3aed") }))
  })

  test("with a radius level it is byte-identical to the token build for that seed", async () => {
    expect(exportCss(seedWith({ "radius-base": "round" }))).toBe(await buildWith({ "radius-base": "round" }))
  })

  test("with a tint step it is byte-identical to the token build for that seed", async () => {
    const change = { accent: hex("7c5cff"), "gray-tint": 0.5 }
    expect(exportCss(seedWith(change))).toBe(await buildWith(change))
  })

  test("with any accent it carries the one size ladder and its touch raise", () => {
    const css = exportCss(seedWith({ accent: hex("7c3aed") }))
    for (const [step, px] of Object.entries({ sm: 28, md: 32, lg: 36, xl: 44 })) {
      expect(css).toContain(`--size-element-${step}: ${px}px;`)
    }
    const touch = css.slice(css.indexOf("@media (pointer: coarse)"))
    expect(touch).toMatch(/^[^}]*--size-element-md: 36px;\s*--size-element-lg: 44px;\s*--size-element-xl: 48px;/)
  })
}, 60_000)

describe("the live override", () => {
  test("the default theme overrides nothing", () => {
    expect(overrideCss(themeFor(DEFAULT_SEED))).toBe("")
  })

  test("another accent overrides only what changes, in both modes, at raised specificity", () => {
    const css = overrideCss(themeFor(seedWith({ accent: hex("e5484d") })))
    expect(css).toContain('html[data-theme="dark"],html [data-theme="dark"]{')
    expect(css).toContain('html[data-theme="light"],html [data-theme="light"]{')
    expect(css).toContain("--color-accent:")
    expect(css).not.toContain("--spacing-md") // spacing does not depend on the accent
    expect(css).not.toContain("@media") // sizes didn't change, so no touch block
    expect(css.length).toBeLessThan(exportCss(seedWith({ accent: hex("e5484d") })).length / 4)
  })

  test("no accent overrides a size, so the base file's touch sizes stay in charge", () => {
    for (const accent of [hex("e5484d"), hex("000000"), hex("ffffff"), hex("7c5cff")]) {
      const css = overrideCss(themeFor(seedWith({ accent })))
      expect(css, accent).not.toContain("html:root{")
      expect(css, accent).not.toContain("--size-")
    }
  })

  test("a radius level overrides the radius tokens at the root plus the whole touch block, and no color", () => {
    const css = overrideCss(themeFor(seedWith({ "radius-base": "pill" })))
    expect(css).toContain("html:root{")
    expect(css).toContain("--radius-element:9999px")
    expect(css).toContain("--radius-container:20px")
    expect(css).toContain("--radius-inner:6px")
    expect(css).toMatch(/@media \(pointer: coarse\)\{html:root\{--size-element-md:36px;--size-element-lg:44px;--size-element-xl:48px;/)
    expect(css).not.toContain("--color-")
    expect(css).not.toContain('[data-theme="dark"]')
  })

  test("themes are cached by the whole seed", () => {
    expect(themeFor(seedWith({ accent: hex("7c5cff") }))).toBe(themeFor(seedWith({ accent: hex("7c5cff") })))
    expect(themeFor(seedWith({ "radius-base": "round" }))).not.toBe(themeFor(seedWith({ "radius-base": "pill" })))
  })

  test("every accent the panel can reach passes the generator's contrast checks at every tint step", () => {
    for (const accent of ["#000000", "#ffffff", "#ffff00", "#808080", "#00ff00", "#0000ff", "#7c5cff"]) {
      for (const tint of [0, 0.5, 1]) {
        expect(() => themeFor(seedWith({ accent, "gray-tint": tint })), `${accent} ${tint}`).not.toThrow()
      }
    }
  })

  test("hasHue matches the generator: tint changes the greys exactly when the accent has a hue", () => {
    for (const accent of ["111111", "808080", "ffffff", "000000", "12161d", "111112", "fefeff", "7c5cff", "e5484d"].map(hex)) {
      const page = (tint: number) => themeFor(seedWith({ accent, "gray-tint": tint })).dark["color-background-page"]
      expect(page(1) !== page(0), accent).toBe(hasHue(accent))
    }
  })
})

describe("Picked and Used", () => {
  test("a color the theme keeps shows no notice", () => {
    const theme = themeFor(seedWith({ accent: hex("808080") }))
    expect(accentNotice(hex("808080"), usedAccent(theme, "light"), "light")).toBeNull()
  })

  test("a light accent that is moved to pass contrast reads as adjusted", () => {
    const theme = themeFor(seedWith({ accent: hex("ffff00") }))
    const used = usedAccent(theme, "light")
    expect(used).not.toBe(hex("ffff00"))
    expect(accentNotice(hex("ffff00"), used, "light")).toBe("adjusted")
  })

  test("white flips in light mode to keep text visible, and a black or gray accent flips in dark mode", () => {
    const black = seedWith({ accent: hex("000000") })
    const white = seedWith({ accent: hex("ffffff") })
    expect(accentNotice(hex("000000"), usedAccent(themeFor(black), "dark"), "dark")).toBe("flipped")
    expect(accentNotice(hex("ffffff"), usedAccent(themeFor(white), "light"), "light")).toBe("adjusted")
  })
})
```

- [ ] **Step 2: Run the tests, verify they fail.** Run: `npm test -w @werewolf-ui/docs -- theme-defaults theme.test`. Expected: FAIL (`hasHue`, `RADIUS_LEVELS`, `seedFromPrefs` are not exported; `themeFor` keyed by accent string).

- [ ] **Step 3: Implement `apps/docs/lib/theme-defaults.ts`.** Replace the whole file with:

```ts
// The default seed and the theme choices, without the color math, which lib/theme.ts loads only when the panel is used.
import { RADIUS_PRESET_NAMES } from "@werewolf-ui/tokens/radius"
import seedFile from "../../../tokens/seed.json"

type SeedFile = { seed: Record<string, { $value: string | number }> }
const rawSeed = Object.fromEntries(Object.entries((seedFile as SeedFile).seed).map(([k, v]) => [k, v.$value]))

export type RadiusLevel = "sharp" | "default" | "round" | "pill"
export type Seed = {
  accent: string
  "gray-tint": number
  "radius-base": string
}
export const DEFAULT_SEED = rawSeed as unknown as Seed
export const DEFAULT_ACCENT = DEFAULT_SEED.accent

/** Radius levels from square to round, as the token build names them. */
export const RADIUS_LEVELS = RADIUS_PRESET_NAMES as readonly RadiusLevel[]
/** The gray tint steps the panel offers: none, subtle, strong. */
export const TINT_STEPS = [0, 0.5, 1] as const

const HEX = /^#[0-9a-f]{6}$/

/** False for an exact gray (r = g = b): it has no hue for the greys to take, so the generator ignores gray tint. */
export function hasHue(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  return !(r === g && g === b)
}

/** Choices as the prefs store them, unchecked: they come from localStorage. */
export type StoredChoices = { accent?: unknown; tint?: unknown; radius?: unknown }

/** The seed for stored choices. A missing or malformed choice falls back to the default seed's value. */
export function seedFromPrefs({ accent, tint, radius }: StoredChoices): Seed {
  const hex = typeof accent === "string" ? accent.toLowerCase() : ""
  return {
    accent: HEX.test(hex) ? hex : DEFAULT_SEED.accent,
    "gray-tint": typeof tint === "number" && tint >= 0 && tint <= 1 ? tint : DEFAULT_SEED["gray-tint"],
    "radius-base":
      typeof radius === "string" && (RADIUS_LEVELS as readonly string[]).includes(radius)
        ? radius
        : DEFAULT_SEED["radius-base"],
  }
}

/** The choices to store for a seed. A value equal to the default seed's is stored as "" or null, so it follows the default. */
export function prefsFromSeed(seed: Seed): { accent: string; tint: number | null; radius: string } {
  return {
    accent: seed.accent === DEFAULT_SEED.accent ? "" : seed.accent,
    tint: seed["gray-tint"] === DEFAULT_SEED["gray-tint"] ? null : seed["gray-tint"],
    radius: seed["radius-base"] === DEFAULT_SEED["radius-base"] ? "" : seed["radius-base"],
  }
}

export const isDefaultSeed = (seed: Seed) =>
  seed.accent === DEFAULT_SEED.accent &&
  seed["gray-tint"] === DEFAULT_SEED["gray-tint"] &&
  seed["radius-base"] === DEFAULT_SEED["radius-base"]

/** The command that gives a project this exact theme. All three choices, so the project's own seed can't differ. */
export const themeCommand = (seed: Seed) =>
  `npx werewolf-ui theme --accent "${seed.accent}" --gray-tint ${seed["gray-tint"]} --radius-base ${seed["radius-base"]}`
```

- [ ] **Step 4: Implement `apps/docs/lib/theme.ts`.** Replace lines 1-30 (header comment through `exportCss`) with:

```ts
// The theme panel builds a theme in the browser with the same code the token build runs (resolve.mjs), so the
// site never shows a theme the build would refuse and the exported file is the one the install gives.
import { resolveTheme } from "@werewolf-ui/tokens/resolve"
import alias from "../../../tokens/alias.json"
import { DEFAULT_SEED, type Seed } from "@/lib/theme-defaults"

export { DEFAULT_ACCENT, DEFAULT_SEED } from "@/lib/theme-defaults"

export type Theme = {
  dark: Record<string, string>
  light: Record<string, string>
  touch: Record<string, string>
  tailwind: string
}

const cache = new Map<string, Theme>()
const seedKey = (seed: Seed) => JSON.stringify([seed.accent, seed["gray-tint"], seed["radius-base"]])

/** The theme for a seed. Throws when the generator's contrast checks fail for it. */
export function themeFor(seed: Seed): Theme {
  const key = seedKey(seed)
  let theme = cache.get(key)
  if (!theme) {
    theme = resolveTheme(seed, alias) as Theme
    cache.set(key, theme)
    if (cache.size > 20) cache.delete(cache.keys().next().value!)
  }
  return theme
}

/** Contents of werewolf.css for this seed. With the default seed it is byte-identical to /tokens.css. */
export const exportCss = (seed: Seed) => themeFor(seed).tailwind
```

In `overrideCss`, change the default parameter `base: Theme = themeFor(DEFAULT_ACCENT)` to `base: Theme = themeFor(DEFAULT_SEED)`. Nothing else in the file changes.

- [ ] **Step 5: Implement the prefs shape in `apps/docs/lib/site-prefs.ts`.** Replace the header comment and `SitePrefs` type with:

```ts
// Site-wide docs preferences: light/dark and the theme seed (accent, gray tint, radius). Stored in localStorage and
// applied by an inline script in <head> before first paint, so the page never flashes the wrong theme.

export type ThemePref = "system" | "light" | "dark"
/**
 * accent is a hex string, tint a number 0..1, radius a radius level name; "" or null means the default seed's value.
 * css is the override those choices produce.
 */
export type SitePrefs = {
  theme: ThemePref
  accent: string
  tint: number | null
  radius: string
  css: string
}
```

In `savePrefs`, replace the `next` object with:

```ts
  const next: SitePrefs = {
    theme: stored.theme ?? "system",
    accent: stored.accent ?? "",
    tint: stored.tint ?? null,
    radius: stored.radius ?? "",
    css: stored.css ?? "",
    ...patch,
  }
```

Append at the end of the file:

```ts
/**
 * While the stored choice is "system", follow the OS. Runs from the always-mounted panel trigger, so it keeps working
 * while the panel with the mode switch is closed. Returns the cleanup.
 */
export function followSystemTheme(): () => void {
  const mq = window.matchMedia(LIGHT_QUERY)
  const sync = () => {
    const pref = readPrefs(localStorage.getItem(PREFS_KEY)).theme
    if (pref !== "light" && pref !== "dark") document.documentElement.setAttribute("data-theme", resolveTheme("system", mq.matches))
  }
  mq.addEventListener("change", sync)
  return () => mq.removeEventListener("change", sync)
}
```

- [ ] **Step 6: Run the tests, verify they pass.** Run: `npm test -w @werewolf-ui/docs -- theme-defaults theme.test`. Expected: PASS. Then `npm run typecheck -w @werewolf-ui/docs`. Expected: errors only in `components/accent-picker.tsx` (it still calls `themeFor(string)`); Task 4 deletes that file. Note them and continue.

- [ ] **Step 7: Commit.**

```bash
git add apps/docs/lib/theme-defaults.ts apps/docs/lib/theme.ts apps/docs/lib/site-prefs.ts apps/docs/test/theme-defaults.test.ts apps/docs/test/theme.test.ts
git commit -m "feat(docs): build the site theme from a full seed with tint and radius"
```

---

### Task 4: Theme panel in the header

**Files:**

- Create: `apps/docs/components/theme-panel.tsx`
- Delete: `apps/docs/components/accent-picker.tsx`
- Modify: `apps/docs/components/theme-switch.tsx`, `apps/docs/components/site-header.tsx`
- Modify: `apps/docs/lib/dictionaries/en.ts`, `apps/docs/lib/dictionaries/vi.ts`
- Modify: `apps/docs/lib/docs/installation.ts` (EN `accent.text`, VI `accent.text`)
- Modify: `apps/docs/test/header-controls.test.tsx`

**Interfaces:**

- Consumes: everything Task 3 produces; `ToggleGroup`, `ToggleGroupItem` (`type="single"`, `size`, `iconOnly` with required `aria-label`), `Popover`, `PopoverTrigger`, `PopoverContent`, `ColorPicker`, `Button`, `Separator`, `Tabs` from `@/registry/werewolf/ui/*`.
- Produces: `ThemePanel({ dict }: { dict: Pick<Dictionary, "theme" | "accent" | "header"> })`; `ThemeSwitch({ dict, onChange? })`; dictionary section `theme` and key `header.mode`.

- [ ] **Step 1: Dictionaries.** In `apps/docs/lib/dictionaries/en.ts`: in `header`, replace `theme: "Theme",` with `mode: "Mode",`. In `accent`, delete the keys `reset`, `saved`, `copyCss`, `downloadCss`, `copied`, `exportHelp`. After the `accent` section add:

```ts
  theme: {
    trigger: "Theme",
    mode: "Mode",
    accent: "Accent",
    tint: "Gray tint",
    tintNone: "None",
    tintSubtle: "Subtle",
    tintStrong: "Strong",
    tintNoHue: "Tint takes the accent's hue. Pick a colored accent to use it.",
    radius: "Radius",
    radiusSharp: "Sharp",
    radiusDefault: "Default",
    radiusRound: "Round",
    radiusPill: "Pill",
    copyCommand: "Copy command",
    copyCss: "Copy CSS",
    downloadCss: "Download werewolf.css",
    copied: "Copied",
    exportHelp: "Run the command in your project to apply this theme. Or copy the CSS and replace styles/werewolf.css with it.",
    reset: "Reset to default",
    saved: "Saved in this browser.",
  },
```

In `apps/docs/lib/dictionaries/vi.ts`: in `header`, replace `theme: "Chế độ màu",` with `mode: "Chế độ sáng tối",`. In `accent`, delete the same six keys. After `accent` add:

```ts
  theme: {
    trigger: "Giao diện",
    mode: "Chế độ sáng tối",
    accent: "Màu accent",
    tint: "Ám màu xám",
    tintNone: "Không",
    tintSubtle: "Nhẹ",
    tintStrong: "Đậm",
    tintNoHue: "Độ ám lấy hue của màu accent. Chọn một màu accent có sắc để dùng.",
    radius: "Bo góc",
    // Replaced by the 15/10 decision (DECISIONS 2026-10-15): Vuông / Mặc định / Mạnh / Tròn.
    radiusSharp: "Vuông",
    radiusDefault: "Mặc định",
    radiusRound: "Mạnh",
    radiusPill: "Tròn",
    copyCommand: "Copy lệnh",
    copyCss: "Copy CSS",
    downloadCss: "Tải werewolf.css",
    copied: "Đã copy",
    exportHelp: "Chạy lệnh trong dự án để áp theme này. Hoặc copy CSS rồi thay file styles/werewolf.css bằng nó.",
    reset: "Về mặc định",
    saved: "Lưu trên trình duyệt này.",
  },
```

- [ ] **Step 2: Write the failing tests.** In `apps/docs/test/header-controls.test.tsx`:

Replace the imports of `AccentPicker` and `ThemeSwitch` with:

```ts
import { ThemePanel } from "@/components/theme-panel"
import { ThemeSwitch } from "@/components/theme-switch"
```

In the test `"wordmark, sections, then accent, theme, language and CTA in one navigation row"`, rename it to `"wordmark, sections, then theme, language and CTA in one navigation row"` and replace the `order` line with:

```ts
    const order = [`aria-label="Theme"`, `aria-label="Language"`, "Get started"].map((s) => out.indexOf(s))
```

In the Vietnamese markup test, replace `"Màu accent"` in the label list with `"Giao diện"`.

In `"the segmented mode switch applies and restores the selected preference"`, change the tablist label expectation from `"Theme"` to `"Mode"`.

Delete the five AccentPicker tests (from `"typing a color re-themes the page ..."` to `"a stored accent that is not a hex is ignored"`) and add, inside the same `describe("header controls in the browser")`:

```ts
  const openPanel = async () => {
    await press(container.querySelector('button[aria-label="Theme"]')!)
    await settle()
    return document.querySelector('[data-slot="theme-panel"]')!
  }
  const stored = () => JSON.parse(localStorage.getItem(PREFS_KEY)!)
  const style = () => document.getElementById(PREFS_STYLE_ID)!.textContent!

  test("the panel holds mode, accent, gray tint, radius, export and reset, and no density", async () => {
    await act(async () => root.render(<ThemePanel dict={en} />))
    const panel = await openPanel()
    for (const text of ["Mode", "Accent", "Gray tint", "Radius", "Copy command", "Copy CSS", "Download werewolf.css",
      "Reset to default", "Saved in this browser."]) {
      expect(panel.textContent).toContain(text)
    }
    for (const text of ["Density", "Compact", "Comfortable"]) expect(panel.textContent).not.toContain(text)
    expect(panel.querySelector('[role="tablist"]')!.getAttribute("aria-label")).toBe("Mode")
    const radius = [...panel.querySelectorAll('[data-slot="theme-radius"] button')]
    expect(radius.map((b) => b.getAttribute("aria-label"))).toEqual(["Sharp", "Default", "Round", "Pill"])
    expect(radius[1].getAttribute("data-state")).toBe("on")
  })

  test("a radius level re-themes the page and is saved", async () => {
    await act(async () => root.render(<ThemePanel dict={en} />))
    const panel = await openPanel()
    await press(panel.querySelector('[aria-label="Round"]')!)
    await settle()
    expect(stored().radius).toBe("round")
    expect(style()).toContain("--radius-element:12px")
    expect(stored().css).toBe(style())
    expect(panel.querySelector('[aria-label="Round"]')!.getAttribute("data-state")).toBe("on")
    // A click on the selected level keeps it selected.
    await press(panel.querySelector('[aria-label="Round"]')!)
    await settle()
    expect(stored().radius).toBe("round")
  })

  test("gray tint is off for a gray accent and works for a colored one", async () => {
    await act(async () => root.render(<ThemePanel dict={en} />))
    let panel = await openPanel()
    const tint = () => [...document.querySelectorAll('[data-slot="theme-tint"] button')] as HTMLButtonElement[]
    expect(tint().every((b) => b.disabled)).toBe(true)
    expect(panel.textContent).toContain("Tint takes the accent's hue. Pick a colored accent to use it.")
    await act(async () => root.unmount())

    localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: "dark", accent: hex("7c5cff") }))
    root = createRoot(container)
    await act(async () => root.render(<ThemePanel dict={en} />))
    await settle()
    panel = await openPanel()
    expect(tint().some((b) => b.disabled)).toBe(false)
    await press(tint()[1])
    await settle()
    expect(stored().tint).toBe(0.5)
    expect(style()).toContain("--color-background-page")
  })

  test("typing an accent re-themes the page, saves it, and shows Picked and Used when the generator changes it", async () => {
    await act(async () => root.render(<ThemePanel dict={en} />))
    await openPanel()
    const trigger = document.querySelector('[data-slot="color-picker-trigger"]') as HTMLElement
    expect(trigger.getAttribute("aria-label")).toBe(`Accent color, ${hex("111111")}`)
    // The default accent is flipped in dark mode, so the panel already explains it.
    expect(document.querySelector('[data-slot="accent-used"]')?.textContent).toContain("Flipped for dark mode so it stays visible.")
    await press(trigger)
    await settle()
    const input = document.querySelector('[data-slot="color-picker-hex"] input') as HTMLInputElement
    await type(input, "e5484d")
    await act(async () => input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })))
    await settle()
    expect(style()).toContain("--color-accent")
    expect(stored().accent).toBe(hex("e5484d"))
    expect(stored().css).toBe(style())
    expect(trigger.getAttribute("aria-label")).toBe(`Accent color, ${hex("e5484d")}`)
    expect(document.documentElement.hasAttribute("data-theme-dragging")).toBe(false)
  })

  test("Copy command copies all three choices", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true })
    localStorage.setItem(PREFS_KEY, JSON.stringify({ accent: hex("7c5cff"), tint: 0.5, radius: "round" }))
    await act(async () => root.render(<ThemePanel dict={en} />))
    await settle()
    const panel = await openPanel()
    await press([...panel.querySelectorAll("button")].find((b) => b.textContent === "Copy command")!)
    expect(writeText).toHaveBeenCalledWith(`npx werewolf-ui theme --accent "${hex("7c5cff")}" --gray-tint 0.5 --radius-base round`)
  })

  test("Reset to default clears accent, tint and radius and keeps the mode", async () => {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: "light", accent: hex("e5484d"), tint: 0.5, radius: "pill", css: "x{}" }))
    await act(async () => root.render(<ThemePanel dict={en} />))
    await settle()
    const panel = await openPanel()
    await press([...panel.querySelectorAll("button")].find((b) => b.textContent === "Reset to default")!)
    await settle()
    expect(stored()).toEqual({ theme: "light", accent: "", tint: null, radius: "", css: "" })
    expect(style()).toBe("")
  })

  test("prefs from an older build or with malformed choices are cleaned on load", async () => {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: "dark", accent: "", density: "compact", css: "html:root{--size-element-md:32px}" }))
    await act(async () => root.render(<ThemePanel dict={en} />))
    await settle()
    expect(stored()).toEqual({ theme: "dark", accent: "", tint: null, radius: "", css: "" })
    await act(async () => root.unmount())

    localStorage.setItem(PREFS_KEY, JSON.stringify({ accent: "blue", tint: 7, radius: "rounded", css: "x{}" }))
    root = createRoot(container)
    await act(async () => root.render(<ThemePanel dict={en} />))
    await settle()
    expect(stored()).toEqual({ theme: "system", accent: "", tint: null, radius: "", css: "" })

    await act(async () => root.unmount())
    localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: "dark", accent: hex("e5484d"), density: "comfortable", css: "html:root{--size-element-md:40px}" }))
    root = createRoot(container)
    await act(async () => root.render(<ThemePanel dict={en} />))
    await settle()
    expect(Object.keys(stored()).sort()).toEqual(["accent", "css", "radius", "theme", "tint"])
    expect(stored().css).toContain("--color-accent")
    expect(stored().css).not.toContain("--size-")
  })

  test("with the panel closed, an OS change still re-themes the page while the choice is System", async () => {
    let listener: (() => void) | undefined
    let light = false
    window.matchMedia = ((query: string) => ({
      get matches() {
        return light
      },
      media: query,
      addEventListener: (_: string, fn: () => void) => (listener = fn),
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
    await act(async () => root.render(<ThemePanel dict={en} />))
    light = true
    await act(async () => listener!())
    expect(document.documentElement.getAttribute("data-theme")).toBe("light")
    localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: "dark" }))
    light = false
    await act(async () => listener!())
    expect(document.documentElement.getAttribute("data-theme")).toBe("light") // an explicit choice is not overridden
  })
```

- [ ] **Step 3: Run the tests, verify they fail.** Run: `npm test -w @werewolf-ui/docs -- header-controls`. Expected: FAIL with `Failed to resolve import "@/components/theme-panel"`.

- [ ] **Step 4: Update `apps/docs/components/theme-switch.tsx`.** Change the import from `@/lib/site-prefs` to `import { PREFS_KEY, readPrefs, savePrefs, type ThemePref } from "@/lib/site-prefs"`, delete `const LIGHT_QUERY = ...` and the whole effect commented `// Follow the OS while the choice is "system".` (that job moves to `followSystemTheme`, called by the always-mounted panel). Change the signature and handlers to:

```tsx
/** System, Light and Dark, icon only, names in aria-label and title. */
export function ThemeSwitch({ dict, onChange }: { dict: Dictionary["header"]; onChange?: (theme: ThemePref) => void }) {
```

```tsx
      onValueChange={(value) => {
        setTheme(value as ThemePref)
        savePrefs({ theme: value as ThemePref })
        onChange?.(value as ThemePref)
      }}
```

and `aria-label={dict.theme}` becomes `aria-label={dict.mode}`.

- [ ] **Step 5: Create `apps/docs/components/theme-panel.tsx`.**

```tsx
"use client"

import * as React from "react"
import {
  IconBorderCornerIos,
  IconBorderCornerPill,
  IconBorderCornerRounded,
  IconBorderCornerSquare,
  IconPalette,
} from "@tabler/icons-react"

import { Button } from "@/registry/werewolf/ui/button"
import { ColorPicker } from "@/registry/werewolf/ui/color-picker"
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/werewolf/ui/popover"
import { Separator } from "@/registry/werewolf/ui/separator"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/ui/toggle-group"
import type { Dictionary } from "@/lib/dictionaries"
import { PREFS_KEY, followSystemTheme, previewCss, readPrefs, savePrefs, setDragging } from "@/lib/site-prefs"
import {
  DEFAULT_SEED,
  RADIUS_LEVELS,
  TINT_STEPS,
  hasHue,
  isDefaultSeed,
  prefsFromSeed,
  seedFromPrefs,
  themeCommand,
  type RadiusLevel,
  type Seed,
} from "@/lib/theme-defaults"
import { ThemeSwitch } from "./theme-switch"

type ThemeModule = typeof import("@/lib/theme")
// The color math is large and only the panel needs it, so it loads on first use.
let themeModule: Promise<ThemeModule> | undefined
const loadTheme = () => (themeModule ??= import("@/lib/theme"))

const currentMode = (): "dark" | "light" =>
  document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark"

type Used = { picked: string; used: string; notice: "adjusted" | "flipped" | null }

// Square to round, one Tabler corner per level. These icons have no filled variant; the toggle's own on state marks
// the selected one.
const RADIUS_ICONS: Record<RadiusLevel, typeof IconBorderCornerSquare> = {
  sharp: IconBorderCornerSquare,
  default: IconBorderCornerRounded,
  round: IconBorderCornerIos,
  pill: IconBorderCornerPill,
}

const rowLabel = "text-sm font-medium text-text-primary"

/**
 * Mode, accent, gray tint and radius for the whole site. Themes come from the token build's own code, so every
 * choice gets the same contrast checks, and the copied command and file give a project exactly this theme.
 */
export function ThemePanel({ dict }: { dict: Pick<Dictionary, "theme" | "accent" | "header"> }) {
  const t = dict.theme
  const [seed, setSeed] = React.useState<Seed>(DEFAULT_SEED)
  const [used, setUsed] = React.useState<Used | null>(null)
  const [copied, setCopied] = React.useState<"command" | "css" | null>(null)
  const frame = React.useRef(0)
  const latest = React.useRef<Seed>(DEFAULT_SEED)
  const saved = React.useRef<Seed>(DEFAULT_SEED)
  const tintId = React.useId()
  const tintHelpId = React.useId()
  const radiusId = React.useId()

  const evaluate = React.useCallback(async (next: Seed) => {
    const theme = await loadTheme()
    const built = theme.themeFor(next)
    const mode = currentMode()
    const usedHex = theme.usedAccent(built, mode)
    setUsed({ picked: next.accent, used: usedHex, notice: theme.accentNotice(next.accent, usedHex, mode) })
    return isDefaultSeed(next) ? "" : theme.overrideCss(built)
  }, [])

  // Follows the OS while the mode is System, also while the panel (and its mode switch) is closed.
  React.useEffect(() => followSystemTheme(), [])

  React.useEffect(() => {
    const stored = readPrefs(localStorage.getItem(PREFS_KEY))
    const next = seedFromPrefs(stored)
    setSeed(next)
    latest.current = next
    saved.current = next
    // The stored CSS comes from the build the choices were made on; rebuild it from this build's tokens. The default
    // seed overrides nothing, so CSS, densities or malformed choices an older build left behind are cleared.
    if (!isDefaultSeed(next)) {
      evaluate(next)
        .then((css) => savePrefs({ ...prefsFromSeed(next), css }))
        .catch(() => {})
    } else if (stored.css || stored.accent || stored.tint != null || stored.radius || "density" in stored) {
      savePrefs({ ...prefsFromSeed(DEFAULT_SEED), css: "" })
    }
  }, [evaluate])

  const commit = async (next: Seed) => {
    cancelAnimationFrame(frame.current)
    frame.current = 0
    setSeed(next)
    latest.current = next
    try {
      const css = await evaluate(next)
      savePrefs({ ...prefsFromSeed(next), css })
      saved.current = next
    } catch {
      // The generator refused this seed: keep the last good theme on the page and in the controls.
      setSeed(saved.current)
      latest.current = saved.current
    } finally {
      setDragging(false)
    }
  }

  // Live: at most one theme update per animation frame while the accent is dragged.
  const previewAccent = (accent: string) => {
    const next = { ...latest.current, accent }
    setSeed(next)
    latest.current = next
    setDragging(true)
    if (frame.current) return
    frame.current = requestAnimationFrame(() => {
      frame.current = 0
      evaluate(latest.current)
        .then(previewCss)
        .catch(() => {})
    })
  }

  // A single-select group clears its value when the selected item is pressed again; one step always stays selected.
  const pickTint = (value: string) => value && void commit({ ...latest.current, "gray-tint": Number(value) })
  const pickRadius = (value: string) => value && void commit({ ...latest.current, "radius-base": value })

  const flash = (what: "command" | "css") => {
    setCopied(what)
    setTimeout(() => setCopied(null), 2000)
  }
  const exportFile = async () => (await loadTheme()).exportCss(latest.current)
  const copyCommand = async () => {
    try {
      await navigator.clipboard.writeText(themeCommand(latest.current))
      flash("command")
    } catch {
      // Clipboard refused: the label stays as it is.
    }
  }
  const copyCss = async () => {
    try {
      await navigator.clipboard.writeText(await exportFile())
      flash("css")
    } catch {
      // Clipboard refused: the label stays as it is.
    }
  }
  const download = async () => {
    const url = URL.createObjectURL(new Blob([await exportFile()], { type: "text/css" }))
    const link = Object.assign(document.createElement("a"), { href: url, download: "werewolf.css" })
    link.click()
    URL.revokeObjectURL(url)
  }

  const tintOn = hasHue(seed.accent)
  const tintLabels = [t.tintNone, t.tintSubtle, t.tintStrong]
  const tintValue = (TINT_STEPS as readonly number[]).includes(seed["gray-tint"]) ? String(seed["gray-tint"]) : ""
  const radiusLabels: Record<RadiusLevel, string> = {
    sharp: t.radiusSharp,
    default: t.radiusDefault,
    round: t.radiusRound,
    pill: t.radiusPill,
  }

  return (
    <Popover onOpenChange={(open) => open && void evaluate(latest.current).catch(() => {})}>
      <PopoverTrigger asChild>
        <Button variant="secondary" size="sm" aria-label={t.trigger}>
          <IconPalette size={16} aria-hidden />
          <span className="hidden sm:inline">{t.trigger}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" aria-label={t.trigger} data-slot="theme-panel" className="flex w-80 flex-col gap-md">
        <div className="flex flex-col gap-xs">
          <span className={rowLabel}>{t.mode}</span>
          <ThemeSwitch dict={dict.header} onChange={() => void evaluate(latest.current).catch(() => {})} />
        </div>

        <div className="flex flex-col gap-xs">
          <span className={rowLabel}>{t.accent}</span>
          <ColorPicker
            aria-label={dict.accent.trigger}
            title={dict.accent.title}
            variant="input"
            size="sm"
            align="end"
            className="w-full"
            value={seed.accent}
            onValueChange={previewAccent}
            onValueCommit={(hex) => void commit({ ...latest.current, accent: hex })}
            hexLabel={dict.accent.hex}
            hexPlaceholder={dict.accent.placeholder}
            hexError={dict.accent.invalid}
            areaLabel={dict.accent.areaLabel}
            hueLabel={dict.accent.hueLabel}
            saturationLabel={dict.accent.saturationLabel}
            brightnessLabel={dict.accent.brightnessLabel}
          >
            <p className="text-sm text-text-secondary">{dict.accent.help}</p>
          </ColorPicker>
          {used?.notice && (
            <div className="flex flex-col gap-xs" data-slot="accent-used">
              <div className="flex items-center gap-md text-sm text-text-secondary">
                <AccentSample label={dict.accent.picked} color={used.picked} />
                <AccentSample label={dict.accent.used} color={used.used} />
              </div>
              <p className="text-sm text-text-secondary">
                {used.notice === "flipped" ? dict.accent.flipped : dict.accent.adjusted}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-xs" data-slot="theme-tint">
          <span id={tintId} className={rowLabel}>
            {t.tint}
          </span>
          <ToggleGroup
            type="single"
            size="sm"
            aria-labelledby={tintId}
            aria-describedby={tintOn ? undefined : tintHelpId}
            disabled={!tintOn}
            value={tintValue}
            onValueChange={pickTint}
          >
            {TINT_STEPS.map((step, i) => (
              <ToggleGroupItem key={step} value={String(step)}>
                {tintLabels[i]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          {!tintOn && (
            <p id={tintHelpId} className="text-sm text-text-secondary">
              {t.tintNoHue}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-xs" data-slot="theme-radius">
          <span id={radiusId} className={rowLabel}>
            {t.radius}
          </span>
          <div className="flex items-center gap-sm">
            <ToggleGroup
              type="single"
              size="sm"
              aria-labelledby={radiusId}
              value={seed["radius-base"]}
              onValueChange={pickRadius}
            >
              {RADIUS_LEVELS.map((level) => {
                const Icon = RADIUS_ICONS[level]
                return (
                  <ToggleGroupItem key={level} value={level} iconOnly aria-label={radiusLabels[level]} title={radiusLabels[level]}>
                    <Icon size={16} aria-hidden />
                  </ToggleGroupItem>
                )
              })}
            </ToggleGroup>
            <span aria-hidden className="text-sm text-text-secondary">
              {radiusLabels[seed["radius-base"] as RadiusLevel]}
            </span>
          </div>
        </div>

        <Separator />

        <div className="flex flex-col gap-xs">
          <div className="flex flex-wrap gap-sm">
            <Button variant="solid" size="sm" onClick={copyCommand}>
              {copied === "command" ? t.copied : t.copyCommand}
            </Button>
            <Button variant="secondary" size="sm" onClick={copyCss}>
              {copied === "css" ? t.copied : t.copyCss}
            </Button>
            <Button variant="secondary" size="sm" onClick={download}>
              {t.downloadCss}
            </Button>
          </div>
          <p className="text-sm text-text-secondary">{t.exportHelp}</p>
        </div>

        <div className="flex items-center justify-between gap-md text-sm text-text-secondary">
          <Button variant="ghost" size="sm" onClick={() => void commit(DEFAULT_SEED)}>
            {t.reset}
          </Button>
          <span>{t.saved}</span>
        </div>
      </PopoverContent>
    </Popover>
  )
}

function AccentSample({ label, color }: { label: string; color: string }) {
  return (
    <span className="inline-flex items-center gap-xs">
      <span aria-hidden className="size-4 rounded-inner border border-border-strong" style={{ backgroundColor: color }} />
      <span>
        {label} <span className="font-mono text-text-primary">{color}</span>
      </span>
    </span>
  )
}
```

- [ ] **Step 6: Wire the header and delete the old picker.** In `apps/docs/components/site-header.tsx` replace `import { AccentPicker } from "./accent-picker"` with `import { ThemePanel } from "./theme-panel"`, delete `import { ThemeSwitch } from "./theme-switch"`, and replace the two lines `<AccentPicker dict={dict.accent} />` and `<ThemeSwitch dict={dict.header} />` with:

```tsx
          <ThemePanel dict={dict} />
```

Then run `git rm apps/docs/components/accent-picker.tsx`.

- [ ] **Step 7: Installation copy.** In `apps/docs/lib/docs/installation.ts`, EN `accent.text` becomes:

```ts
      text: 'Preview a theme with the Theme panel in the header: accent, gray tint and radius. Copy command gives you the theme command with your choices, or replace <hex> below with your chosen hex color. The theme command updates your app\'s seed and generated stylesheet. You can also set --gray-tint and --radius-base (sharp, default, round, pill); omitted choices are preserved.',
```

VI `accent.text` becomes:

```ts
      text: "Xem thử theme bằng panel Giao diện trên header: màu accent, độ ám xám và bo góc. Nút Copy lệnh cho bạn lệnh theme với các lựa chọn đó, hoặc thay <hex> bên dưới bằng mã hex bạn chọn. Lệnh theme cập nhật seed và stylesheet của app. Bạn có thể đặt thêm --gray-tint và --radius-base (sharp, default, round, pill); các lựa chọn không truyền vào được giữ nguyên.",
```

- [ ] **Step 8: Run the tests, verify they pass.** Run: `npm test -w @werewolf-ui/docs`. Expected: PASS for the whole docs suite, including `no-references.test.ts` and `registry-classes.test.ts`. Then `npm run typecheck -w @werewolf-ui/docs`. Expected: no errors. (No test pins the old installation sentence; checked 2026-10-14.)

- [ ] **Step 9: Check and commit.** Run: `rg -n "\x{2014}" apps/docs/components apps/docs/lib apps/docs/test` (expected: no output) and `rg -n "accent-picker|AccentPicker" apps/docs --glob '!.next'` (expected: no output). Then:

```bash
git add apps/docs
git commit -m "feat(docs): one Theme panel for mode, accent, gray tint and radius with a copyable command"
```

---

### Task 5: Decision log, spec corrections and full verification

**Files:**

- Modify: `docs/DECISIONS.md` (append), `docs/specs/2026-10-14-theme-panel-design.md`

**Interfaces:**

- Consumes: Tasks 1 to 4 merged on the branch.
- Produces: a branch ready for a draft PR.

- [ ] **Step 1: Append to `docs/DECISIONS.md`.**

```markdown
## 2026-10-14: four radius levels and the Theme panel (Joey; pending review)

- Radius has four levels from square to round: `sharp` 2/4/6/8, `default` 4/8/12/16 (level 2, still the default seed), new `round` 6/12/16/20, and `pill` raised to 6/full/20/28 (container 16 to 20, page 24 to 28, item 11 to 15) so every step is at least as round as `round`. Names kept so `0.1.0-alpha.0` seeds still work. `round` equals a `"12px"` seed. The presets live in `packages/tokens/src/radius.mjs`, the one list the build, core, MCP and docs read.
- `radius-inner` is capped at 6px for every seed: at 8px the 16px Checkbox becomes a circle and reads as a radio button. px seeds above 10px get a smaller `radius-inner` (for example `"12px"`: 8 to 6).
- The docs site gets one Theme panel in the header (a Popover) for mode, accent, gray tint (None 0, Subtle 0.5, Strong 1) and radius, replacing the separate accent picker and mode switch. Gray tint is disabled for an exact gray accent, which has no hue to give the greys. Copy command gives `npx werewolf-ui theme --accent ... --gray-tint ... --radius-base ...` with all three choices. Prefs store `tint` and `radius` beside the accent.
- Not added: font choice (fonts are fixed), density (removed 2026-10-10), shadow strength (would be a new seed choice), curated combos, a seed.json download.
- No new public token and no change to the default seed or color math. Consumers on `pill` get rounder cards and dialogs on their next token build.
```

- [ ] **Step 2: Correct the spec.** In `docs/specs/2026-10-14-theme-panel-design.md`:
  - Gray tint section, first bullet: replace "When the accent is achromatic (OKLCH chroma below 0.02, which includes the default `#111111`), gray tint has no effect: the greys take the accent hue, and a gray accent has none." with "When the accent is an exact gray (r = g = b, such as the default `#111111`), gray tint has no effect: the greys take the accent hue, and an exact gray has none. A near-gray such as `#12161d` has a hue and takes the tint."
  - Data flow section: replace "`tint` is a number or absent, `radius` a preset name or absent. Absent means the default seed value" with "`tint` is a number or null, `radius` a preset name or \"\". null and \"\" mean the default seed value".
  - Scope, the `packages/cli/src/run.mjs` bullet: replace with "`docs/cli.md` and `packages/cli/README.md` name the four presets; the CLI usage line keeps `--radius-base <preset|px>`."
  - Status line: "Status: approved (Joey, 2026-10-14)."

- [ ] **Step 3: Full test run.** Run: `npm ci && npm run build:cli && npm test`. Expected: every workspace passes. Record the pass count per workspace for the PR body.

- [ ] **Step 4: Browser check.** Start the docs (`npm run dev`, http://localhost:3100). Check, in dark and light:
  - `/components`: each radius level changes the corners of buttons, cards and menus; `pill` makes buttons full pills; the checkbox stays a rounded square at `round` and `pill`.
  - A Dialog at each level: the dialog corner grows 8, 16, 20, 28px.
  - Gray tint: disabled with the help line at `#111111`; with `#7c5cff`, Subtle and Strong tint the page and surfaces.
  - Copy command, then paste: the command matches the panel.
  - Reload: the theme is there before first paint, with no flash.
  - Narrow screen (375px): the trigger shows only the icon and the panel fits on screen.

- [ ] **Step 5: Check and commit.** Run: `rg -n "\x{2014}" docs/DECISIONS.md docs/specs/2026-10-14-theme-panel-design.md docs/plans/2026-10-14-theme-panel.md` (expected: no output). Then:

```bash
git add docs/DECISIONS.md docs/specs/2026-10-14-theme-panel-design.md
git commit -m "docs(decisions): four radius levels and the Theme panel"
```

- [ ] **Step 6: Draft PR.** Push the branch and open a draft PR. Body: what changed (four radius levels, inner cap, Theme panel, Copy command), the pass counts from Step 3, the consumer impact (`pill` values, px seeds above 10px), open items (VI radius labels, Designer sign-off for `round` and the new `pill`), no new dependency, and the last line "Do not merge before Chief of Staff review".
