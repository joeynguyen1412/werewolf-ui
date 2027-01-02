import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { readFileSync, readdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { readSeed } from '@werewolf-ui/tokens/build';
import { chartOrderFromAlias } from '@werewolf-ui/tokens/resolve';
import { renderTokens } from '@werewolf-ui/tokens/write';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';

const REPO = new URL('../../../', import.meta.url);
const RUNTIME_DIR = new URL('../src/native/runtime/ios/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const alias = JSON.parse(readFileSync(new URL('tokens/alias.json', REPO), 'utf8'));
const chart = chartOrderFromAlias(alias);
const bindingProperties = manifest.bindingProperties;
const tokens = manifest.tokens;

const specsDir = new URL('components/', REPO);
const iosSpecs = readdirSync(specsDir)
  .filter((name) => name.endsWith('.spec.json'))
  .sort()
  .map((name) => JSON.parse(readFileSync(new URL(name, specsDir), 'utf8')))
  .filter((spec) => typeof spec.native?.status?.ios === 'string' && spec.native.status.ios.length > 0);

const emittedByName = new Map();
for (const spec of iosSpecs) {
  const ir = resolveSpec(spec, { bindingProperties, tokens });
  emittedByName.set(spec.name, emitSwift(ir, { version: '0.1.0-test' }));
}

const runtimeByName = new Map();
for (const file of readdirSync(RUNTIME_DIR).filter((name) => name.endsWith('.swift')).sort()) {
  runtimeByName.set(file, readFileSync(new URL(file, RUNTIME_DIR), 'utf8'));
}

const EXPECTED_STRINGS = {
  busy: 'Busy',
  loading: 'Loading',
  close: 'Close',
  dismiss: 'Dismiss',
  sheetHandle: 'Resize sheet',
  clear: 'Clear',
  done: 'Done',
  notDone: 'Not done',
  required: 'Required',
  optional: 'Optional',
  invalid: 'Invalid entry',
  previous: 'Previous',
  next: 'Next',
  retry: 'Retry',
  send: 'Send',
  stop: 'Stop',
  decrease: 'Decrease',
  increase: 'Increase',
  menu: 'Menu',
  contextMenu: 'Context menu',
  expanded: 'Expanded',
  collapsed: 'Collapsed',
  pressed: 'Pressed',
  checked: 'checked',
  unchecked: 'unchecked',
  mixed: 'mixed',
  selected: 'selected',
  notSelected: 'not selected',
  on: 'On',
  off: 'Off',
  bottomNav: 'Main',
  bottomNavCount: '{label}, {count} new',
  bottomNavDot: '{label}, new',
  breadcrumb: 'Breadcrumb',
  showFullPath: 'Show the full path',
  pagination: 'Pagination',
  page: 'Page {page}',
  slideOf: 'Slide {current} of {total}',
  showPassword: 'Show password',
  copyCode: 'Copy code',
  copy: 'Copy',
  copied: 'Copied',
  toolCallInput: 'Input',
  toolCallOutput: 'Output',
  toolCallRunning: 'Running',
  toolCallSuccess: 'Completed',
  toolCallError: 'Failed',
  phoneCountrySelect: 'Country code',
  phoneSearchPlaceholder: 'Search countries',
  phoneEmpty: 'No country found.',
  verificationCode: 'Verification code',
  removeItem: 'Remove {label}',
  removeAttachment: 'Remove {name}',
  uploadingItem: 'Uploading {name}',
  moveItem: 'Move {label}',
  positionOf: 'Position {index} of {total}',
  moveUp: 'Move up',
  moveDown: 'Move down',
  pickDate: 'Pick a date',
  previousMonth: 'Go to the Previous Month',
  nextMonth: 'Go to the Next Month',
  rangeStart: 'start of range',
  rangeEnd: 'end of range',
  pickTime: 'Pick a time',
  hours: 'Hours',
  minutes: 'Minutes',
  colorArea: 'Saturation and brightness',
  colorHue: 'Hue',
  colorHex: 'Hex',
  ratingStarOfMax: '{star} of {max} stars',
  ratingEmpty: 'No rating yet',
  ratingValue: 'Rated {current} of {max} stars',
  trendUp: 'Increased by',
  trendDown: 'Decreased by',
  trendFlat: 'No change',
  stepUpcoming: 'Not reached',
  stepCurrent: 'Current step',
  stepCompleted: 'Completed',
  stepError: 'Has an error',
  stepGoBack: 'Go back to this step',
  timelineSuccess: 'done',
  timelineWarning: 'needs attention',
  timelineDanger: 'failed',
  timelineInfo: 'in progress',
  replyingTo: 'Replying to',
  cancelReply: 'Cancel reply',
  jumpToLatest: 'Jump to latest',
  unread: 'Unread',
  unreadMessageSingular: '1 unread message',
  unreadMessagesPlural: '{count} unread messages',
  typing: 'Typing',
  typingOne: '{name} is typing',
  typingTwo: '{first} and {second} are typing',
  typingThree: '{first}, {second} and {third} are typing',
  typingMany: '{first}, {second} and {count} others are typing',
  messageSending: 'Sending',
  messageSent: 'Sent',
  messageDelivered: 'Delivered',
  messageRead: 'Seen',
  messageFailed: 'Not sent',
  messageEdited: 'Edited',
  messagePinned: 'Pinned',
  messageForwarded: 'Forwarded',
  messageActions: 'Message actions',
  react: 'React',
  reply: 'Reply',
  forward: 'Forward',
  pin: 'Pin',
  select: 'Select',
  moreReactions: 'More reactions',
  quickReactions: 'Quick reactions',
  emojiPicker: 'Emoji',
  emojiSearch: 'Search emoji',
  emojiSearchPlaceholder: 'Search',
  emojiCategories: 'Emoji categories',
  emojiFrequent: 'Frequently used',
  emojiResults: 'Results',
  emojiEmpty: 'No emoji found',
  chartEmpty: 'No data',
  chartMissing: 'Missing value',
  chartUnobserved: 'Not yet observed',
  chartInvalid: 'Invalid chart data',
  chartNoSeries: 'No visible series',
  chartZeroTotal: 'Total is zero',
  chartValue: 'Value',
  chartTotal: 'Total',
  chartShare: 'Share',
  chartPoint: 'Point',
  chartLoading: 'Updating data',
  chartNextRow: 'Next row',
  chartPreviousRow: 'Previous row',
  chartFirstRow: 'First row',
  chartLastRow: 'Last row',
  chartTypeLine: 'line chart',
  chartTypeArea: 'area chart',
  chartTypeBar: 'bar chart',
  chartTypeSparkline: 'sparkline',
  chartTypeComposition: 'composition chart',
  chartTypeDonut: 'donut chart',
  chartSeriesSingular: '1 series',
  chartSeriesPlural: '{count} series',
  chartRowSingular: '1 row',
  chartRowPlural: '{count} rows',
};

test('WerewolfStrings.swift defines the full key set, defaults, environment key, and view modifier', () => {
  const code = runtimeByName.get('WerewolfStrings.swift');
  assert.ok(code, 'WerewolfStrings.swift must exist');
  assert.ok(code.startsWith('// Werewolf native runtime. Hand-written, independent of the seed.'));
  assert.ok(code.endsWith('\n') && !code.endsWith('\n\n'));
  assert.ok(!/[ \t]+$/m.test(code), 'no trailing whitespace');
  assert.ok(!code.includes('\u2014'), 'no em dash');
  assert.match(code, /public struct WerewolfStrings: Equatable, Sendable/);
  assert.match(code, /public static let `default` = WerewolfStrings\(\)/);
  assert.match(code, /extension EnvironmentValues[\s\S]*public var werewolfStrings: WerewolfStrings/);
  assert.match(code, /extension View[\s\S]*public func werewolfStrings\(_ strings: WerewolfStrings\)/);
  assert.match(code, /public func format\(_ template: String, _ replacements: \[String: String\]\) -> String/);

  for (const [key, english] of Object.entries(EXPECTED_STRINGS)) {
    assert.match(code, new RegExp(`public var ${key}: String`), `missing property ${key}`);
    assert.ok(code.includes(`${key}: String = ${JSON.stringify(english)}`), `missing default for ${key}`);
  }

  const declaredProps = [...code.matchAll(/^    public var (\w+): String$/gm)].map((m) => m[1]);
  assert.deepEqual(declaredProps.sort(), Object.keys(EXPECTED_STRINGS).sort());
});

test('WerewolfTheme.swift wires optional WerewolfStrings into WerewolfRoot', () => {
  const theme = runtimeByName.get('WerewolfTheme.swift');
  assert.match(theme, /strings: WerewolfStrings = \.default/);
  assert.match(theme, /\.environment\(\\\.werewolfStrings, strings\)/);
});

test('Dynamic Type: text-bearing SwiftUI controls use minHeight instead of fixed height', () => {
  const textControls = [
    ['button', /rootHeight\) \{ \$0\.frame\(minHeight: \$1\) \}/],
    ['badge', /rootHeight\) \{ \$0\.frame\(minHeight: \$1\) \}/],
    ['combobox', /groupHeight\) \{ \$0\.frame\(minHeight: \$1\) \}/],
    ['counter', /rootHeight\) \{ \$0\.frame\(minHeight: \$1\) \}/],
    ['date-picker', /rootHeight\) \{ \$0\.frame\(minHeight: \$1\) \}/],
    ['input', /groupHeight\) \{ \$0\.frame\(minHeight: \$1\) \}/],
    ['kbd', /rootHeight\) \{ \$0\.frame\(minHeight: \$1\) \}/],
    ['number-input', /rootHeight\) \{ \$0\.frame\(minHeight: \$1\) \}/],
    ['select', /triggerHeight\) \{ \$0\.frame\(minHeight: \$1\) \}/],
    ['tabs', /listHeight\) \{ \$0\.frame\(minHeight: \$1\) \}/],
    ['tabs', /triggerHeight\) \{ \$0\.frame\(minHeight: \$1\) \}/],
    ['time-picker', /rootHeight\) \{ \$0\.frame\(minHeight: \$1\) \}/],
    ['toggle', /rootHeight\) \{ \$0\.frame\(minHeight: \$1\) \}/],
    ['toggle-group', /rootHeight\) \{ \$0\.frame\(minHeight: \$1\) \}/],
    ['token', /rootHeight\) \{ \$0\.frame\(minHeight: \$1\) \}/],
    ['message-bubble', /\.frame\(minHeight: t\.sizeInlineMd\)/],
    ['otp-input', /\.frame\(minWidth: slotWidth, minHeight: slotHeight\)/],
  ];

  for (const [name, pattern] of textControls) {
    const file = emittedByName.get(name);
    assert.ok(file, `missing emitted component ${name}`);
    assert.match(file.content, pattern, `${name} should use minHeight`);
  }

  // Input and NumberInput keep fixed vertical size on their HStack so maxHeight: .infinity addons/steppers hug content.
  assert.match(emittedByName.get('input').content, /\.fixedSize\(horizontal: false, vertical: true\)/);
  assert.match(emittedByName.get('number-input').content, /\.fixedSize\(horizontal: false, vertical: true\)/);

  // Button adds vertical breathing room for non-iconOnly, non-link labels.
  assert.match(emittedByName.get('button').content, /\.werewolfDynamicVerticalPadding\(!iconOnly && variant != \.link\)/);
});

test('Dynamic Type: pure geometric non-text shapes keep fixed height', () => {
  assert.match(emittedByName.get('separator').content, /\.frame\(height: lineBorderTopWidth\)/);
  assert.match(emittedByName.get('skeleton').content, /barHeight\) \{ \$0\.frame\(height: \$1\) \}/);
  assert.match(emittedByName.get('skeleton').content, /lineHeight\) \{ \$0\.frame\(height: \$1\) \}/);
  assert.match(emittedByName.get('skeleton').content, /rootHeight\) \{ \$0\.frame\(height: \$1\) \}/);
  assert.match(emittedByName.get('spinner').content, /rootHeight\) \{ \$0\.frame\(height: \$1\) \}/);
  assert.match(emittedByName.get('switch').content, /rootHeight\) \{ \$0\.frame\(height: \$1\) \}/);
  assert.match(emittedByName.get('switch').content, /thumbHeight\) \{ \$0\.frame\(height: \$1\) \}/);
  assert.match(emittedByName.get('checkbox').content, /rootHeight\) \{ \$0\.frame\(height: \$1\) \}/);
  assert.match(emittedByName.get('radio-group').content, /itemHeight\) \{ \$0\.frame\(height: \$1\) \}/);
  assert.match(emittedByName.get('radio-group').content, /indicatorHeight\) \{ \$0\.frame\(height: \$1\) \}/);
  assert.match(emittedByName.get('avatar').content, /rootHeight\) \{ \$0\.frame\(height: \$1\) \}/);
});

test('Dynamic Type: runtime text-bearing controls use minHeight', () => {
  assert.doesNotMatch(runtimeByName.get('WerewolfColorPickerRuntime.swift'), /\.frame\(height: t\.sizeElement/);
  assert.match(runtimeByName.get('WerewolfColorPickerRuntime.swift'), /\.frame\(minHeight: t\.sizeElementMd\)/);
  assert.doesNotMatch(runtimeByName.get('WerewolfEmojiPickerRuntime.swift'), /\.frame\(height: t\.sizeElement/);
  assert.match(runtimeByName.get('WerewolfEmojiPickerRuntime.swift'), /\.frame\(minHeight: t\.sizeElementSm\)/);
  assert.doesNotMatch(runtimeByName.get('WerewolfPaginationRuntime.swift'), /\.frame\(height: t\.sizeElement/);
  assert.match(runtimeByName.get('WerewolfPaginationRuntime.swift'), /\.frame\(minWidth: t\.sizeElementSm, minHeight: t\.sizeElementSm\)/);
});

test('i18n: zero hardcoded English UI or accessibility strings in generated Swift components', () => {
  const forbidden = new Set(Object.values(EXPECTED_STRINGS));
  const violations = [];
  for (const [name, file] of emittedByName) {
    const lines = file.content.split('\n');
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      if (/^\s*\/\//.test(line)) continue;
      for (const match of line.matchAll(/"([^"\\]*(?:\\.[^"\\]*)*)"/g)) {
        const value = match[1];
        if (forbidden.has(value) || /^Slide \\/.test(value) || /^\\\(\$0\) unread messages$/.test(value)) {
          violations.push(`${name} (${file.path}:${index + 1}): ${JSON.stringify(value)}`);
        }
      }
    }
  }
  assert.deepEqual(violations, []);
});

test('i18n: zero hardcoded English UI or accessibility strings in runtime/ios outside WerewolfStrings.swift', () => {
  const checkedRuntime = [
    'WerewolfBreadcrumbRuntime.swift',
    'WerewolfCalendarGrid.swift',
    'WerewolfCalendarMath.swift',
    'WerewolfChatRuntime.swift',
    'WerewolfEmojiPickerRuntime.swift',
    'WerewolfLayers.swift',
    'WerewolfMessageActionsRuntime.swift',
    'WerewolfPaginationRuntime.swift',
    'WerewolfRatingRuntime.swift',
    'WerewolfSortableListRuntime.swift',
    'WerewolfToaster.swift',
    'WerewolfTokenizerRuntime.swift',
  ];
  const forbidden = [
    '"Show the full path"',
    '"Go to the Previous Month"',
    '"Go to the Next Month"',
    '"selected"',
    '"Jump to latest"',
    '"Typing"',
    '"Clear"',
    '"Close"',
    '"Dismiss"',
    '"Message actions"',
    '"More reactions"',
    '"Quick reactions"',
    '"Search emoji"',
    '"Emoji categories"',
    '"Frequently used"',
    '"No emoji found"',
    '"No rating yet"',
    '"Move up"',
    '"Move down"',
    '"Page \\(',
    '"Remove \\(',
    '"Move \\(',
    '"Position \\(',
    '"Rated \\(',
  ];

  const violations = [];
  for (const name of checkedRuntime) {
    const code = runtimeByName.get(name);
    assert.ok(code, `missing runtime file ${name}`);
    for (const needle of forbidden) {
      if (code.includes(needle)) violations.push(`${name}: contains ${needle}`);
    }
  }
  assert.deepEqual(violations, []);
});

test('iOS 17+ keyboard focus: no redundant .focusable() on Button or Toggle components', () => {
  const nativeInteractive = [
    'button',
    'link',
    'accordion',
    'checkbox',
    'switch',
    'toggle',
    'radio-group',
    'tabs',
    'toggle-group',
    'select',
    'combobox',
    'date-picker',
    'time-picker',
    'list',
    'number-input',
    'bottom-nav',
  ];

  for (const name of nativeInteractive) {
    const file = emittedByName.get(name);
    assert.ok(file, `missing emitted component ${name}`);
    assert.doesNotMatch(file.content, /\.focusable\(/, `${name} must not call .focusable()`);
    assert.doesNotMatch(file.content, /\.keyboardFocus\(/, `${name} must not call .keyboardFocus()`);
    assert.match(file.content, /\.focused\(\$isFocused\)/, `${name} should bind .focused($isFocused) directly`);
  }

  // Custom non-native Slider retains .focusable().focused(focused) on iOS 17+.
  assert.match(emittedByName.get('slider').content, /self\.focusable\(\)\.focused\(focused\)/);

  // Runtime files have zero .focusable() calls.
  for (const [name, code] of runtimeByName) {
    assert.doesNotMatch(code, /\.focusable\(/, `${name} should not call .focusable()`);
  }
});

const swiftc = spawnSync('xcrun', ['--find', 'swiftc'], { encoding: 'utf8' });
const sdk = spawnSync('xcrun', ['--sdk', 'iphonesimulator', '--show-sdk-path'], { encoding: 'utf8' });
const canTypecheck = process.platform === 'darwin' && swiftc.status === 0 && sdk.status === 0;

test('swiftc type-checks Vietnamese WerewolfStrings override with generated components on iOS 16', { skip: !canTypecheck && 'no Swift toolchain with iOS simulator SDK' }, async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-swift-i18n-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));

  const tokenFiles = await renderTokens({ seed: readSeed(new URL('tokens/seed.json', REPO)), alias, chart, platforms: ['ios'] });
  const sources = [];
  for (const file of tokenFiles.filter((f) => f.path.startsWith('ios/'))) {
    const target = path.join(dir, path.basename(file.path));
    await fs.writeFile(target, file.content);
    sources.push(target);
  }
  for (const [name, code] of runtimeByName) {
    const target = path.join(dir, name);
    await fs.writeFile(target, code);
    sources.push(target);
  }
  for (const name of ['button', 'accordion', 'date-picker', 'pagination', 'sheet', 'toggle', 'calendar', 'input']) {
    const emitted = emittedByName.get(name);
    const target = path.join(dir, emitted.path);
    await fs.writeFile(target, emitted.content);
    sources.push(target);
  }

  const usage = path.join(dir, 'VietnameseUsage.swift');
  await fs.writeFile(usage, `import SwiftUI

struct VietnameseUsage: View {
    @State private var open = false
    @State private var date: WerewolfDatePickerValue? = nil
    @State private var page = 1

    private let vi = WerewolfStrings(
        busy: "Dang xu ly",
        close: "Dong",
        clear: "Xoa",
        done: "Xong",
        previous: "Truoc",
        next: "Sau",
        expanded: "Da mo",
        collapsed: "Da thu gon",
        on: "Bat",
        off: "Tat",
        page: "Trang {page}",
        pickDate: "Chon ngay"
    )

    var body: some View {
        WerewolfRoot(strings: vi) {
            VStack {
                WerewolfButton(loading: true, action: {}) { Text("Luu") }
                WerewolfAccordion(defaultValue: "a") {
                    WerewolfAccordionItem(value: "a", title: "Cau hoi") { Text("Tra loi") }
                }
                WerewolfDatePicker(sheetTitle: "Ngay bat dau", value: date, onValueChange: { date = $0 })
                WerewolfPagination(page: page, pageCount: 5, onPageChange: { page = $0 })
                WerewolfToggle(defaultPressed: false, label: Text("Dam"))
                WerewolfSheet(isPresented: $open, title: "Tuy chon") { Text("Noi dung") }
            }
            .werewolfStrings(vi)
        }
    }
}
`);
  sources.push(usage);

  const result = spawnSync('xcrun', ['swiftc', '-typecheck', '-sdk', sdk.stdout.trim(), '-target', 'arm64-apple-ios16.0-simulator', ...sources], { encoding: 'utf8' });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
});

test('WerewolfChart and WerewolfPlot divide normalized shares (0..100) by 100 before formatPercent', () => {
  const chartCode = emittedByName.get('chart').content;
  assert.match(chartCode, /WerewolfChartFormatting\.formatPercent\(\(shares\[index\] \?\? 0\) \/ 100\.0, locale: locale\)/);

  const plotCode = runtimeByName.get('WerewolfPlot.swift');
  assert.match(plotCode, /value: formatPercent\(share \/ 100\.0, locale: locale\)/);
});
