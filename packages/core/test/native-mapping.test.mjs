import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createCore } from '../src/index.mjs';
import { roles } from '../src/native/mapping/roles.mjs';
import { states } from '../src/native/mapping/states.mjs';
import { ariaRoles } from '../src/native/mapping/a11y.mjs';
import { kotlinEnumCase, kotlinProp, publicType, swiftEnumCase, swiftProp, tokenName, tokenReference } from '../src/native/mapping/naming.mjs';

const root = new URL('../../../', import.meta.url);
const readJson = (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));

const bindingProperties = readJson('components/binding-properties.json');
const schema = readJson('components/spec.schema.json');
const button = readJson('components/button.spec.json');
const alias = readJson('tokens/alias.json');

const swiftVariants = {
  solid: 'solid',
  secondary: 'secondary',
  soft: 'soft',
  ghost: 'ghost',
  link: 'link',
  destructive: 'destructive',
  'destructive-soft': 'destructiveSoft',
  glossy: 'glossy',
  'destructive-glossy': 'destructiveGlossy',
  glass: 'glass',
};

const kotlinVariants = {
  solid: 'Solid',
  secondary: 'Secondary',
  soft: 'Soft',
  ghost: 'Ghost',
  link: 'Link',
  destructive: 'Destructive',
  'destructive-soft': 'DestructiveSoft',
  glossy: 'Glossy',
  'destructive-glossy': 'DestructiveGlossy',
  glass: 'Glass',
};

test('every binding role has both platform emitters or an explicit skip or deferred', () => {
  const flags = new Map();
  for (const entry of Object.values(bindingProperties)) {
    const list = flags.get(entry.role) ?? [];
    list.push(entry.native ?? 'emit');
    flags.set(entry.role, list);
  }

  assert.deepEqual(Object.keys(roles).sort(), [...flags.keys()].sort());

  for (const [role, nativeFlags] of flags) {
    const row = roles[role];
    const unique = new Set(nativeFlags);
    if (unique.size === 1 && (unique.has('skip') || unique.has('deferred'))) {
      assert.equal(row.native, [...unique][0], role);
      assert.equal(row.swift, undefined, role);
      assert.equal(row.kotlin, undefined, role);
      continue;
    }
    assert.equal(row.native, undefined, role);
    assert.ok(platformApi(row.swift), role);
    assert.ok(platformApi(row.kotlin), role);
    assert.ok(Array.isArray(row.swift.arguments) && row.swift.arguments.length > 0, role);
    assert.ok(Array.isArray(row.kotlin.arguments) && row.kotlin.arguments.length > 0, role);
  }

  assert.equal(roles.fill.swift.modifier, 'background');
  assert.deepEqual(roles.fill.swift.arguments, ['shape.fill(color)']);
  assert.equal(roles.fill.kotlin.modifier, 'background');
  assert.deepEqual(roles.fill.kotlin.arguments, ['color', 'shape']);
  assert.equal(roles.foreground.swift.modifier, 'foregroundStyle');
  assert.equal(roles.foreground.kotlin.api, 'LocalWerewolfContentColor');
  assert.equal(roles.stroke.swift.modifier, 'overlay');
  assert.equal(roles.strokeWidth.kotlin.modifier, 'border');
  assert.equal(roles.corner.swift.api, 'RoundedRectangle');
  assert.equal(roles.corner.swift.full, 'Capsule');
  assert.equal(roles.corner.kotlin.api, 'werewolfCornerShape');
  assert.equal(roles.corner.kotlin.full, 'CircleShape');
  assert.equal(roles.size.swift.modifier, 'frame');
  assert.equal(roles.minSize.kotlin.modifier, 'heightIn');
  assert.equal(roles.inset.swift.modifier, 'padding');
  assert.equal(roles.gap.swift.api, 'HStack');
  assert.equal(roles.gap.kotlin.api, 'Arrangement.spacedBy');
  assert.equal(roles.type.kotlin.api, 'TextStyle');
  assert.equal(roles.type.kotlin.via, 'LocalWerewolfTextStyle');
  assert.equal(roles.elevation.swift.modifier, 'shadow');
  assert.equal(roles.elevation.kotlin.modifier, 'drawBehind');
  assert.equal(roles.overlay.kotlin.modifier, 'drawWithContent');
  assert.equal(roles.scale.swift.modifier, 'scaleEffect');
  assert.deepEqual(roles.scale.kotlin.arguments, ['scaleX', 'scaleY']);
  assert.equal(roles.focusRing.swift.modifier, 'werewolfFocusRing');
  assert.equal(roles.motion.swift.modifier, 'animation');
  assert.equal(roles.motion.kotlin.api, 'animateColorAsState');
  assert.equal(roles.offset.swift.modifier, 'offset');
  assert.deepEqual(roles.offset.swift.arguments, ['x']);
  assert.equal(roles.offset.kotlin.modifier, 'offset');
  assert.deepEqual(roles.offset.kotlin.arguments, ['x']);
  assert.equal(roles.offset.swift.mirrored, 'layoutDirection');
  assert.equal(roles.offset.kotlin.mirrored, 'layoutDirection');
  assert.deepEqual(bindingProperties['offset-inline-start'], { role: 'offset' });
  assert.equal(roles.gloss.native, 'deferred');
  assert.equal(roles.margin.native, undefined);
  assert.equal(roles.stacking.native, 'skip');
});

test('every schema state has an iOS source and an Android source', () => {
  const names = schema.properties.states.items.enum;
  assert.deepEqual(Object.keys(states).sort(), [...names].sort());
  for (const name of names) {
    assert.equal(typeof states[name].ios, 'string', name);
    assert.equal(typeof states[name].android, 'string', name);
    assert.notEqual(states[name].ios, '', name);
    assert.notEqual(states[name].android, '', name);
  }

  assert.deepEqual(states.default, { ios: 'none', android: 'none' });
  assert.equal(states.hover.ios, 'onHover');
  assert.equal(states.hover.android, 'hoverable');
  assert.equal(states.hover.touch, 'never');
  assert.equal(states.pressed.ios, 'ButtonStyle.Configuration.isPressed');
  assert.equal(states.pressed.android, 'collectIsPressedAsState');
  assert.equal(states['focus-visible'].ios, 'FocusState');
  assert.equal(states['focus-visible'].android, 'collectIsFocusedAsState');
  assert.equal(states['focus-visible'].touch, 'never');
  assert.equal(states.disabled.ios, 'Environment.isEnabled');
  assert.equal(states.disabled.android, 'enabled');
  for (const name of ['checked', 'selected', 'open', 'loading', 'invalid', 'read-only', 'placeholder']) {
    assert.equal(states[name].ios, 'prop', name);
    assert.equal(states[name].android, 'prop', name);
  }
  for (const name of ['highlighted', 'current', 'completed', 'dragging', 'unread']) {
    assert.equal(states[name].ios, 'prop or component state', name);
    assert.equal(states[name].android, 'prop or component state', name);
  }
  assert.equal(states['checked+hover'].touch, 'never');
  assert.equal(states['indeterminate+hover'].touch, 'never');
});

test('pilot aria roles map to native roles', () => {
  assert.deepEqual(ariaRoles.button, { ios: { trait: 'isButton' }, android: { role: 'Button' } });
  assert.deepEqual(ariaRoles.switch, {
    ios: { trait: 'isToggle', control: 'Toggle' },
    android: { role: 'Switch', modifier: 'toggleable' },
  });
  assert.deepEqual(ariaRoles.textbox, { ios: { semantics: 'textField' }, android: { semantics: 'textField' } });
  assert.deepEqual(ariaRoles.generic, { ios: { role: null }, android: { role: null } });
  assert.deepEqual(ariaRoles.img, { ios: { trait: 'isImage' }, android: { role: 'Image' } });

  for (const name of ['button', 'switch', 'input', 'badge']) {
    const spec = readJson(`components/${name}.spec.json`);
    assert.ok(ariaRoles[spec.a11y.role], `${name} ${spec.a11y.role}`);
  }
});

test('names follow the native casing rules and token references round-trip', () => {
  assert.deepEqual(button.props.variant.values, Object.keys(swiftVariants));
  for (const value of button.props.variant.values) {
    assert.equal(swiftEnumCase(value), swiftVariants[value], value);
    assert.equal(kotlinEnumCase(value), kotlinVariants[value], value);
  }

  assert.deepEqual(swiftProp('disabled'), { environment: 'disabled', inverted: false });
  assert.deepEqual(kotlinProp('disabled'), { parameter: 'enabled', inverted: true });
  assert.equal(swiftProp('onPress'), 'action');
  assert.equal(kotlinProp('onPress'), 'onClick');
  assert.equal(swiftProp('leadingIcon'), 'leadingIcon');
  assert.equal(kotlinProp('fullWidth'), 'fullWidth');
  assert.equal(publicType('button'), 'WerewolfButton');
  assert.equal(publicType('button-group'), 'WerewolfButtonGroup');

  assert.equal(tokenReference('color-accent'), 't.colorAccent');
  assert.equal(tokenReference('size-element-md'), 't.sizeElementMd');
  assert.equal(tokenReference('border-width'), 't.borderWidth');

  const names = publicTokenNames(alias);
  assert.ok(names.includes('color-accent'));
  assert.ok(names.includes('color-border'));
  assert.ok(names.includes('spacing-2xs'));
  assert.equal(names.some(name => name.includes('DEFAULT') || name.includes('$root')), false);
  for (const name of names) assert.equal(tokenName(tokenReference(name)), name, name);
});

test('native token references match the generated WerewolfTokens members', async () => {
  const catalog = tokenCatalog(alias);
  assert.equal(catalog.get('duration-fast').type, 'duration');
  assert.equal(tokenReference('duration-fast', { platform: 'swift', type: 'duration' }), 't.durationFast');
  assert.equal(tokenReference('duration-fast', { platform: 'kotlin', type: 'duration' }), 't.durationFastMs');
  assert.equal(tokenReference('duration-fast', { platform: 'kotlin', type: 'color' }), 't.durationFast');
  assert.equal(tokenName('t.durationFastMs', { platform: 'kotlin', type: 'duration' }), 'duration-fast');

  const core = await createCore({ dataUrl: new URL('../data/manifest.json', import.meta.url) });
  const files = await core.renderTokens({ seed: {}, platforms: ['ios', 'android'] });
  const swift = files.find(file => file.path === 'ios/WerewolfTokens.swift').content;
  const kotlin = files.find(file => file.path === 'android/WerewolfTokens.kt').content;
  const swiftMembers = declaredMembers(swift.slice(swift.indexOf('public struct WerewolfTokens')), /^    public var (\w+): /gm);
  const kotlinMembers = declaredMembers(kotlin.slice(kotlin.indexOf('class WerewolfTokens')), /^    val (\w+): /gm);

  const swiftExpected = new Set();
  const kotlinExpected = new Set();
  for (const [name, info] of catalog) {
    if (info.webOnly) continue;
    const swiftReference = tokenReference(name, { platform: 'swift', type: info.type });
    const kotlinReference = tokenReference(name, { platform: 'kotlin', type: info.type });
    assert.equal(tokenName(swiftReference, { platform: 'swift', type: info.type }), name, name);
    assert.equal(tokenName(kotlinReference, { platform: 'kotlin', type: info.type }), name, name);
    swiftExpected.add(memberName(swiftReference));
    kotlinExpected.add(memberName(kotlinReference));
  }
  assert.deepEqual([...swiftMembers].filter(name => name !== 'chartPalette').sort(), [...swiftExpected].sort());
  assert.deepEqual([...kotlinMembers].filter(name => name !== 'chartPalette').sort(), [...kotlinExpected].sort());

  const bound = boundTokenNames();
  const missing = [];
  for (const name of bound) {
    const info = catalog.get(name);
    assert.ok(info, name);
    if (info.webOnly) continue;
    const swiftMember = memberName(tokenReference(name, { platform: 'swift', type: info.type }));
    const kotlinMember = memberName(tokenReference(name, { platform: 'kotlin', type: info.type }));
    if (!swiftMembers.has(swiftMember) || !kotlinMembers.has(kotlinMember)) missing.push(name);
  }
  assert.deepEqual(missing, []);
  assert.ok(bound.has('duration-fast'));
});

function platformApi(descriptor) {
  return descriptor && (descriptor.modifier || descriptor.api);
}

function publicTokenNames(tree) {
  return [...tokenCatalog(tree).keys()];
}

function tokenCatalog(tree) {
  const tokens = new Map();
  const visit = (node, path) => {
    for (const [key, value] of Object.entries(node)) {
      if (key.startsWith('$') && key !== '$root') continue;
      const next = [...path, key];
      if (value && typeof value === 'object' && Object.hasOwn(value, '$value')) {
        const parts = next.filter(part => part !== '$root');
        tokens.set(parts.join('-'), {
          type: value.$type,
          // The bottom Sheet's iOS-like scrim and spring are web only too (2026-11-18).
          webOnly: parts[0] === 'z-index' || parts[0] === 'letter-spacing' || (parts[0] === 'spacing' && parts[1] === 'safe') || ['color-overlay-scrim-sheet', 'duration-spring', 'ease-spring'].includes(parts.join('-')),
        });
      } else if (value && typeof value === 'object') visit(value, next);
    }
  };
  visit(tree, []);
  return tokens;
}

function boundTokenNames() {
  const names = new Set();
  const take = (bindings) => {
    for (const properties of Object.values(bindings ?? {})) {
      for (const token of Object.values(properties ?? {})) {
        if (typeof token === 'string') names.add(token);
      }
    }
  };
  const specDir = new URL('../../../components/', import.meta.url);
  for (const file of readdirSync(specDir)) {
    if (!file.endsWith('.spec.json')) continue;
    const tokens = readJson(`components/${file}`).tokens ?? {};
    take(tokens.base);
    for (const byValue of Object.values(tokens.variants ?? {})) {
      for (const bindings of Object.values(byValue)) take(bindings);
    }
    for (const bindings of Object.values(tokens.states ?? {})) take(bindings);
    for (const byValue of Object.values(tokens.variantStates ?? {})) {
      for (const byState of Object.values(byValue)) {
        for (const bindings of Object.values(byState)) take(bindings);
      }
    }
    for (const compound of tokens.compoundVariants ?? []) take(compound.bindings);
  }
  return names;
}

function declaredMembers(source, pattern) {
  return new Set([...source.matchAll(pattern)].map(match => match[1]));
}

function memberName(reference) {
  return reference.slice('t.'.length);
}
