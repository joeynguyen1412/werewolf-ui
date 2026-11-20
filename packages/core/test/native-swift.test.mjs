import { withoutPressStates } from '../src/native/mapping/press.mjs';
import test from 'node:test';
import { nativeSpecs, pascal } from '../../../scripts/native-components.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { renderTokens } from '@werewolf-ui/tokens/write';
import { readSeed } from '@werewolf-ui/tokens/build';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { runtimeOwned } from '../src/native/mapping/behaviors.mjs';
import { evaluate, propertyBlocks } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const readJson = (relative) => JSON.parse(readFileSync(new URL(relative, import.meta.url), 'utf8'));
const tag = readJson('./fixtures/native-swift/tag.json');
const chip = readJson('./fixtures/native-swift/chip.json');
const badge = manifest.items.find((item) => item.name === 'badge').spec;
const button = manifest.items.find((item) => item.name === 'button').spec;
const switchSpec = manifest.items.find((item) => item.name === 'switch').spec;
const VERSION = '0.0.0-test';
const goldenDir = new URL('./golden/ios/', import.meta.url);

function irFor(spec) {
  return resolveSpec(spec, { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens });
}

const emitted = (spec) => emitSwift(irFor(spec), { version: VERSION });
const input = manifest.items.find((item) => item.name === 'input').spec;
const label = readJson('../../../components/label.spec.json');
const separator = readJson('../../../components/separator.spec.json');
const cardSpec = readJson('../../../components/card.spec.json');
const spinnerSpec = readJson('../../../components/spinner.spec.json');
const emptyStateSpec = readJson('../../../components/empty-state.spec.json');
const alertSpec = readJson('../../../components/alert.spec.json');
const tokenSpec = readJson('../../../components/token.spec.json');
const kbdSpec = readJson('../../../components/kbd.spec.json');
const skeletonSpec = readJson('../../../components/skeleton.spec.json');
const linkSpec = readJson('../../../components/link.spec.json');
const textareaSpec = readJson('../../../components/textarea.spec.json');
const checkboxSpec = readJson('../../../components/checkbox.spec.json');
const radioGroupSpec = readJson('../../../components/radio-group.spec.json');
const progressSpec = readJson('../../../components/progress.spec.json');
const avatarSpec = readJson('../../../components/avatar.spec.json');
const toggleSpec = readJson('../../../components/toggle.spec.json');
const tabsSpec = readJson('../../../components/tabs.spec.json');
const toggleGroupSpec = readJson('../../../components/toggle-group.spec.json');
const fieldSpec = readJson('../../../components/field.spec.json');
const FIXTURES = [['tag', tag, 'WerewolfTag'], ['chip', chip, 'WerewolfChip'], ...nativeSpecs().map((spec) => [spec.name, spec, `Werewolf${pascal(spec.name)}`])];

const balanced = (code) => {
  const stripped = code.replace(/"(?:[^"\\\n]|\\.)*"/g, '""').replace(/\/\/.*$/gm, '');
  const stack = [];
  const pairs = { ')': '(', ']': '[', '}': '{' };
  for (const ch of stripped) {
    if ('([{'.includes(ch)) stack.push(ch);
    else if (pairs[ch] && stack.pop() !== pairs[ch]) return false;
  }
  return stack.length === 0;
};

function numericLiteralsOutsideTokens(code) {
  const found = [];
  const lines = code.replace(/"(?:[^"\\\n]|\\.)*"/g, '""').split('\n');
  for (const line of lines) {
    const body = line.replace(/\/\/.*$/, '').replace(/#available\([^)]*\)/, '');
    for (const match of body.matchAll(/(?<![A-Za-z_.$\d])(\d+(?:\.\d+)?)(?![\w.]*\w)/g)) {
      const value = match[1];
      if (value === '0' || value === '1') continue;
      const before = body.slice(0, match.index).trimEnd();
      const after = body.slice(match.index + value.length).trimStart();
      const arithmetic = /[*/+-]$/.test(before) || /^[*/+-]/.test(after);
      if (/:\s*(Double|Int)\s*=$/.test(before)) continue;
      if (!arithmetic) found.push(`${value} in: ${line.trim()}`);
    }
  }
  return found;
}

for (const [name, spec, typeName] of FIXTURES) {
  test(`${name}: the output passes the structural lint`, () => {
    const { path: file, content } = emitted(spec);
    assert.equal(file, `${typeName}.swift`);
    assert.ok(content.startsWith(`// Generated file, must not be edited by hand. Source: components/${name}.spec.json (werewolf-ui ${VERSION}).\n`), 'header');
    assert.ok(balanced(content), 'unbalanced braces or parentheses');
    assert.ok(!/Color\(\s*\.sRGB|Color\(red:|Color\(white:|UIColor\(/.test(content), 'a color literal');
    assert.ok(!/#[0-9A-Fa-f]{6,8}\b|0x[0-9A-Fa-f]{6,8}\b/.test(content), 'a hex literal');
    assert.deepEqual(numericLiteralsOutsideTokens(content), []);
    assert.ok(!content.includes('\u2014'), 'em dash');
    assert.ok(!/\bTODO\b|\bFIXME\b/.test(content), 'TODO left in');
    assert.ok(!/[ \t]+$/m.test(content), 'trailing whitespace');
    assert.ok(content.endsWith('}\n') && !content.endsWith('\n\n'), 'one final newline');
    assert.ok(new RegExp(`public struct ${typeName}[<:\\s]`).test(content), 'the file name equals the type name');
    assert.match(content, /^import SwiftUI$/m);
  });

  test(`${name}: the output matches the golden file`, async () => {
    const { path: file, content } = emitted(spec);
    const target = new URL(file, goldenDir);
    if (process.env.UPDATE_GOLDEN === '1') {
      await fs.mkdir(goldenDir, { recursive: true });
      await fs.writeFile(target, content);
    }
    assert.equal(content, await fs.readFile(target, 'utf8'));
  });

  test(`${name}: emitting twice, and from a spec with reordered keys, gives the same bytes`, () => {
    const first = emitted(spec);
    assert.deepEqual(emitted(spec), first);
    const reorder = (value) => {
      if (Array.isArray(value)) return value.map(reorder);
      if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).reverse().map(([key, inner]) => [key, reorder(inner)]));
      return value;
    };
    const reordered = reorder(spec);
    assert.deepEqual(emitted(reordered), first);
  });

  test(`${name}: every bound token appears as a t.camelName reference`, () => {
    const { content } = emitted(spec);
    const ir = withoutPressStates(irFor(spec));
    for (const combination of ir.combinations) {
      for (const binding of combination.bindings) {
        if (binding.part === 'hitArea' || !binding.token || runtimeOwned(ir, binding, 'swift')) continue;
        const reference = `t.${binding.token.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase())}`;
        assert.ok(content.includes(reference), `${name}: ${reference} (${binding.part}.${binding.property})`);
      }
    }
  });

  test(`${name}: a marker line comes before every variant and state branch`, () => {
    const { content } = emitted(spec);
    const lines = content.split('\n');
    for (const [index, line] of lines.entries()) {
      if (/^\s*case \.\w+:$/.test(line) || /^\s*case (true|false):$/.test(line)) {
        assert.match(lines[index - 1], /^\s*\/\/ werewolf:[a-zA-Z-]+=[\w-]+$/, `case without a marker: ${line.trim()}`);
      }
    }
    const variantDeferred = spec.native?.deferred?.props?.includes('variant');
    for (const variant of Object.keys(variantDeferred ? {} : spec.tokens.variants?.variant ?? {}).filter((value) => !spec.native?.deferred?.variant?.includes(value))) {
      assert.ok(content.includes(`// werewolf:variant=${variant}`), `marker for variant ${variant}`);
    }
  });
}

test('tag: a static box has no button, no hit area and no interaction state', () => {
  const { content } = emitted(tag);
  assert.doesNotMatch(content, /ButtonStyle|Button\(|werewolfHitArea|onHover|FocusState|werewolfPressScale/);
  assert.match(content, /public enum WerewolfTagVariant \{\n    case neutral\n    case accent\n\}/);
  assert.match(content, /public enum WerewolfTagSize \{\n    case sm\n    case md\n\}/);
  assert.match(content, /\.werewolfFont\(\.sans, size: /);
  assert.match(content, /Environment\(\\\.werewolfTheme\) private var t/);
  assert.match(content, /\/\/ werewolf:size=sm/);
  assert.match(content, /\/\/ werewolf:size=md/);
});

test('chip: a pressable root uses a ButtonStyle for isPressed, the hit area, press scale, focus ring and overlay', () => {
  const { content } = emitted(chip);
  assert.match(content, /Button\(action: action\)/);
  assert.match(content, /private struct WerewolfChipButtonStyle: ButtonStyle/);
  assert.match(content, /configuration\.isPressed/);
  assert.match(content, /\.werewolfHitArea\(\)/);
  assert.match(content, /\.werewolfPressScale\(/);
  assert.match(content, /\.werewolfFocusRing\(/);
  assert.match(content, /\.werewolfOverlay\(/);
  assert.match(content, /WerewolfMotion\(\)/);
  assert.match(content, /\.animation\(/);
  assert.match(content, /@Environment\(\\\.isEnabled\) private var isEnabled/);
  assert.match(content, /@State private var isHovered = false/);
  assert.match(content, /@FocusState private var isFocused: Bool/);
  assert.match(content, /\.onHover \{ isHovered = \$0 \}/);
  assert.match(content, /\/\/ werewolf:state=disabled/);
  assert.match(content, /\/\/ werewolf:state=pressed/);
  assert.match(content, /\/\/ werewolf:state=hover/);
  assert.match(content, /\/\/ werewolf:state=focus-visible/);
  assert.match(content, /\/\/ werewolf:state=default/);
});

test('chip: states resolve in the order disabled, pressed, hover, focus-visible, default', () => {
  const { content } = emitted(chip);
  const precedence = ['disabled', 'pressed', 'hover', 'focus-visible', 'default'];
  const blocks = content.split('\n    private var ').slice(1);
  let checked = 0;
  for (const block of blocks) {
    const states = [...block.matchAll(/\/\/ werewolf:state=([\w-]+)/g)].map((match) => match[1]);
    const ranks = states.map((state) => precedence.indexOf(state));
    if (states.length > 1) checked += 1;
    for (const state of states) assert.ok(ranks[states.indexOf(state)] > -1, state);
    const perCase = block.split(/\/\/ werewolf:variant=/).map((part) => [...part.matchAll(/\/\/ werewolf:state=([\w-]+)/g)].map((match) => precedence.indexOf(match[1])));
    for (const ranksInCase of perCase) assert.deepEqual(ranksInCase, [...ranksInCase].sort((a, b) => a - b), block.slice(0, 40));
  }
  assert.ok(checked >= 3);
});

test('chip: the pressed overlay differs per variant', () => {
  const { content } = emitted(chip);
  assert.ok(content.includes('t.colorOverlayPressedOnAccent'));
  assert.ok(content.includes('t.colorOverlayPressed'));
  assert.ok(content.includes('t.colorOverlayHoverOnAccent'));
});

test('the Swift types come from the binding types, and the property table only backs bindings without one', () => {
  const withTypes = emitted(chip).content;
  const { alias: _alias, ...tokensWithoutAlias } = manifest.tokens;
  const untyped = resolveSpec(chip, { bindingProperties: manifest.bindingProperties, tokens: tokensWithoutAlias });
  assert.ok(untyped.combinations.every((row) => row.bindings.every((binding) => binding.type === undefined)));
  assert.equal(emitSwift(untyped, { version: VERSION }).content, withTypes);
  assert.match(withTypes, /private var rootBackgroundColor: Color\?/);
  assert.match(withTypes, /private var rootTransitionDuration: TimeInterval\?/);
  assert.match(withTypes, /private var rootTransitionTimingFunction: WerewolfEasing\?/);
  assert.match(withTypes, /private var labelFontWeight: Double\?/);
  assert.match(withTypes, /private var labelFontFamily: String\?/);

  const mixed = irFor(chip);
  const binding = mixed.combinations[0].bindings.find((candidate) => candidate.property === 'height');
  binding.type = 'color';
  assert.throws(() => emitSwift(mixed, { version: VERSION }), /mixes token types/);
  const unknown = irFor(chip);
  unknown.combinations[0].bindings.find((candidate) => candidate.property === 'height').type = 'gradient';
  assert.throws(() => emitSwift(unknown, { version: VERSION }), /gradient/);
});

test('the emitter refuses an IR without a structure, and node kinds it cannot draw yet', () => {
  const ir = irFor(tag);
  const { structure: _structure, ...withoutStructure } = ir;
  assert.throws(() => emitSwift(withoutStructure, { version: VERSION }), /structure/);
  const divider = structuredClone(tag);
  divider.structure.root.children = [{ part: 'rule', kind: 'divider' }];
  assert.throws(() => emitted(divider), /divider/);
});

test('the version is required', () => {
  assert.throws(() => emitSwift(irFor(tag), {}), /version/);
});

const HUES = {
  default: 'Gray', accent: 'Accent', destructive: 'Danger', success: 'Success', warning: 'Warning', info: 'Info', outline: 'Gray',
  red: 'Red', orange: 'Orange', yellow: 'Yellow', green: 'Green', teal: 'Teal', blue: 'Blue', purple: 'Purple', pink: 'Pink',
};

test('badge: 15 variants by 2 sizes resolve to 30 combinations, each with its own fill, text and dot color', () => {
  const ir = irFor(badge);
  assert.equal(ir.combinations.length, 30);
  const { content } = emitted(badge);
  const blocks = propertyBlocks(content, 'swift');
  const sizes = ['sm', 'md'];
  for (const variant of Object.keys(HUES)) {
    for (const size of sizes) {
      const selection = { variant, size };
      assert.equal(evaluate(blocks.get('dot.background-color'), selection, 'default'), `t.color${HUES[variant]}`, `${variant} dot`);
      assert.equal(evaluate(blocks.get('root.height'), selection, 'default'), size === 'sm' ? 't.sizeInlineSm' : 't.sizeInlineMd', `${variant} ${size} height`);
      assert.equal(evaluate(blocks.get('root.padding-inline'), selection, 'default'), size === 'sm' ? 't.spacingXs' : 't.spacingSm', `${variant} ${size} padding`);
    }
    const fill = evaluate(blocks.get('root.background-color'), { variant, size: 'md' }, 'default');
    if (variant === 'outline') assert.equal(fill, 'nil');
    else assert.match(fill, /^t\.color(Background\w+|AccentMuted)$/, variant);
    const border = evaluate(blocks.get('root.border-color'), { variant, size: 'md' }, 'default');
    assert.equal(border, variant === 'outline' ? 't.colorBorder' : 'nil', `${variant} border`);
  }
});

test('badge: the dot is drawn only when dot is set, as a circle sized by an expression over tokens', () => {
  const { content } = emitted(badge);
  assert.match(content, /dot: Bool = false/);
  assert.match(content, /if dot \{\n\s+Circle\(\)\n\s+\.fill\(dotBackgroundColor \?\? \.clear\)/);
  const blocks = propertyBlocks(content, 'swift');
  assert.equal(evaluate(blocks.get('dot.width'), { variant: 'default', size: 'md' }, 'default'), 't.spacing2xs * 3');
  assert.equal(evaluate(blocks.get('dot.height'), { variant: 'default', size: 'md' }, 'default'), 't.spacing2xs * 3');
  assert.ok(!/\bdot\b.*\?\?\s*true/.test(content));
});

test('badge: the enum keeps the default variant as an escaped case, the icon is optional and the label is required', () => {
  const { content } = emitted(badge);
  assert.match(content, /case `default`\n/);
  assert.match(content, /variant: WerewolfBadgeVariant = \.default/);
  assert.match(content, /icon: AnyView\? = nil/);
  assert.match(content, /@ViewBuilder label: \(\) -> LabelContent/);
  assert.doesNotMatch(content, /@ViewBuilder icon/);
  assert.match(content, /if let icon \{/);
  assert.ok(content.indexOf('case outline') < content.indexOf('case destructive'), 'cases follow the order of the spec values');
});

test('badge: a static label has a border of the control border width, transparent unless outline', () => {
  const { content } = emitted(badge);
  assert.match(content, /\.overlay\(rootShape\.strokeBorder\(rootBorderColor \?\? \.clear, lineWidth: rootBorderWidth \?\? 0\)\)/);
  const blocks = propertyBlocks(content, 'swift');
  assert.equal(evaluate(blocks.get('root.border-width'), { variant: 'outline', size: 'sm' }, 'default'), 't.borderWidth');
});

const BUTTON_VARIANTS = ['solid', 'secondary', 'soft', 'ghost', 'link', 'destructive', 'destructive-soft'];
const BUTTON_SIZES = ['sm', 'md', 'lg', 'xl'];

test('button: 7 variants by 4 sizes by 5 states resolve, glossy is left out and reported as deferred', () => {
  const ir = irFor(button);
  assert.equal(ir.combinations.length, BUTTON_VARIANTS.length * BUTTON_SIZES.length * 5);
  assert.deepEqual(ir.deferred.variant, ['glossy', 'destructive-glossy']);
  assert.deepEqual(ir.deferred.props, ['asChild', 'type']);
  const { content } = emitted(button);
  assert.doesNotMatch(content, /glossy|Glossy/);
  for (const variant of BUTTON_VARIANTS) {
    const name = variant.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    assert.ok(content.includes(`case ${name}\n`), `variant ${variant}`);
  }
  for (const size of BUTTON_SIZES) assert.ok(content.includes(`case ${size}\n`), `size ${size}`);
  assert.doesNotMatch(content, /asChild|WerewolfButtonType/);
});

test('button: each variant and size gets its own fill, label color, overlay, height and padding', () => {
  const blocks = propertyBlocks(emitted(button).content, 'swift');
  const pairs = { solid: ['Accent', 'TextOnAccent', 'OverlayHoverOnAccent', 'OverlayPressedOnAccent'], destructive: ['Danger', 'TextOnDanger', 'OverlayHoverOnDanger', 'OverlayPressedOnDanger'] };
  for (const [variant, [fill, text, hover, pressed]] of Object.entries(pairs)) {
    const selection = { variant, size: 'md', iconOnly: 'false' };
    assert.equal(evaluate(blocks.get('root.background-color'), selection, 'default'), `t.color${fill}`);
    assert.equal(evaluate(blocks.get('root.color'), selection, 'default'), `t.color${text}`);
    assert.equal(evaluate(blocks.get('root.overlay'), selection, 'hover'), `t.color${hover}`);
    assert.equal(evaluate(blocks.get('root.overlay'), selection, 'pressed'), `t.color${pressed}`);
  }
  assert.equal(evaluate(blocks.get('root.overlay'), { variant: 'secondary', size: 'md' }, 'hover'), 't.colorOverlayHover');
  assert.equal(evaluate(blocks.get('root.overlay'), { variant: 'soft', size: 'md' }, 'pressed'), 't.colorOverlayPressed');
  assert.equal(evaluate(blocks.get('root.color'), { variant: 'ghost', size: 'md' }, 'hover'), 't.colorTextPrimary');
  assert.equal(evaluate(blocks.get('root.color'), { variant: 'ghost', size: 'md' }, 'disabled'), 't.colorTextDisabled');
  const heights = { sm: 't.sizeElementSm', md: 't.sizeElementMd', lg: 't.sizeElementLg', xl: 't.sizeElementXl' };
  for (const [size, token] of Object.entries(heights)) assert.equal(evaluate(blocks.get('root.height'), { variant: 'solid', size }, 'default'), token);
  assert.equal(evaluate(blocks.get('root.font-size'), { variant: 'solid', size: 'xl' }, 'default'), 't.fontSizeMd');
  assert.equal(evaluate(blocks.get('icon.width'), { variant: 'solid', size: 'xl' }, 'default'), 't.sizeIconLg');
  assert.equal(evaluate(blocks.get('icon.width'), { variant: 'solid', size: 'sm' }, 'default'), 't.sizeIconMd');
  assert.equal(evaluate(blocks.get('root.box-shadow'), { variant: 'solid', size: 'md' }, 'default'), 't.shadowLow');
});

test('button: an icon-only button needs an accessibility label in its initializer, a regular one has no such parameter', () => {
  const { content } = emitted(button);
  const inits = content.split('\n    public init(').slice(1).map((chunk) => chunk.slice(0, chunk.indexOf(') {')));
  assert.equal(inits.length, 2);
  const iconOnly = inits.find((chunk) => chunk.includes('iconOnly: Bool'));
  const regular = inits.find((chunk) => !chunk.includes('iconOnly: Bool'));
  assert.match(iconOnly, /iconOnly: Bool,\n\s+accessibilityLabel: String,/);
  assert.doesNotMatch(regular, /accessibilityLabel|iconOnly/);
  assert.match(content, /\.applying\(accessibilityLabel\.isEmpty \? nil : accessibilityLabel\) \{ \$0\.accessibilityLabel\(\$1\) \}/);
  assert.match(content, /\.applying\(iconOnly \? nil : rootPaddingInline\)/);
  assert.match(content, /\.applying\(iconOnly \? rootHeight : nil\) \{ \$0\.frame\(width: \$1\) \}/);
});

test('button: full width stretches the root', () => {
  assert.match(emitted(button).content, /\.frame\(maxWidth: fullWidth \? \.infinity : nil\)/);
});

test('button: loading keeps the element and focus, drops the action, swaps the icon for the spinner and reads as busy', () => {
  const { content } = emitted(button);
  assert.match(content, /Button\(action: loading \? \{\} : action\)/);
  assert.match(content, /\.accessibilityValue\(loading \? "Busy" : ""\)/);
  assert.match(content, /if loading \{\n\s+WerewolfSpinnerArc\(size: iconWidth \?\? 0\)/);
  assert.match(content, /if let leadingIcon, !loading \{/);
  assert.match(content, /if let trailingIcon \{/);
  assert.match(content, /if !\(iconOnly && loading\) \{/);
  assert.doesNotMatch(content, /\.disabled\(loading\)/);
});

test('button: loadingText cross-fades with the label over the root transition', () => {
  const { content } = emitted(button);
  assert.match(content, /\.opacity\(loading && !loadingText\.isEmpty \? 0 : 1\)/);
  assert.match(content, /Text\(loadingText\)/);
  assert.match(content, /\.opacity\(loading \? 1 : 0\)/);
  assert.match(content, /\.accessibilityHidden\(loading && !loadingText\.isEmpty\)/);
  assert.match(content, /\.animation\(rootTransitionTimingFunction\.flatMap \{ easing in rootTransitionDuration\.flatMap \{ motion\.animation\(easing, duration: \$0\) \} \}, value: loading\)/);
});

const swiftc = spawnSync('xcrun', ['--find', 'swiftc'], { encoding: 'utf8' });
const sdk = spawnSync('xcrun', ['--sdk', 'iphonesimulator', '--show-sdk-path'], { encoding: 'utf8' });
const canTypecheck = process.platform === 'darwin' && swiftc.status === 0 && sdk.status === 0;

test('swiftc type-checks the generated fixtures with the runtime and the token files for iOS 16', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-swift-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const repo = new URL('../../../', import.meta.url);
  const alias = JSON.parse(readFileSync(new URL('tokens/alias.json', repo), 'utf8'));
  const chart = JSON.parse(readFileSync(new URL('tokens/chart-palette.json', repo), 'utf8')).order;
  const files = await renderTokens({ seed: readSeed(new URL('tokens/seed.json', repo)), alias, chart, platforms: ['ios'] });
  const sources = [];
  for (const file of files.filter((f) => f.path.startsWith('ios/'))) {
    const target = path.join(dir, path.basename(file.path));
    await fs.writeFile(target, file.content);
    sources.push(target);
  }
  const runtime = new URL('../src/native/runtime/ios/', import.meta.url);
  for (const name of await fs.readdir(runtime)) {
    const target = path.join(dir, name);
    await fs.copyFile(new URL(name, runtime), target);
    sources.push(target);
  }
  for (const [, spec] of FIXTURES) {
    const { path: file, content } = emitted(spec);
    const target = path.join(dir, file);
    await fs.writeFile(target, content);
    sources.push(target);
  }
  const result = spawnSync('xcrun', ['swiftc', '-typecheck', '-sdk', sdk.stdout.trim(), '-target', 'arm64-apple-ios16.0-simulator', ...sources], { encoding: 'utf8' });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

const BUTTON_USAGE = `import SwiftUI

struct ButtonUsage: View {
    @State private var saving = false

    var body: some View {
        VStack {
            WerewolfButton(action: {}) { Text("Save") }
            WerewolfButton(leadingIcon: AnyView(Image(systemName: "plus")), variant: .secondary, action: {}) { Text("Add") }
            WerewolfButton(loading: saving, loadingText: "Saving", action: {}) { Text("Save") }
            WerewolfButton(iconOnly: true, accessibilityLabel: "Add item", action: {}) { Image(systemName: "plus") }
            WerewolfButton(fullWidth: true, size: .xl, variant: .destructiveSoft, action: {}) { Text("Delete") }
        }
    }
}
`;

const buttonDirectory = (t, usage) => componentDirectory(t, button, usage);

async function componentDirectory(t, spec, usage) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-native-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const repo = new URL('../../../', import.meta.url);
  const alias = JSON.parse(readFileSync(new URL('tokens/alias.json', repo), 'utf8'));
  const chart = JSON.parse(readFileSync(new URL('tokens/chart-palette.json', repo), 'utf8')).order;
  const files = await renderTokens({ seed: readSeed(new URL('tokens/seed.json', repo)), alias, chart, platforms: ['ios'] });
  const sources = [];
  for (const file of files.filter((f) => f.path.startsWith('ios/'))) {
    const target = path.join(dir, path.basename(file.path));
    await fs.writeFile(target, file.content);
    sources.push(target);
  }
  const runtime = new URL('../src/native/runtime/ios/', import.meta.url);
  for (const name of await fs.readdir(runtime)) {
    const target = path.join(dir, name);
    await fs.copyFile(new URL(name, runtime), target);
    sources.push(target);
  }
  const generated = emitted(spec);
  await fs.writeFile(path.join(dir, generated.path), generated.content);
  sources.push(path.join(dir, generated.path));
  await fs.writeFile(path.join(dir, 'Usage.swift'), usage);
  sources.push(path.join(dir, 'Usage.swift'));
  return sources;
}

const typecheck = (sources) => spawnSync('xcrun', ['swiftc', '-typecheck', '-sdk', sdk.stdout.trim(), '-target', 'arm64-apple-ios16.0-simulator', ...sources], { encoding: 'utf8' });

test('button: the spec examples compile against the generated Button', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await buttonDirectory(t, BUTTON_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

const SWITCH_USAGE = `import SwiftUI

struct SwitchUsage: View {
    @State private var enabled = false

    var body: some View {
        VStack {
            WerewolfSwitch(checked: enabled, onCheckedChange: { enabled = $0 }, label: Text("Email notifications"))
            WerewolfSwitch(checked: enabled, onCheckedChange: { enabled = $0 }, label: Text("Weekly digest"), description: Text("A summary every Monday."))
            WerewolfSwitch(isOn: $enabled, label: Text("Dark mode"))
            WerewolfSwitch(defaultChecked: true, label: Text("Public workspace"))
            WerewolfSwitch(size: .md)
        }
    }
}
`;

const INPUT_USAGE = `import SwiftUI

struct InputUsage: View {
    @State private var name = ""
    @State private var query = "werewolf"
    @State private var password = ""
    @State private var email = ""

    var body: some View {
        VStack {
            WerewolfInput(value: name, onValueChange: { name = $0 }, placeholder: "Name")
            WerewolfInput(value: query, onValueChange: { query = $0 }, placeholder: "Search", leadingIcon: Image(systemName: "magnifyingglass"), clearable: true)
            WerewolfInput(value: password, onValueChange: { password = $0 }, placeholder: "Password", secure: true, showPasswordToggle: true)
            WerewolfInput(value: email, onValueChange: { email = $0 }, placeholder: "you@example.com", keyboard: .email)
            WerewolfInput(value: "wolf_sk_4f9a", readOnly: true, trailingIcon: Image(systemName: "lock"))
            WerewolfInput(value: "Personal").disabled(true)
        }
    }
}
`;

test('input: the spec examples compile against the generated Input', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await componentDirectory(t, input, INPUT_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

const LABEL_USAGE = `import SwiftUI

struct LabelUsage: View {
    var body: some View {
        VStack {
            WerewolfLabel { Text("Project name") }
            WerewolfLabel(required: true) { Text("Workspace name") }
        }
    }
}
`;

test('label: the spec examples compile against the generated Label', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await componentDirectory(t, label, LABEL_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

const SEPARATOR_USAGE = `import SwiftUI

struct SeparatorUsage: View {
    var body: some View {
        VStack {
            WerewolfSeparator()
            HStack {
                Text("Docs")
                WerewolfSeparator(orientation: .vertical)
                Text("Changelog")
            }
            .fixedSize(horizontal: false, vertical: true)
            WerewolfSeparator(label: AnyView(Text("or")))
        }
    }
}
`;

test('separator: the spec examples compile against the generated Separator', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await componentDirectory(t, separator, SEPARATOR_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

const CARD_USAGE = `import SwiftUI

struct CardUsage: View {
    var body: some View {
        VStack {
            WerewolfCard(description: AnyView(Text("Your plan and invoices.")), title: AnyView(Text("Billing"))) { Text("Pro plan") }
            WerewolfCard(variant: .sunken) { Text("Draft") }
            WerewolfCard(footer: AnyView(Text("3 seats")), title: AnyView(Text("Team"))) { Text("Members") }
        }
    }
}
`;

test('card: the spec examples compile against the generated Card', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await componentDirectory(t, cardSpec, CARD_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

const SPINNER_USAGE = `import SwiftUI

struct SpinnerUsage: View {
    var body: some View {
        HStack {
            WerewolfSpinner()
            WerewolfSpinner(label: "Loading comments", tone: .accent)
            WerewolfSpinner(size: .lg, tone: .current)
        }
    }
}
`;

test('spinner: the spec examples compile against the generated Spinner', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await componentDirectory(t, spinnerSpec, SPINNER_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

const EMPTY_STATE_USAGE = `import SwiftUI

struct EmptyStateUsage: View {
    var body: some View {
        VStack {
            WerewolfEmptyState(title: AnyView(Text("No projects yet")))
            WerewolfEmptyState(action: AnyView(Button("New project") { }), description: AnyView(Text("Create one to get started.")), title: AnyView(Text("No projects yet")))
        }
    }
}
`;

test('empty-state: the spec examples compile against the generated Empty State', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await componentDirectory(t, emptyStateSpec, EMPTY_STATE_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

const ALERT_USAGE = `import SwiftUI

struct AlertUsage: View {
    var body: some View {
        VStack {
            WerewolfAlert(title: AnyView(Text("Heads up")))
            WerewolfAlert(title: AnyView(Text("Storage almost full")), variant: .warning, children: AnyView(Text("Free up space soon.")))
        }
    }
}
`;

test('alert: the spec examples compile against the generated Alert', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await componentDirectory(t, alertSpec, ALERT_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

const TOKEN_USAGE = `import SwiftUI

struct TokenUsage: View {
    var body: some View {
        HStack {
            WerewolfToken { Text("spacing-md") }
            WerewolfToken(color: .blue) { Text("color-accent") }
        }
    }
}
`;

test('token: the spec examples compile against the generated Token', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await componentDirectory(t, tokenSpec, TOKEN_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

const KBD_USAGE = `import SwiftUI

struct KbdUsage: View {
    var body: some View {
        HStack {
            WerewolfKbd { Text("⌘") }
            WerewolfKbd { Text("K") }
            WerewolfKbd(size: .sm) { Text("Esc") }
        }
    }
}
`;

test('kbd: the spec examples compile against the generated Kbd', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await componentDirectory(t, kbdSpec, KBD_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

const SKELETON_USAGE = `import SwiftUI

struct SkeletonUsage: View {
    var body: some View {
        VStack {
            WerewolfSkeleton()
            WerewolfSkeleton(shape: .circular, size: .lg)
            WerewolfSkeleton(shape: .control, size: .lg)
        }
    }
}
`;

test('skeleton: the spec examples compile against the generated Skeleton', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await componentDirectory(t, skeletonSpec, SKELETON_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

const LINK_USAGE = `import SwiftUI

struct LinkUsage: View {
    var body: some View {
        VStack {
            WerewolfLink(action: { }) { Text("Read the docs") }
            WerewolfLink(variant: .subtle, action: { }) { Text("Terms") }
        }
    }
}
`;

test('link: the spec examples compile against the generated Link', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await componentDirectory(t, linkSpec, LINK_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

const TEXTAREA_USAGE = `import SwiftUI

struct TextareaUsage: View {
    @State private var note = ""

    var body: some View {
        VStack {
            WerewolfTextarea(value: note, onValueChange: { note = $0 }, placeholder: "Add a comment")
            WerewolfTextarea(value: note, onValueChange: { note = $0 }, rows: 6)
        }
    }
}
`;

test('textarea: the spec examples compile against the generated Textarea', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await componentDirectory(t, textareaSpec, TEXTAREA_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

const CHECKBOX_USAGE = `import SwiftUI

struct CheckboxUsage: View {
    @State private var subscribed = false
    @State private var allSelected = false

    var body: some View {
        VStack {
            WerewolfCheckbox(checked: subscribed, onCheckedChange: { subscribed = $0 }, label: Text("Email me product updates"))
            WerewolfCheckbox(checked: subscribed, onCheckedChange: { subscribed = $0 }, label: Text("Weekly digest"), description: Text("A summary every Monday."))
            WerewolfCheckbox(checked: allSelected, onCheckedChange: { allSelected = $0 }, label: Text("Select all rows"), indeterminate: true)
            WerewolfCheckbox(isOn: $subscribed, label: Text("Accept"))
            WerewolfCheckbox(defaultChecked: true, label: Text("Remember me"))
        }
    }
}
`;

test('checkbox: the spec examples compile against the generated Checkbox', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await componentDirectory(t, checkboxSpec, CHECKBOX_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

const RADIO_GROUP_USAGE = `import SwiftUI

struct RadioGroupUsage: View {
    @State private var plan: String? = "pro"

    var body: some View {
        VStack {
            WerewolfRadioGroup(value: plan, onValueChange: { plan = $0 }) {
                WerewolfRadioGroupItem(value: "free", label: Text("Free"))
                WerewolfRadioGroupItem(value: "pro", label: Text("Pro"), description: Text("Unlimited projects."))
            }
            WerewolfRadioGroup(defaultValue: "day", orientation: .horizontal) {
                WerewolfRadioGroupItem(value: "day", label: Text("Day"))
                WerewolfRadioGroupItem(value: "week", label: Text("Week"))
                    .disabled(true)
            }
        }
    }
}
`;

test('radio group: the spec examples compile against the generated RadioGroup', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await componentDirectory(t, radioGroupSpec, RADIO_GROUP_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

const PROGRESS_USAGE = `import SwiftUI

struct ProgressUsage: View {
    var body: some View {
        VStack {
            WerewolfProgress(value: 40, label: AnyView(Text("Uploading report.pdf")), showValue: true)
            WerewolfProgress(value: 3, label: AnyView(Text("Importing files")), max: 12, showValue: true)
            WerewolfProgress(label: AnyView(Text("Preparing your export")))
            WerewolfProgress(value: 72, showValue: true, size: .sm, variant: .circle)
            WerewolfProgress(value: 72, showValue: true, variant: .semicircle)
        }
    }
}
`;

test('progress: the spec examples compile against the generated Progress', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await componentDirectory(t, progressSpec, PROGRESS_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

const AVATAR_USAGE = `import SwiftUI

struct AvatarUsage: View {
    var body: some View {
        HStack {
            WerewolfAvatar(alt: "Ada Lovelace", color: .blue) {
                Text("AL")
            }
            WerewolfAvatar(alt: "Ada Lovelace", image: AnyView(Image(systemName: "person").resizable().scaledToFill())) {
                Text("AL")
            }
            WerewolfAvatar(alt: "", color: .green) {
                Text("MK")
            }
            WerewolfAvatar(alt: "Acme", color: .purple, shape: .square, variant: .solid) {
                Text("AC")
            }
        }
    }
}
`;

test('avatar: the spec examples compile against the generated Avatar', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await componentDirectory(t, avatarSpec, AVATAR_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

const TOGGLE_USAGE = `import SwiftUI

struct ToggleUsage: View {
    @State private var bold = false

    var body: some View {
        VStack {
            WerewolfToggle(pressed: bold, onPressedChange: { bold = $0 }, label: Text("Bold"))
            WerewolfToggle(defaultPressed: true, label: Text("Italic"))
            WerewolfToggle(defaultPressed: false, label: Image(systemName: "bold"), accessibilityLabel: "Bold", iconOnly: true)
            WerewolfToggle(defaultPressed: false, label: Text("Bold"), icon: Image(systemName: "bold"))
            WerewolfToggle(isOn: $bold, label: Text("Underline"), variant: .outline)
        }
    }
}
`;

test('toggle: the spec examples compile against the generated Toggle', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await componentDirectory(t, toggleSpec, TOGGLE_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

const TABS_USAGE = `import SwiftUI

struct TabsUsage: View {
    @State private var tab: String? = "overview"

    var body: some View {
        VStack {
            WerewolfTabs(value: tab, onValueChange: { tab = $0 }) {
                WerewolfTabsTrigger(value: "overview", label: AnyView(Text("Overview")))
                WerewolfTabsTrigger(value: "activity", label: AnyView(Text("Activity")))
            } content: {
                Text(tab ?? "")
            }
            WerewolfTabs(defaultValue: "overview", size: .sm, variant: .segmented) {
                WerewolfTabsTrigger(value: "overview", icon: AnyView(Image(systemName: "house")), label: AnyView(Text("Overview")))
                WerewolfTabsTrigger(value: "billing", label: AnyView(Text("Billing")))
                    .disabled(true)
            } content: {
                Text("Panel")
            }
        }
    }
}
`;

test('tabs: the spec examples compile against the generated Tabs', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await componentDirectory(t, tabsSpec, TABS_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

const TOGGLE_GROUP_USAGE = `import SwiftUI

struct ToggleGroupUsage: View {
    @State private var align: String? = "left"

    var body: some View {
        VStack {
            WerewolfToggleGroup(value: align, onValueChange: { align = $0.isEmpty ? nil : $0 }) {
                WerewolfToggleGroupItem(value: "left", label: Text("Left"))
                WerewolfToggleGroupItem(value: "center", label: Text("Center"))
                WerewolfToggleGroupItem(value: "right", label: Text("Right"))
                    .disabled(true)
            }
            WerewolfToggleGroup(defaultValue: "list", orientation: .vertical, variant: .outline) {
                WerewolfToggleGroupItem(value: "list", label: Text("List"))
                WerewolfToggleGroupItem(value: "grid", label: Text("Grid"))
            }
            WerewolfToggleGroup(defaultValue: "left") {
                WerewolfToggleGroupItem(value: "left", label: AnyView(Image(systemName: "text.alignleft")), accessibilityLabel: "Left", iconOnly: true)
            }
        }
    }
}
`;

test('toggle group: the spec examples compile against the generated ToggleGroup', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await componentDirectory(t, toggleGroupSpec, TOGGLE_GROUP_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

const FIELD_USAGE = `import SwiftUI

struct FieldUsage: View {
    @State private var email = ""

    var body: some View {
        VStack {
            WerewolfField(description: AnyView(Text("We only use it for receipts."))) {
                Text("Email")
            } control: {
                TextField("you@example.com", text: $email)
            }
            WerewolfField(error: AnyView(Text("Enter a valid email."))) {
                Text("Email")
            } control: {
                TextField("you@example.com", text: $email)
            }
        }
    }
}
`;

test('field: the spec examples compile against the generated Field', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await componentDirectory(t, fieldSpec, FIELD_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

test('switch: the spec examples compile against the generated Switch', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const result = typecheck(await componentDirectory(t, switchSpec, SWITCH_USAGE));
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(result.stderr.trim(), '', result.stderr);
});

test('button: an icon-only button without an accessibility label does not compile', { skip: !canTypecheck && 'no Swift toolchain with the iOS simulator SDK' }, async (t) => {
  const usage = `import SwiftUI

struct Broken: View {
    var body: some View {
        WerewolfButton(iconOnly: true, action: {}) { Image(systemName: "plus") }
    }
}
`;
  const result = typecheck(await buttonDirectory(t, usage));
  assert.notEqual(result.status, 0, 'expected a compile error');
  assert.match(result.stderr, /accessibilityLabel|missing argument/);
});
