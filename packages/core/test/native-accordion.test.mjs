import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/accordion.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Accordion spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.behavior.disclose, {
    prop: 'value',
    default: 'defaultValue',
    event: 'onValueChange',
    collapsible: 'collapsible',
    trigger: 'trigger',
    content: 'content',
    indicator: 'icon',
  });
  assert.deepEqual([...spec.native.deferred.props].sort(), ['headingLevel', 'type']);
  assert.deepEqual(spec.native.deferred.type, ['multiple']);
  assert.deepEqual(spec.native.deferred.keyboard, ['Space, Enter', 'ArrowDown, ArrowUp', 'Home, End', 'Tab']);
});

test('swift: emits controlled and uncontrolled WerewolfAccordion and WerewolfAccordionItem with disclosure motion', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfAccordion<ItemContent: View>: View \{/);
  assert.match(swift, /public init\(\n\s+value: String\?,\n\s+onValueChange: @escaping \(String\) -> Void,\n\s+collapsible: Bool = true,\n\s+disabled: Bool = false,/);
  assert.match(swift, /public init\(\n\s+defaultValue: String\? = nil,\n\s+collapsible: Bool = true,\n\s+disabled: Bool = false,/);
  assert.match(swift, /guard collapsible else \{ return \}/);
  assert.match(swift, /public struct WerewolfAccordionItem<ContentContent: View>: View \{/);
  assert.match(swift, /\.werewolfHalfTurn\(open, animation: iconAnimation\)/);
  assert.match(swift, /withAnimation\(open \? contentExitAnimation : contentAnimation\)/);
  assert.match(swift, /\.transition\(motion\.reduced \? \.opacity : \.opacity\.combined\(with: \.move\(edge: \.top\)\)\)/);
  assert.match(swift, /\.accessibilityValue\(Text\(open \? strings\.expanded : strings\.collapsed\)\)/);
  assert.match(swift, /\.werewolfHitArea\(\)/);
  assert.doesNotMatch(swift, /WerewolfAccordionType/);
});

test('compose: emits controlled and uncontrolled WerewolfAccordion and WerewolfAccordionItem with AnimatedVisibility', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /fun WerewolfAccordion\(\n\s+value: String\?,\n\s+onValueChange: \(String\) -> Unit,/);
  assert.match(code, /fun WerewolfAccordion\(\n\s+defaultValue: String\? = null,/);
  assert.match(code, /fun WerewolfAccordionItem\(\n\s+value: String,\n\s+title: String,/);
  assert.match(code, /rememberReduceMotion\(\)/);
  assert.match(code, /AnimatedVisibility\(/);
  assert.match(code, /\.werewolfHalfTurn\(open, iconTransitionDuration, iconTransitionTimingFunction\)/);
  assert.match(code, /stateDescription = if \(open\) strings\.expanded else strings\.collapsed/);
  assert.match(code, /\.werewolfHitArea\(\)/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
