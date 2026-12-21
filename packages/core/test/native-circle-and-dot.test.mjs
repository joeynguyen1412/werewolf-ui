import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const read = (relative) => readFileSync(new URL(relative, import.meta.url), 'utf8');
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const VERSION = '0.0.0-test';

function emitted(name) {
  const spec = JSON.parse(read(`../../../components/${name}.spec.json`));
  checkNativeSpec(spec, options);
  const ir = resolveSpec(spec, options);
  return { swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }).content };
}

function initBlocks(swift) {
  return [...swift.matchAll(/public init\(([\s\S]*?)\) \{/g)].map((match) => match[1]);
}

test('swift: only the icon-only init takes a shape, so a labelled circle does not type-check', () => {
  const { swift } = emitted('button');
  const inits = initBlocks(swift);
  const iconOnly = inits.find((params) => /iconOnly: Bool/.test(params));
  const labelled = inits.find((params) => !/iconOnly: Bool/.test(params));
  assert.match(iconOnly, /shape: WerewolfButtonShape = \.default/);
  assert.doesNotMatch(labelled, /shape:/);
  assert.match(swift, /self\.shape = \.default/);
});

test('swift: a circle is a true circle with no corner smoothing, used by fill, border, overlay and focus ring', () => {
  const { swift } = emitted('button');
  assert.match(swift, /isCircle \? WerewolfRoundedRectangle\(cornerRadius: \(rootHeight \?\? 0\) \/ 2, style: \.circular\) : WerewolfRoundedRectangle\(cornerRadius: rootBorderRadius \?\? 0, theme: t\)/);
  assert.match(swift, /iconOnly && shape == \.circle/);
  for (const use of ['werewolfSeatBackground(rootShape,', 'rootShape.strokeBorder(', 'in: rootShape, active:', 'werewolfFocusRing(rootOutlineColor != nil && buttonGroup?.attached != true, in: rootShape)']) {
    assert.ok(swift.includes(use), use);
  }
});

test('compose: only the icon-only overload takes a shape, and a circle drops the smoothed corner', () => {
  const { kotlin } = emitted('button');
  const overloads = kotlin.split('@Composable\nfun WerewolfButton(').slice(1).map((body) => body.slice(0, body.indexOf(') {')));
  const labelled = overloads.find((params) => !/iconOnly: Boolean/.test(params));
  const iconOnly = overloads.find((params) => /iconOnly: Boolean/.test(params));
  assert.doesNotMatch(labelled, /shape:/);
  assert.match(iconOnly, /shape: WerewolfButtonShape = WerewolfButtonShape\.Default/);
  assert.match(kotlin, /iconOnly = false,[\s\S]*?shape = WerewolfButtonShape\.Default,/);
  assert.match(kotlin, /val rootShape = if \(iconOnly && shape == WerewolfButtonShape\.Circle\) CircleShape else rootCornerShape/);
});

test('swift: a dot-only badge has its own init that requires an accessibility label', () => {
  const { swift } = emitted('badge');
  assert.match(swift, /extension WerewolfBadge where LabelContent == EmptyView \{\n\s+public init\(\n\s+accessibilityLabel: String,\n\s+ring: Bool = false,\n\s+variant: WerewolfBadgeVariant = \.default\n\s+\)/);
  assert.match(swift, /if LabelContent\.self == EmptyView\.self \{/);
  assert.match(swift, /\.accessibilityLabel\(accessibilityLabel\)/);
  assert.match(swift, /\.background\(ringShape\.fill\(\(ring \? ringBackgroundColor : nil\) \?\? \.clear\)\)/);
});

test('compose: a dot-only badge is an overload that requires an accessibility label and draws only the dot', () => {
  const { kotlin } = emitted('badge');
  assert.match(kotlin, /fun WerewolfBadge\(\n\s+accessibilityLabel: String,\n\s+modifier: Modifier = Modifier,\n\s+ring: Boolean = false,\n\s+variant: WerewolfBadgeVariant = WerewolfBadgeVariant\.Default,\n\)/);
  assert.match(kotlin, /\.clearAndSetSemantics \{\n\s+if \(accessibilityLabel\.isEmpty\(\)\) hideFromAccessibility\(\) else \{\n\s+role = Role\.Image\n\s+contentDescription = accessibilityLabel\n\s+\}\n\s+\}/);
  assert.match(kotlin, /val ringBackgroundColor = t\.colorBackgroundPage/);
  const labelled = kotlin.slice(kotlin.indexOf('fun WerewolfBadge('), kotlin.lastIndexOf('fun WerewolfBadge('));
  assert.doesNotMatch(labelled, /accessibilityLabel|ring/);
});

test('the mark behavior is checked: its part, its label and its ring must exist', () => {
  const base = JSON.parse(read('../../../components/badge.spec.json'));
  const broken = (mark) => ({ ...structuredClone(base), behavior: { ...base.behavior, mark: { ...base.behavior.mark, ...mark } } });
  assert.throws(() => checkNativeSpec(broken({ part: 'nope' }), options), /behavior\.mark\.part names nope/);
  assert.throws(() => checkNativeSpec(broken({ label: 'dot' }), options), /behavior\.mark\.label names dot, which is not a string prop/);
  assert.throws(() => checkNativeSpec(broken({ ring: 'size' }), options), /behavior\.mark\.ring names size, which is not a boolean prop/);
  assert.throws(() => checkNativeSpec(broken({ ringPart: undefined }), options), /go together/);
});
