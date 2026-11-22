import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { behaviorKeys, behaviorWarnings } from '../src/native/mapping/behaviors.mjs';
import { roles } from '../src/native/mapping/roles.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const schema = JSON.parse(readFileSync(new URL('../../../components/spec.schema.json', import.meta.url), 'utf8'));
const fixture = JSON.parse(readFileSync(new URL('./fixtures/native/present-sheet.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const VERSION = '0.0.0-test';

const probe = (change = (spec) => spec) => change(structuredClone(fixture));

const rule = (spec) => {
  try {
    checkNativeSpec(spec, options);
  } catch (error) {
    assert.equal(error.code, 'WW_NATIVE_SPEC');
    return error.details?.rule;
  }
  return null;
};

test('the spec schema has a present behavior with a closed layer set', () => {
  const present = schema.properties.behavior.properties.present;
  assert.deepEqual(present.required, ['layer']);
  assert.deepEqual(Object.keys(present.properties).sort(), ['default', 'dismissOnScrim', 'event', 'layer', 'prop', 'swipe']);
  assert.deepEqual(present.properties.layer, { enum: ['sheet', 'dialog', 'popover', 'menu'] });
  assert.deepEqual(present.if, { properties: { layer: { enum: ['sheet', 'dialog', 'popover'] } }, required: ['layer'] });
  assert.deepEqual(present.then, { properties: { prop: true, event: true }, required: ['prop', 'event'] });
  assert.equal(present.properties.dismissOnScrim.type, 'boolean');
  assert.equal(present.additionalProperties, false);
});

test('behavior keys stay the closed vocabulary in the spec schema, and present is emitted', () => {
  assert.deepEqual(behaviorKeys, Object.keys(schema.properties.behavior.properties).sort());
  assert.ok(behaviorKeys.includes('present'));
  assert.deepEqual(behaviorWarnings({ present: {} }), []);
});

test('a sheet, dialog, popover, and menu layer pass the completeness checks', () => {
  assert.equal(rule(probe()), null);
  assert.equal(rule(probe((spec) => { spec.behavior.present.layer = 'dialog'; return spec; })), null);
  assert.equal(rule(probe((spec) => { spec.behavior.present.layer = 'popover'; return spec; })), null);
  assert.equal(rule(probe((spec) => { spec.behavior.present.layer = 'menu'; return spec; })), null);
  assert.equal(rule(probe((spec) => {
    spec.behavior.present.layer = 'menu';
    delete spec.behavior.present.prop;
    delete spec.behavior.present.event;
    return spec;
  })), null);
  assert.equal(rule(probe((spec) => {
    delete spec.behavior.present.default;
    delete spec.behavior.present.swipe;
    delete spec.behavior.present.dismissOnScrim;
    return spec;
  })), null);
});

test('present rejects an unknown layer, toast included, and requires prop/event outside menu', () => {
  assert.equal(rule(probe((spec) => { spec.behavior.present.layer = 'toast'; return spec; })), 'present');
  assert.equal(rule(probe((spec) => { spec.behavior.present.layer = 'tooltip'; return spec; })), 'present');
  assert.equal(rule(probe((spec) => {
    spec.behavior.present.layer = 'popover';
    delete spec.behavior.present.prop;
    return spec;
  })), 'present');
  assert.equal(rule(probe((spec) => {
    spec.behavior.present.layer = 'popover';
    delete spec.behavior.present.event;
    return spec;
  })), 'present');
});

test('present names a boolean prop, an event prop and boolean option props that exist', () => {
  assert.equal(rule(probe((spec) => { spec.behavior.present.prop = 'visible'; return spec; })), 'present');
  assert.equal(rule(probe((spec) => { spec.props.open.type = 'string'; return spec; })), 'present');
  assert.equal(rule(probe((spec) => { spec.behavior.present.default = 'initial'; return spec; })), 'present');
  assert.equal(rule(probe((spec) => { spec.props.defaultOpen.type = 'string'; return spec; })), 'present');
  assert.equal(rule(probe((spec) => { spec.behavior.present.event = 'onClose'; return spec; })), 'present');
  assert.equal(rule(probe((spec) => { spec.props.onOpenChange.type = 'boolean'; return spec; })), 'present');
  assert.equal(rule(probe((spec) => { spec.behavior.present.swipe = 'drag'; return spec; })), 'present');
  assert.equal(rule(probe((spec) => { spec.props.swipeToDismiss.type = 'string'; return spec; })), 'present');
  assert.equal(rule(probe((spec) => { spec.behavior.present.dismissOnScrim = 'yes'; return spec; })), 'present');
});

test('present needs a title that is a string prop when the spec has one', () => {
  assert.equal(rule(probe((spec) => { spec.props.title = { type: 'string' }; return spec; })), null);
  assert.equal(rule(probe((spec) => { spec.props.title = { type: 'node' }; return spec; })), 'present');
});

test('margin-bottom is the margin role and no longer skipped, and only BottomNav binds it', () => {
  assert.deepEqual(manifest.bindingProperties['margin-bottom'], { role: 'margin' });
  assert.equal(roles.margin.native, undefined);
  assert.equal(roles.margin.swift.modifier, 'padding');
  assert.equal(roles.margin.kotlin.modifier, 'padding');
  const users = [];
  for (const name of readdirDir('../../../components')) {
    if (!name.endsWith('.spec.json')) continue;
    const text = readFileSync(new URL(`../../../components/${name}`, import.meta.url), 'utf8');
    if (text.includes('"margin-bottom"')) users.push(name);
  }
  assert.deepEqual(users, ['bottom-nav.spec.json']);
});

import { readdirSync } from 'node:fs';
function readdirDir(relative) {
  return readdirSync(new URL(relative, import.meta.url));
}

function emitted(change) {
  const spec = probe(change);
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('swift: a binding, a required title and the content closure go to werewolfPresent', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfPresentSheet<ContentContent: View>: View \{/);
  assert.match(swift, /isPresented: Binding<Bool>,\n\s+title: String,/);
  assert.doesNotMatch(swift, /defaultOpen|onOpenChange/);
  assert.match(swift, /\.werewolfPresent\(isPresented, layer: \.sheet, title: title, detent: detent, dismissOnScrim: true, swipeToDismiss: swipeToDismiss\) \{/);
  assert.match(swift, /WerewolfPresentSheetRendering\(/);
  assert.doesNotMatch(swift, /\.sheet\(|DragGesture|colorOverlayScrim/);
});

test('swift: a dialog layer, and no swipe or scrim keys, change only the call', () => {
  const { swift } = emitted((spec) => {
    spec.behavior.present.layer = 'dialog';
    delete spec.behavior.present.swipe;
    spec.behavior.present.dismissOnScrim = false;
    return spec;
  });
  assert.match(swift, /\.werewolfPresent\(isPresented, layer: \.dialog, title: title, dismissOnScrim: false\) \{/);
});

test('compose: open and onOpenChange are real parameters and WerewolfPresent wraps the surface', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /fun WerewolfPresentSheet\(\n\s+open: Boolean,\n\s+onOpenChange: \(Boolean\) -> Unit,\n\s+title: String,/);
  assert.doesNotMatch(code, /defaultOpen/);
  assert.match(code, /WerewolfPresent\(\n\s+open = open,\n\s+layer = WerewolfLayer\.Sheet,\n\s+title = title,\n\s+onDismissRequest = \{ onOpenChange\(false\) \},\n\s+detent = detent,\n\s+dismissOnScrim = true,\n\s+swipeToDismiss = swipeToDismiss,\n\s+\) \{/);
  assert.match(code, /import dev\.werewolfui\.runtime\.WerewolfLayer\n/);
  assert.match(code, /import dev\.werewolfui\.runtime\.WerewolfPresent\n/);
  assert.doesNotMatch(code, /androidx\.activity|BackHandler|androidx\.compose\.material/);
});

test('compose: a dialog layer, and no swipe or scrim keys, change only the call', () => {
  const { kotlin } = emitted((spec) => {
    spec.behavior.present.layer = 'dialog';
    delete spec.behavior.present.swipe;
    spec.behavior.present.dismissOnScrim = false;
    return spec;
  });
  assert.match(kotlin.content, /layer = WerewolfLayer\.Dialog,/);
  assert.match(kotlin.content, /dismissOnScrim = false,\n\s+\) \{/);
  assert.doesNotMatch(kotlin.content, /swipeToDismiss = /);
});

test('a title prop on the spec is the presenter title and is not added twice', () => {
  const { swift, kotlin } = emitted((spec) => { spec.props.title = { type: 'string' }; return spec; });
  assert.equal((swift.match(/title: String,/g) ?? []).length, 1);
  assert.equal((kotlin.content.match(/title: String,/g) ?? []).length, 1);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});

test('a margin-bottom binding is an outer bottom padding, outside the background', () => {
  const { swift, kotlin } = emitted((spec) => { spec.tokens.base.root['margin-bottom'] = 'spacing-sm'; return spec; });
  const background = swift.indexOf('.background(');
  const margin = swift.indexOf('.padding(.bottom,');
  assert.ok(background > 0 && margin > background, 'swift margin comes after the background');
  const code = kotlin.content;
  const kBackground = code.indexOf('.background(');
  const kMargin = code.indexOf('.padding(bottom = rootMarginBottom)');
  assert.ok(kMargin > 0 && kMargin < kBackground, 'compose margin comes before the background');
  assert.match(code, /import androidx\.compose\.foundation\.layout\.padding\n/);
});
