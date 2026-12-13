import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules, evaluate, propertyBlocks } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/stepper.spec.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const VERSION = '0.0.0-test';
const ir = resolveSpec(spec, options);
const swiftFile = emitSwift(ir, { version: VERSION });
const swift = swiftFile.content;
const kotlinFile = emitKotlin(ir, { version: VERSION });
const kotlin = kotlinFile.content;
const swiftBlocks = propertyBlocks(swift, 'swift');
const kotlinBlocks = propertyBlocks(kotlin, 'kotlin');
const code = (text) => text.replace(/\/\/.*$/gm, '');

test('the Stepper spec passes the native completeness checks, is stable on both platforms and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.deferred.props, ['steps', 'current', 'onStepSelect', 'statusLabels']);
  for (const name of spec.native.deferred.props) assert.deepEqual(spec.props[name].platforms, ['web'], name);
  assert.deepEqual(spec.native.deferred.parts, ['step', 'stepIndicator']);
  assert.deepEqual(spec.native.deferred.states, ['current', 'completed', 'invalid', 'hover', 'pressed', 'focus-visible']);
  assert.equal(spec.behavior, undefined, 'Stepper declares no behavior');
});

test('one file holds the container and the step, named by the public types', () => {
  assert.match(swift, /public struct WerewolfStepper<ItemsContent: View>: View \{/);
  assert.match(swift, /public struct WerewolfStepperItem<TitleContent: View>: View \{/);
  assert.match(swift, /public enum WerewolfStepperOrientation \{\n    case horizontal\n    case vertical\n\}/);
  assert.match(swift, /public enum WerewolfStepperSize \{\n    case sm\n    case md\n    case lg\n\}/);
  assert.match(swift, /public enum WerewolfStepperItemStatus \{\n    case upcoming\n    case current\n    case completed\n    case error\n\}/);
  assert.match(swift, /public enum WerewolfStepperItemPreviousStep \{\n    case none\n    case incomplete\n    case completed\n\}/);

  assert.equal(kotlinFile.path, 'android/WerewolfStepper.kt');
  assert.deepEqual(kotlinFile.warnings, []);
  assert.match(kotlin, /fun WerewolfStepper\(/);
  assert.match(kotlin, /fun WerewolfStepperItem\(/);
  assert.match(kotlin, /enum class WerewolfStepperOrientation \{\n    Horizontal,\n    Vertical,\n\}/);
  assert.match(kotlin, /enum class WerewolfStepperSize \{\n    Sm,\n    Md,\n    Lg,\n\}/);
  assert.match(kotlin, /enum class WerewolfStepperItemStatus \{\n    Upcoming,\n    Current,\n    Completed,\n    Error,\n\}/);
  assert.match(kotlin, /enum class WerewolfStepperItemPreviousStep \{\n    None,\n    Incomplete,\n    Completed,\n\}/);
});

test('orientation and size are inherited from the container and not parameters on the step', () => {
  assert.match(swift, /WerewolfStepperInherited\(orientation: orientation, size: size\)/);
  assert.match(swift, /@Environment\(\\\.werewolfStepperInherited\) private var inherited/);
  const swiftItemInit = swift.slice(swift.indexOf('public struct WerewolfStepperItem'), swift.indexOf('private var statusWord: String'));
  assert.doesNotMatch(swiftItemInit, /\borientation:/);
  assert.doesNotMatch(swiftItemInit, /\bsize:/);

  assert.match(kotlin, /WerewolfStepperInherited\(orientation, size\)/);
  assert.match(kotlin, /val orientation = LocalWerewolfStepperInherited\.current\.orientation/);
  assert.match(kotlin, /val size = LocalWerewolfStepperInherited\.current\.size/);
  const kotlinItemSig = kotlin.slice(kotlin.indexOf('fun WerewolfStepperItem('), kotlin.indexOf(') {'));
  assert.doesNotMatch(kotlinItemSig, /\borientation:/);
  assert.doesNotMatch(kotlinItemSig, /\bsize:/);
});

test('container switches between horizontal and vertical layouts and sets collection info', () => {
  assert.match(swift, /if orientation == \.horizontal \{[\s\S]*HStack\(alignment: \.top/);
  assert.match(swift, /if orientation == \.vertical \{[\s\S]*VStack\(alignment: \.leading/);
  assert.match(swift, /\.accessibilityElement(children: .contain)|\.accessibilityElement\(children: \.contain\)/);

  assert.match(kotlin, /if \(orientation == WerewolfStepperOrientation\.Horizontal\) \{\n\s+WerewolfEqualRow\(/);
  assert.match(kotlin, /if \(orientation == WerewolfStepperOrientation\.Vertical\) \{\n\s+Column\(/);
  assert.match(kotlin, /if \(orientation == WerewolfStepperOrientation\.Horizontal\) CollectionInfo\(rowCount = 1, columnCount = -1\) else CollectionInfo\(rowCount = -1, columnCount = 1\)/);
});

test('the indicator renders check on completed, alert-triangle on error, custom icon or tabular number otherwise', () => {
  assert.match(swift, /if status == \.completed \{[\s\S]*werewolfIcons\.check/);
  assert.match(swift, /if status == \.error \{[\s\S]*werewolfIcons\.alertTriangle/);
  assert.match(swift, /if status == \.current \{[\s\S]*if let icon \{[\s\S]*if icon == nil \{[\s\S]*Text\(number\)[\s\S]*\.monospacedDigit\(\)/);
  assert.match(swift, /if status == \.upcoming \{/);

  assert.match(kotlin, /if \(status == WerewolfStepperItemStatus\.Completed\) \{\n\s+Image\(\n\s+imageVector = LocalWerewolfIcons\.current\.check/);
  assert.match(kotlin, /if \(status == WerewolfStepperItemStatus\.Error\) \{\n\s+Image\(\n\s+imageVector = LocalWerewolfIcons\.current\.alertTriangle/);
  assert.match(kotlin, /if \(icon != null\) \{\n\s+Box\([\s\S]*?\.size\(width = iconWidth, height = iconHeight\)[\s\S]*?LocalWerewolfContentColor provides iconColor[\s\S]*?icon\(\)/);
  assert.match(kotlin, /if \(icon == null\) \{[\s\S]*text = number,[\s\S]*fontFeatureSettings = "tnum"/);
  assert.match(kotlin, /if \(status == WerewolfStepperItemStatus\.Upcoming\) \{/);
});

test('sizes use indicator 24, 32, 40, icon 12, 16, 20 and 2px connectors from tokens', () => {
  for (const [blocks, platform] of [[swiftBlocks, 'swift'], [kotlinBlocks, 'kotlin']]) {
    assert.equal(evaluate(blocks.get('indicator.width'), { size: 'sm', status: 'upcoming', previousStep: 'none' }, 'default'), 't.spacingXl', platform);
    assert.equal(evaluate(blocks.get('indicator.width'), { size: 'md', status: 'upcoming', previousStep: 'none' }, 'default'), 't.spacing2xl', platform);
    assert.equal(evaluate(blocks.get('indicator.width'), { size: 'lg', status: 'upcoming', previousStep: 'none' }, 'default'), 't.spacing2xl + t.spacingSm', platform);
    assert.equal(evaluate(blocks.get('icon.width'), { size: 'sm', status: 'upcoming', previousStep: 'none' }, 'default'), 't.sizeIconSm', platform);
    assert.equal(evaluate(blocks.get('icon.width'), { size: 'md', status: 'upcoming', previousStep: 'none' }, 'default'), 't.sizeIconMd', platform);
    assert.equal(evaluate(blocks.get('icon.width'), { size: 'lg', status: 'upcoming', previousStep: 'none' }, 'default'), 't.sizeIconLg', platform);
    assert.equal(evaluate(blocks.get('beforeConnector.height'), { size: 'md', status: 'upcoming', previousStep: 'incomplete' }, 'default'), 't.spacing2xs', platform);
    assert.equal(evaluate(blocks.get('afterConnector.height'), { size: 'md', status: 'upcoming', previousStep: 'incomplete' }, 'default'), 't.spacing2xs', platform);
    assert.equal(evaluate(blocks.get('connector.width'), { size: 'md', status: 'upcoming', previousStep: 'incomplete' }, 'default'), 't.spacing2xs', platform);
  }
  // The horizontal halves meet the neighbouring step's half edge to edge, so
  // they are square ended rectangles: a capsule would leave a notch.
  assert.doesNotMatch(swift, /beforeConnectorShape|afterConnectorShape/);
  assert.match(swift, /private var connectorShape: some InsettableShape \{\n\s+Capsule\(\)/);
  assert.doesNotMatch(kotlin, /beforeConnectorShape|afterConnectorShape/);
  assert.match(kotlin, /\.weight\(1f\)\.height\(beforeConnectorHeight\)\n\s+\.background\(beforeConnectorBackgroundColor\),/);
  assert.match(kotlin, /val connectorShape = CircleShape/);
});

test('connectors follow previousStep and last on both platforms', () => {
  for (const [blocks, platform] of [[swiftBlocks, 'swift'], [kotlinBlocks, 'kotlin']]) {
    assert.equal(evaluate(blocks.get('beforeConnector.background-color'), { size: 'md', status: 'upcoming', previousStep: 'incomplete' }, 'default'), 't.colorBackgroundGray', platform);
    assert.equal(evaluate(blocks.get('beforeConnector.background-color'), { size: 'md', status: 'upcoming', previousStep: 'completed' }, 'default'), 't.colorAccent', platform);
    assert.equal(evaluate(blocks.get('afterConnector.background-color'), { size: 'md', status: 'completed', previousStep: 'none' }, 'default'), 't.colorAccent', platform);
    assert.equal(evaluate(blocks.get('afterConnector.background-color'), { size: 'md', status: 'current', previousStep: 'none' }, 'default'), 't.colorBackgroundGray', platform);
    assert.equal(evaluate(blocks.get('connector.background-color'), { size: 'md', status: 'completed', previousStep: 'none' }, 'default'), 't.colorAccent', platform);
  }
  assert.match(swift, /if previousStep == \.none \{\n\s+Spacer\(\)\n\s+\}/);
  assert.match(swift, /if previousStep == \.incomplete \{\n\s+Rectangle\(\)\n\s+\.fill\(beforeConnectorBackgroundColor/);
  assert.match(swift, /if previousStep == \.completed \{\n\s+Rectangle\(\)\n\s+\.fill\(beforeConnectorBackgroundColor/);
  assert.match(swift, /if last == false \{\n\s+Rectangle\(\)\n\s+\.fill\(afterConnectorBackgroundColor/);
  assert.match(swift, /if last \{\n\s+Spacer\(\)\n\s+\}/);

  assert.match(kotlin, /if \(previousStep == WerewolfStepperItemPreviousStep\.None\) \{\n\s+Spacer\(Modifier\.weight\(1f\)\)/);
  assert.match(kotlin, /if \(last == false\) \{[\s\S]*\.weight\(1f\)\.height\(afterConnectorHeight\)/);
  assert.match(kotlin, /if \(last\) \{\n\s+Spacer\(Modifier\.weight\(1f\)\)/);
  assert.match(kotlin, /if \(last == false\) \{[\s\S]*\.weight\(1f\)\.width\(connectorWidth\)/);
});

test('status words, override, and completed-step back action follow accessibility rules', () => {
  const keys = { completed: 'stepCompleted', current: 'stepCurrent', upcoming: 'stepUpcoming', error: 'stepError' };
  for (const [status, key] of Object.entries(keys)) {
    assert.match(swift, new RegExp(`case \\.${status}: return strings\\.${key}`));
    assert.match(kotlin, new RegExp(`WerewolfStepperItemStatus\\.${status[0].toUpperCase()}${status.slice(1)} -> LocalWerewolfStrings\\.current\\.${key}`));
  }
  assert.match(swift, /if !statusLabel\.isEmpty \{ return statusLabel \}/);
  assert.match(swift, /private var accessibleStatus: String \{/);
  assert.match(swift, /let resolvedActionLabel = goBackLabel \?\? strings\.stepGoBack/);
  assert.match(swift, /return "\\\(statusWord\), \\\(resolvedActionLabel\)"/);
  assert.match(swift, /if let action, status == \.completed \{\n\s+Button\(action: action\) \{/);
  assert.match(swift, /\.buttonStyle\(WerewolfStepperItemButtonStyle\(\)\)/);
  assert.match(swift, /\.werewolfHitArea\(\)/);
  assert.match(swift, /\.accessibilityValue\(accessibleStatus\)/);
  assert.match(swift, /configuration\.label\.werewolfPressScale\(configuration\.isPressed\)/);

  assert.match(kotlin, /val clickable = onClick != null && status == WerewolfStepperItemStatus\.Completed/);
  assert.match(kotlin, /val accessibleStatus = if \(clickable && goBackLabel\.isNotEmpty\(\)\)/);
  assert.match(kotlin, /role = Role\.Button, onClick = \{ onClick\?\.invoke\(\) \}/);
  assert.match(kotlin, /\.werewolfHitArea\(\)/);
  assert.match(kotlin, /\.werewolfPressScale\(pressed\)/);
  assert.match(kotlin, /if \(accessibleStatus\.isNotEmpty\(\)\) stateDescription = accessibleStatus/);
});

test('right to left mirrors the layout with leading and start edges only', () => {
  assert.doesNotMatch(code(swift), /\.left\b|\.right\b|alignment: \.(left|right)|\.padding\(\.(left|right)/);
  assert.doesNotMatch(code(kotlin), /Alignment\.(TopLeft|TopRight|CenterLeft|CenterRight|Left|Right)|\bleft =|\bright =/);
  assert.match(swift, /HStack\(alignment: \.top/);
  assert.match(kotlin, /Alignment\.Top/);
});

test('both outputs follow the generated output rules', () => {
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin, ir, 'kotlin'), []);
});

test('output is deterministic and free of em dashes', () => {
  assert.equal(emitSwift(ir, { version: VERSION }).content, swift);
  assert.equal(emitKotlin(ir, { version: VERSION }).content, kotlin);
  assert.ok(!swift.includes('\u2014') && !kotlin.includes('\u2014'));
});
