import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
  assert.equal(roles.corner.kotlin.api, 'RoundedCornerShape');
  assert.equal(roles.corner.kotlin.full, 'CircleShape');
  assert.equal(roles.size.swift.modifier, 'frame');
  assert.equal(roles.minSize.kotlin.modifier, 'heightIn');
  assert.equal(roles.inset.swift.modifier, 'padding');
  assert.equal(roles.gap.swift.api, 'HStack');
  assert.equal(roles.gap.kotlin.api, 'Arrangement.spacedBy');
  assert.equal(roles.type.kotlin.api, 'TextStyle');
  assert.equal(roles.elevation.swift.modifier, 'shadow');
  assert.equal(roles.elevation.kotlin.modifier, 'drawBehind');
  assert.equal(roles.overlay.kotlin.modifier, 'drawWithContent');
  assert.equal(roles.scale.swift.modifier, 'scaleEffect');
  assert.deepEqual(roles.scale.kotlin.arguments, ['scaleX', 'scaleY']);
  assert.equal(roles.focusRing.swift.modifier, 'werewolfFocusRing');
  assert.equal(roles.motion.swift.modifier, 'animation');
  assert.equal(roles.motion.kotlin.api, 'animateColorAsState');
  assert.equal(roles.gloss.native, 'deferred');
  assert.equal(roles.margin.native, 'skip');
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
  assert.equal(names.some(name => name.includes('DEFAULT')), false);
  for (const name of names) assert.equal(tokenName(tokenReference(name)), name, name);
});

function platformApi(descriptor) {
  return descriptor && (descriptor.modifier || descriptor.api);
}

function publicTokenNames(tree) {
  const names = [];
  const visit = (node, path) => {
    for (const [key, value] of Object.entries(node)) {
      if (key.startsWith('$')) continue;
      if (value && typeof value === 'object' && Object.hasOwn(value, '$value')) {
        names.push([...path, key].filter(part => part !== 'DEFAULT').join('-'));
      } else if (value && typeof value === 'object') visit(value, [...path, key]);
    }
  };
  visit(tree, []);
  return names;
}
