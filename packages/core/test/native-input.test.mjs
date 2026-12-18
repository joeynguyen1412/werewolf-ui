import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules, evaluate, propertyBlocks } from './helpers/native-source.mjs';

const VERSION = '0.0.0-test';
const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = manifest.items.find((item) => item.name === 'input').spec;
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const SIZES = ['sm', 'md', 'lg', 'xl'];
const STATES = ['default', 'focus-visible', 'disabled', 'invalid', 'hover'];

function irFor() {
  return resolveSpec(spec, options);
}

const swift = () => emitSwift(irFor(), { version: VERSION }).content;
const kotlin = () => emitKotlin(irFor(), { version: VERSION });

test('deferred compounds stay out of the IR and type is not a generated prop', () => {
  const ir = irFor();
  assert.deepEqual(ir.deferred.props, ['type']);
  assert.deepEqual(ir.deferred.components, ['InputGroup', 'InputGroupButton', 'InputGroupAddon']);
  assert.equal(ir.props.type, undefined);
  assert.equal(ir.props.keyboard.type, 'enum');
  assert.equal(ir.props.secure.type, 'boolean');
  assert.deepEqual(ir.behavior.clear, spec.behavior.clear);
  assert.deepEqual(ir.behavior.reveal, spec.behavior.reveal);
  assert.equal(ir.parts.some((part) => part.kind === 'field'), true);
});

test('swift: TextField and SecureField map keyboard and secure, with labeled clear and reveal buttons', () => {
  const content = swift();
  assert.match(content, /TextField\(/);
  assert.match(content, /SecureField\(/);
  assert.match(content, /if secure && !passwordShown \{/);
  assert.match(content, /\.emailAddress/);
  assert.match(content, /\.decimalPad/);
  assert.match(content, /public enum WerewolfKeyboard \{/);
  assert.match(content, /public enum WerewolfContentType \{/);
  assert.match(content, /public enum WerewolfReturnKey \{/);
  assert.match(content, /\.textContentType\(fieldContentType\)/);
  assert.match(content, /\.submitLabel\(fieldSubmitLabel\)/);
  assert.match(content, /\.onSubmit \{ if !readOnly \{ onSubmit\(\) \} \}/);
  assert.match(content, /leadingIcon: LeadingIconSlot\? = nil as WerewolfAbsentSlot\?/);
  assert.match(content, /if readOnly \{\n\s+return \.constant\(value\)/);
  assert.match(content, /\.werewolfRing\(groupRingColor, width: groupRingWidth, in: groupShape\)/);
  assert.match(content, /if let leadingText \{\n(?:.*\n)*?\s+\.overlay\(alignment: \.trailing\)/);
  assert.match(content, /if let trailingText \{\n(?:.*\n)*?\s+\.overlay\(alignment: \.leading\)/);
  assert.match(content, /\.phonePad/);
  assert.match(content, /\.URL/);
  assert.match(content, /case \.default:/);
  assert.match(content, /if readOnly \{\n\s+return \.constant\(value\)/);
  assert.match(content, /\.focused\(\$isFocused\)/);
  assert.match(content, /werewolfIcons\.clear/);
  assert.match(content, /\.accessibilityLabel\(clearLabel\)/);
  assert.match(content, /werewolfIcons\.eyeOff/);
  assert.match(content, /werewolfIcons\.eye/);
  assert.match(content, /\.accessibilityLabel\(showPasswordLabel\)/);
  assert.match(content, /if !value\.isEmpty && isEnabled && !readOnly \{/);
  assert.match(content, /onValueChange\(""\)/);
  assert.match(content, /onClear\(\)/);
  assert.match(content, /isFocused = true/);
  assert.ok(content.split('.werewolfHitArea()').length - 1 >= 3, 'root, clear, and reveal each extend the hit area');
  assert.match(content, /if let leadingText \{/);
  assert.match(content, /if let trailingText \{/);
  assert.doesNotMatch(content, /InputGroup|WerewolfInputType|struct WerewolfInputGroup/);
  assert.equal(content.match(/^import .+$/gm).join('\n'), 'import SwiftUI');
});

test('kotlin: BasicTextField maps keyboard and secure, with labeled clear and reveal buttons', () => {
  const file = kotlin();
  assert.deepEqual(file.warnings, []);
  const content = file.content;
  assert.match(content, /BasicTextField\(/);
  assert.match(content, /KeyboardOptions\(keyboardType = fieldKeyboardType, imeAction = imeAction, autoCorrectEnabled = autoCorrect\)/);
  // A secure field takes the password keyboard and no autocorrect, so the keyboard never learns what is typed.
  assert.match(content, /val fieldKeyboardType = if \(!secure\) keyboardType else if \(keyboardType == KeyboardType\.Decimal\) KeyboardType\.NumberPassword else KeyboardType\.Password/);
  assert.match(content, /val autoCorrect = [^\n]* && !secure\n/);
  // Autofill reads the content type from semantics, named through this because the parameter shadows it.
  assert.match(content, /WerewolfContentType\.Password -> ContentType\.Password/);
  assert.match(content, /Modifier\.semantics \{ this\.contentType = autofillType \}/);
  assert.match(content, /enum class WerewolfKeyboard \{/);
  assert.match(content, /enum class WerewolfContentType \{/);
  assert.match(content, /enum class WerewolfReturnKey \{/);
  assert.match(content, /KeyboardActions\(/);
  assert.match(content, /WerewolfKeyboard\.Default -> KeyboardType\.Text/);
  assert.match(content, /WerewolfKeyboard\.Email -> KeyboardType\.Email/);
  assert.match(content, /WerewolfKeyboard\.Number -> KeyboardType\.Decimal/);
  assert.match(content, /WerewolfKeyboard\.Phone -> KeyboardType\.Phone/);
  assert.match(content, /WerewolfKeyboard\.Url -> KeyboardType\.Uri/);
  assert.match(content, /werewolfRing\(\s*groupRingColor,\s*groupRingWidth,/);
  assert.match(content, /if \(leadingText != null\) \{[\s\S]*?trailingAtEnd/);
  assert.match(content, /if \(trailingText != null\) \{[\s\S]*?leadingAtStart/);
  assert.match(content, /if \(obscured\) PasswordVisualTransformation\(\) else VisualTransformation\.None/);
  assert.match(content, /readOnly = readOnly/);
  assert.match(content, /enabled = enabled/);
  assert.match(content, /onValueChange = \{ next -> if \(!readOnly\) onValueChange\(next\) \}/);
  assert.match(content, /LocalWerewolfIcons\.current\.clear/);
  assert.match(content, /contentDescription = clearLabel/);
  assert.match(content, /LocalWerewolfIcons\.current\.eyeOff/);
  assert.match(content, /LocalWerewolfIcons\.current\.eye/);
  assert.match(content, /contentDescription = showPasswordLabel/);
  assert.match(content, /if \(clearable\) \{\n\s+if \(value\.isNotEmpty\(\) && enabled && !readOnly\) \{/);
  assert.match(content, /onValueChange\(""\)/);
  assert.match(content, /onClear\(\)/);
  assert.match(content, /fieldFocus\.requestFocus\(\)/);
  assert.match(content, /passwordShown = !passwordShown/);
  assert.ok(content.split('.werewolfHitArea()').length - 1 >= 3, 'root, clear, and reveal each extend the hit area');
  assert.match(content, /leadingText\?\.invoke\(\)/);
  assert.match(content, /trailingText\?\.invoke\(\)/);
  assert.doesNotMatch(content, /androidx\.compose\.material|InputGroup|WerewolfInputType/);
  assert.match(content, /import androidx\.compose\.foundation\.text\.BasicTextField/);
  assert.match(content, /import androidx\.compose\.ui\.text\.input\.PasswordVisualTransformation/);
});

test('focus, invalid, disabled, and read-only resolve for every size, and text uses the input tokens', () => {
  const ir = irFor();
  assert.deepEqual(new Set(ir.combinations.map((row) => row.state)), new Set(STATES));
  assert.equal(ir.combinations.length, SIZES.length * STATES.length);
  assert.equal(ir.props.readOnly.type, 'boolean');
  for (const platform of ['swift', 'kotlin']) {
    const content = platform === 'swift' ? swift() : kotlin().content;
    assert.deepEqual(checkOutputRules(content, ir, platform), []);
    const blocks = propertyBlocks(content, platform);
    for (const size of SIZES) {
      const border = (state) => evaluate(blocks.get('group.border-color'), { size }, state);
      const font = platform === 'kotlin' ? 't.fontSizeInput' : 't.fontSizeInput';
      assert.equal(border('default'), 't.colorBorderStrong', size);
      assert.equal(border('hover'), 't.colorBorderControl', size);
      assert.equal(border('focus-visible'), 't.colorFocusRing', size);
      assert.equal(border('invalid'), 't.colorBorderDanger', size);
      assert.equal(border('disabled'), 't.colorBorderStrong', size);
      assert.equal(evaluate(blocks.get('group.ring-color'), { size }, 'focus-visible'), 't.colorBorder');
      assert.equal(evaluate(blocks.get('root.font-size'), { size }, 'default'), font);
      assert.equal(evaluate(blocks.get('group.font-size'), { size }, 'default'), font);
      assert.equal(evaluate(blocks.get('placeholder.color'), { size }, 'default'), 't.colorTextSecondary');
      assert.equal(evaluate(blocks.get('addon.background-color'), { size }, 'default'), 't.colorBackgroundSunken');
      assert.equal(evaluate(blocks.get('addon.color'), { size }, 'default'), 't.colorTextSecondary');
      assert.equal(evaluate(blocks.get('root.color'), { size }, 'disabled'), 't.colorTextDisabled');
      assert.equal(evaluate(blocks.get('groupButton.height'), { size }, 'default'), 't.sizeInlineMd');
    }
  }
});

test('kotlin: the clear and reveal buttons are announced as buttons', () => {
  const content = kotlin().content;
  const roles = content.match(/indication = null,\n\s+role = Role\.Button,\n\s+onClick = /g) ?? [];
  assert.equal(roles.length, 2);
  assert.match(content, /import androidx\.compose\.ui\.semantics\.Role\n/);
});
