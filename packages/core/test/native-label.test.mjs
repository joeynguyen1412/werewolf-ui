import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/label.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return {
    ir,
    swift: emitSwift(ir, { version: VERSION }).content,
    kotlin: emitKotlin(ir, { version: VERSION }),
  };
}

test('native Label pushes the note with a spacer and keeps the default string', () => {
  const { ir, swift, kotlin } = emitted();
  assert.equal(kotlin.warnings.length, 0, kotlin.warnings.join('\n'));
  assert.equal(ir.props.htmlFor, undefined);
  assert.equal(ir.props.tooltip, undefined);
  assert.equal(ir.props.tooltipLabel, undefined);
  assert.equal(ir.props.requiredText.default, 'Required');
  assert.equal(ir.props.optionalText.default, 'Optional');

  assert.match(swift, /Spacer\(\)\n/);
  assert.doesNotMatch(swift, /Spacer\(minLength: 0\)/);
  assert.match(swift, /if required \{/);
  assert.match(swift, /if let requiredText \{[\s\S]*\} else \{\s*Text\(strings\.required\)/);
  assert.match(swift, /if optional \{/);
  assert.match(swift, /Text\(strings\.optional\)/);
  assert.match(swift, /\.accessibilityHidden\(true\)/);
  assert.doesNotMatch(swift, /\.werewolfHitArea\(\)/);
  assert.doesNotMatch(swift, /\.onHover /);
  assert.doesNotMatch(swift, /keyboardFocus/);
  assert.doesNotMatch(swift, /WerewolfMotion/);
  assert.doesNotMatch(swift, /htmlFor|tooltip/);
  assert.match(swift, /infoScale/);
  assert.doesNotMatch(swift, /\.werewolfPressScale\(/);

  const kotlinSource = kotlin.content;
  assert.match(kotlinSource, /Spacer\(Modifier\.weight\(1f\)\)/);
  assert.match(kotlinSource, /if \(required\) \{/);
  assert.match(kotlinSource, /if \(requiredText != null\) \{[\s\S]*\} else \{\s*BasicText\(\s*text = LocalWerewolfStrings\.current\.required/);
  assert.match(kotlinSource, /text = LocalWerewolfStrings\.current\.optional/);
  assert.match(kotlinSource, /clearAndSetSemantics \{\}/);
  assert.doesNotMatch(kotlinSource, /werewolfHitArea/);
  assert.doesNotMatch(kotlinSource, /hoverable\(/);
  assert.doesNotMatch(kotlinSource, /focusable\(/);
  assert.doesNotMatch(kotlinSource, /rememberReduceMotion/);
  assert.doesNotMatch(kotlinSource, /androidx\.compose\.material/);
  assert.doesNotMatch(kotlinSource, /htmlFor|tooltip/);
  assert.match(kotlinSource, /infoScale/);
  assert.match(swift, /if let leadingIcon \{[\s\S]*\.accessibilityHidden\(true\)/);
  assert.match(kotlinSource, /leadingIcon != null[\s\S]*clearAndSetSemantics \{\}/);
  assert.doesNotMatch(swift, /Text\(strings\.optional\)[\s\S]{0,200}accessibilityHidden\(true\)/);

  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlinSource, ir, 'kotlin'), []);
});
