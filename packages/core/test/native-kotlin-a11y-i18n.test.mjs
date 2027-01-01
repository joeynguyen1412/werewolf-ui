import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { nativeSpecs } from '../../../scripts/native-components.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { resolveSpec } from '../src/native/resolve.mjs';

const TEST_VERSION = '0.0.0-test';
const catalog = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const runtimeDir = new URL('../src/native/runtime/android/', import.meta.url);

const emittedByName = new Map();
for (const spec of nativeSpecs()) {
  const ir = resolveSpec(spec, { bindingProperties: catalog.bindingProperties, tokens: catalog.tokens });
  emittedByName.set(spec.name, emitKotlin(ir, { version: TEST_VERSION }).content);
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

test('WerewolfStrings runtime defines every locked key with its English default and exposes LocalWerewolfStrings', async () => {
  const code = await fs.readFile(new URL('WerewolfStrings.kt', runtimeDir), 'utf8');
  assert.ok(code.startsWith('// Werewolf native runtime. Hand-written, independent of the seed.'));
  assert.match(code, /@Immutable\ndata class WerewolfStrings\(/);
  assert.match(code, /val LocalWerewolfStrings = staticCompositionLocalOf \{ WerewolfStrings\(\) \}/);
  assert.ok(!code.includes('\u2014'), 'no em dash');
  assert.ok(code.endsWith('\n') && !code.endsWith('\n\n'));

  const parsed = {};
  for (const match of code.matchAll(/^    val (\w+): String = "([^"]*)",$/gm)) {
    parsed[match[1]] = match[2];
  }
  assert.deepEqual(parsed, EXPECTED_STRINGS);
});

test('WerewolfTheme wires optional strings parameter into LocalWerewolfStrings', async () => {
  const theme = await fs.readFile(new URL('WerewolfTheme.kt', runtimeDir), 'utf8');
  assert.match(theme, /strings: WerewolfStrings = LocalWerewolfStrings\.current,/);
  assert.match(theme, /LocalWerewolfStrings provides strings,/);
});

test('emitted text-bearing controls use minimum height instead of fixed height so scaled text does not clip', () => {
  const minHeightControls = [
    ['button', /(?:\.|Modifier\.)heightIn\(min = rootHeight\)/, /\.height\(rootHeight\)/],
    ['badge', /\.heightIn\(min = rootHeight\)/, /\.height\(rootHeight\)/],
    ['token', /\.heightIn\(min = rootHeight\)/, /\.height\(rootHeight\)/],
    ['kbd', /\.heightIn\(min = rootHeight\)/, /\.height\(rootHeight\)/],
    ['input', /\.heightIn\(min = groupHeight\)/, /\.height\(groupHeight\)/],
    ['select', /\.heightIn\(min = triggerHeight\)/, /\.height\(triggerHeight\)/],
    ['combobox', /\.heightIn\(min = groupHeight\)/, /\.height\(groupHeight\)/],
    ['date-picker', /\.heightIn\(min = rootHeight\)/, /\.height\(rootHeight\)/],
    ['time-picker', /\.heightIn\(min = rootHeight\)/, /\.height\(rootHeight\)/],
    ['toggle', /\.heightIn\(min = rootHeight\)/, /\.height\(rootHeight\)/],
    ['toggle-group', /\.heightIn\(min = rootHeight\)/, /\.height\(rootHeight\)/],
    ['tabs', /\.heightIn\(min = triggerHeight\)/, /\.height\(triggerHeight\)/],
    ['tabs', /\.heightIn\(min = listHeight\)/, /\.height\(listHeight\)/],
    ['counter', /\.heightIn\(min = rootHeight\)/, /\.height\(rootHeight\)/],
    ['number-input', /\.heightIn\(min = rootHeight\)/, /\.height\(rootHeight\)/],
    ['message-bubble', /\.heightIn\(min = t\.sizeInlineMd\)/, /\.height\(t\.sizeInlineMd\)/],
    ['otp-input', /\.defaultMinSize\(minWidth = slotWidth, minHeight = slotHeight\)/, /\.size\(width = slotWidth, height = slotHeight\)/],
  ];

  for (const [name, requiredPattern, forbiddenPattern] of minHeightControls) {
    const code = emittedByName.get(name);
    assert.ok(code, `missing emitted source for ${name}`);
    assert.match(code, requiredPattern, `${name} should use minimum height`);
    assert.doesNotMatch(code, forbiddenPattern, `${name} must not clamp text container height`);
  }

  assert.match(emittedByName.get('input'), /\.heightIn\(min = groupHeight\)\n\s+\.height\(IntrinsicSize\.Min\)/);
  assert.match(emittedByName.get('number-input'), /\.heightIn\(min = rootHeight\)\n\s+\.height\(IntrinsicSize\.Min\)/);
  assert.match(emittedByName.get('button'), /if \(iconOnly \|\| variant == WerewolfButtonVariant\.Link\) Modifier else Modifier\.werewolfVerticalControlPadding\(\)/);
});

test('pure geometric shapes preserve fixed dimensions', () => {
  assert.match(emittedByName.get('switch'), /\.height\(rootHeight\)/);
  assert.match(emittedByName.get('switch'), /\.height\(thumbHeight\)/);
  assert.match(emittedByName.get('checkbox'), /\.height\(rootHeight\)/);
  assert.match(emittedByName.get('radio-group'), /\.height\(itemHeight\)/);
  assert.match(emittedByName.get('radio-group'), /\.height\(indicatorHeight\)/);
  assert.match(emittedByName.get('spinner'), /\.height\(rootHeight\)/);
  assert.match(emittedByName.get('avatar'), /\.height\(rootHeight\)/);
  assert.match(emittedByName.get('separator'), /\.height\(rootBorderTopWidth\)/);
  assert.match(emittedByName.get('skeleton'), /Modifier\.height\(rootHeight\)/);
});

test('runtime text controls allow font scaling without fixed height clipping', async () => {
  const pagination = await fs.readFile(new URL('WerewolfPaginationRuntime.kt', runtimeDir), 'utf8');
  assert.doesNotMatch(pagination, /\.height\(/);
  assert.match(pagination, /\.defaultMinSize\(minWidth = t\.sizeElementSm, minHeight = t\.sizeElementSm\)/);

  const colorPicker = await fs.readFile(new URL('WerewolfColorPickerRuntime.kt', runtimeDir), 'utf8');
  assert.match(colorPicker, /\.heightIn\(min = t\.sizeElementMd\)/);
  assert.doesNotMatch(colorPicker, /\.height\(t\.sizeElementMd\)/);

  const emojiPicker = await fs.readFile(new URL('WerewolfEmojiPickerRuntime.kt', runtimeDir), 'utf8');
  assert.match(emojiPicker, /\.heightIn\(min = t\.sizeElementMd\)/);
  assert.doesNotMatch(emojiPicker, /\.height\(t\.sizeElementSm\)/);
  assert.doesNotMatch(emojiPicker, /\.height\(t\.sizeElementMd\)/);

  const timeColumns = await fs.readFile(new URL('WerewolfTimeColumns.kt', runtimeDir), 'utf8');
  assert.match(timeColumns, /theme\.lineHeightMd\.toDp\(\)/);
});

test('generated Kotlin components contain zero hardcoded English UI or accessibility strings', () => {
  const violations = [];
  for (const [name, code] of emittedByName.entries()) {
    const lines = code.split('\n');
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (/^\s*(import |package |\/\/)/.test(line)) continue;
      if (/^\s*label = "[a-zA-Z0-9_-]+",?$/.test(line)) continue;
      if (/fontFeatureSettings = "tnum"/.test(line)) continue;
      if (/defaultCountry: String = "[A-Z]{2}"/.test(line)) continue;
      // A compiler warning name, not text a person reads.
      if (/@Suppress\("[A-Z_]+"\)/.test(line)) continue;
      if (/\.replace\("\{[^}]+\}"/.test(line)) continue;
      if (/mime\.|extension ==|setOf\("zip"|"txt"/.test(line)) continue;
      const matches = [...line.matchAll(/"([^"\\]*(?:\\.[^"\\]*)*)"/g)];
      for (const m of matches) {
        const value = m[1];
        const withoutInterpolations = value.replace(/\\./g, '').replace(/\$\{[^}]+\}|\$\w+/g, '');
        if (/[A-Za-z]/.test(withoutInterpolations)) {
          violations.push(`${name}:${i + 1}: ${line.trim()}`);
          break;
        }
      }
    }
  }
  assert.deepEqual(violations, []);
});

test('LocalWerewolfStrings.current is never read directly inside non-composable semantics blocks', () => {
  const violations = [];
  for (const [name, code] of emittedByName.entries()) {
    for (const match of code.matchAll(/\.semantics(?:\([^)]*\))?\s*\{[^}]*\}/g)) {
      if (match[0].includes('LocalWerewolfStrings.current')) {
        violations.push(`${name}: ${match[0]}`);
      }
    }
  }
  assert.deepEqual(violations, []);
});

test('Android runtime files use LocalWerewolfStrings or WerewolfStrings instead of hardcoded UI strings', async () => {
  const skip = new Set(['WerewolfStrings.kt', 'WerewolfEmojiData.kt', 'WerewolfIcons.kt', 'WerewolfFonts.kt']);
  const files = (await fs.readdir(runtimeDir)).filter((f) => f.endsWith('.kt') && !skip.has(f)).sort();
  const forbiddenPhrases = [
    '"Show the full path"',
    '"Go to the Previous Month"',
    '"Go to the Next Month"',
    '"Context menu"',
    '"Menu"',
    '"Close"',
    '"Dismiss"',
    '"Clear"',
    '"Move up"',
    '"Move down"',
    '"No rating yet"',
    '"Next row"',
    '"Previous row"',
    '"First row"',
    '"Last row"',
    '"No data"',
    '"Jump to latest"',
    '"Message actions"',
    '"No emoji found"',
    '"line chart"',
    '"area chart"',
    '"bar chart"',
    '"sparkline"',
    '"composition chart"',
    '"donut chart"',
  ];

  const violations = [];
  for (const file of files) {
    const code = await fs.readFile(new URL(file, runtimeDir), 'utf8');
    for (const phrase of forbiddenPhrases) {
      if (code.includes(phrase)) violations.push(`${file} still contains ${phrase}`);
    }
  }
  assert.deepEqual(violations, []);
});

test('no generated Compose component or runtime file combines clickable/toggleable/selectable with redundant focusable', async () => {
  const interactivePatterns = /\.(clickable|toggleable|triStateToggleable|selectable)\(|then\(rowInteraction\)/;

  const checkSource = (label, code) => {
    const blocks = code.split(/\n(?=\s*(?:Box|Row|Column|Surface|LazyColumn)\()/);
    for (const block of blocks) {
      const modMatch = block.match(/modifier\s*=\s*[\s\S]*?(?=\n\s*(?:horizontal|vertical|contentAlignment|content\s*=|\)\s*\{))/);
      if (!modMatch) continue;
      const chain = modMatch[0];
      if (interactivePatterns.test(chain) && /\.focusable\(/.test(chain)) {
        assert.fail(`${label} combines interactive modifier with redundant .focusable():\n${chain}`);
      }
    }
  };

  for (const [name, code] of emittedByName.entries()) {
    checkSource(`generated:${name}`, code);
  }

  for (const interactiveComponent of [
    'button', 'link', 'bottom-nav', 'accordion', 'checkbox', 'switch',
    'radio-group', 'tabs', 'toggle', 'toggle-group', 'select', 'combobox',
    'date-picker', 'time-picker', 'list', 'number-input',
  ]) {
    const code = emittedByName.get(interactiveComponent);
    assert.doesNotMatch(code, /import androidx\.compose\.foundation\.focusable/, `${interactiveComponent} should not import focusable`);
    assert.doesNotMatch(code, /\.focusable\(/, `${interactiveComponent} should not emit .focusable()`);
  }

  const runtimeFiles = (await fs.readdir(runtimeDir)).filter((f) => f.endsWith('.kt')).sort();
  for (const file of runtimeFiles) {
    const code = await fs.readFile(new URL(file, runtimeDir), 'utf8');
    checkSource(`runtime:${file}`, code);
  }

  const sliderRuntime = await fs.readFile(new URL('WerewolfSliderRuntime.kt', runtimeDir), 'utf8');
  assert.match(sliderRuntime, /\.focusable\(enabled\)/, 'slider keeps explicit focusable since it uses pointerInput');
});

test('WerewolfTabs renders list() directly inside Row without an inner Box and WerewolfPlot divides normalized shares by 100', async () => {
  const tabs = emittedByName.get('tabs');
  assert.match(tabs, /verticalAlignment = Alignment\.CenterVertically,\n\s+\) \{\n\s+list\(\)\n\s+\}/);
  assert.doesNotMatch(tabs, /Box\([\s\S]*?list\(\)/);

  const plot = await fs.readFile(new URL('WerewolfPlot.kt', runtimeDir), 'utf8');
  assert.match(plot, /formatPercent\(\(shares\.getOrNull\(index\) \?: 0\.0\) \/ 100\.0, locale\)/);
  assert.match(plot, /formatPercent\(share \/ 100\.0, locale\)/);
});
