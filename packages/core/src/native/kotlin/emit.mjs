import { emit as emitExpr } from '../expr.mjs';
import { ariaRoles } from '../mapping/a11y.mjs';
import { behaviorWarnings, clearOf, colorOf, discloseOf, markOf, navigateOf, pageOf, paginateOf, presentOf, pulseOf, rangeOf, rateOf, recordsOf, runtimeOwned, revealOf, sortOf, tipOf, toggleOf, tokenizeOf, withStateBooleans } from '../mapping/behaviors.mjs';
import { withoutPressStates } from '../mapping/press.mjs';
import { joinsButtonGroup } from '../mapping/group.mjs';
import { stackOf } from '../mapping/stack.mjs';
import { clusterOf } from '../mapping/cluster.mjs';
import { cellsOf } from '../mapping/cells.mjs';
import { hideOf, plotOf } from '../mapping/plot.mjs';
import { orderedWords, whenName, whenParts } from '../mapping/when.mjs';
import { splitStep, stepOf } from '../mapping/step.mjs';
import { kotlinEnumCase, kotlinProp, nativeObjectType, publicType, tokenReference } from '../mapping/naming.mjs';
import { roles } from '../mapping/roles.mjs';
import { datePickerOf, fillProps, itemsOf, pickerOf, selectOf, slideParts, splitDatePicker, splitDisclose, splitItems, splitPicker, splitSelect, splitStaticItems, splitTimePicker, wheelOf } from '../mapping/select.mjs';
import { indent, kotlinFile, marker } from './format.mjs';

const STRING_KEYS = {
  Busy: 'busy',
  Loading: 'loading',
  Close: 'close',
  Dismiss: 'dismiss',
  'Resize sheet': 'sheetHandle',
  Clear: 'clear',
  Done: 'done',
  'Not done': 'notDone',
  Required: 'required',
  Optional: 'optional',
  Previous: 'previous',
  Next: 'next',
  Retry: 'retry',
  Send: 'send',
  Stop: 'stop',
  Decrease: 'decrease',
  Increase: 'increase',
  Menu: 'menu',
  'Context menu': 'contextMenu',
  Expanded: 'expanded',
  Collapsed: 'collapsed',
  Pressed: 'pressed',
  checked: 'checked',
  unchecked: 'unchecked',
  mixed: 'mixed',
  selected: 'selected',
  'not selected': 'notSelected',
  On: 'on',
  Off: 'off',
  Main: 'bottomNav',
  Breadcrumb: 'breadcrumb',
  'Show the full path': 'showFullPath',
  Pagination: 'pagination',
  'Show password': 'showPassword',
  'Copy code': 'copyCode',
  'Remove {name}': 'removeAttachment',
  'Uploading {name}': 'uploadingItem',
  'Pick a date': 'pickDate',
  'start of range': 'rangeStart',
  'end of range': 'rangeEnd',
  'Pick a time': 'pickTime',
  Hours: 'hours',
  Minutes: 'minutes',
  'Saturation and brightness': 'colorArea',
  Hue: 'colorHue',
  Hex: 'colorHex',
  'Increased by': 'trendUp',
  'Decreased by': 'trendDown',
  'No change': 'trendFlat',
  'Not reached': 'stepUpcoming',
  'Current step': 'stepCurrent',
  Completed: 'stepCompleted',
  'Has an error': 'stepError',
  'Go back to this step': 'stepGoBack',
  done: 'timelineSuccess',
  'needs attention': 'timelineWarning',
  failed: 'timelineDanger',
  'in progress': 'timelineInfo',
  'Replying to': 'replyingTo',
  'Cancel reply': 'cancelReply',
  'Jump to latest': 'jumpToLatest',
  Unread: 'unread',
  Typing: 'typing',
};

function localizedString(text, use) {
  const key = STRING_KEYS[text];
  if (!key) return JSON.stringify(text);
  use('dev.werewolfui.runtime.LocalWerewolfStrings');
  return `LocalWerewolfStrings.current.${key}`;
}

const TYPES = {
  'background-color': 'Color',
  'border-color': 'Color',
  'border-inline-end-width': 'Dp',
  'border-inline-start-width': 'Dp',
  'border-radius': 'Dp',
  'border-top-radius': 'Dp',
  'border-top-width': 'Dp',
  'border-bottom-width': 'Dp',
  'border-width': 'Dp',
  color: 'Color',
  'filter-blur': 'Dp',
  'font-family': 'String',
  'font-size': 'TextUnit',
  'font-weight': 'Float',
  gap: 'Dp',
  'column-gap': 'Dp',
  height: 'Dp',
  'line-height': 'TextUnit',
  'margin-bottom': 'Dp',
  'max-width': 'Dp',
  'min-height': 'Dp',
  'min-width': 'Dp',
  'offset-inline-start': 'Dp',
  opacity: 'Float',
  'outline-color': 'Color',
  'outline-offset': 'Dp',
  'outline-width': 'Dp',
  overlay: 'Color',
  padding: 'Dp',
  'padding-block': 'Dp',
  'padding-bottom': 'Dp',
  'padding-inline': 'Dp',
  'padding-top': 'Dp',
  'ring-color': 'Color',
  'ring-width': 'Dp',
  scale: 'Float',
  stroke: 'Color',
  'box-shadow': 'List<WerewolfShadowLayer>',
  'inset-shadow': 'List<WerewolfShadowLayer>',
  'transition-duration': 'Int',
  'transition-timing-function': 'WerewolfEasing',
  width: 'Dp',
};

const STATE_CONDITIONS = {
  disabled: '!enabled',
  hover: 'hovered',
  pressed: 'pressed',
  'focus-visible': 'focusVisible',
};
// The order a state's value wins in, as the web's variant order has it: pressed (active:) after focus-visible after
// hover, so a focused field keeps its focus border under the pointer.
const STATE_WEIGHT = { disabled: 0, invalid: 1, pressed: 1, 'focus-visible': 2, hover: 3 };
const SUPPORTED_KINDS = new Set(['box', 'text', 'slot', 'shape', 'spinner', 'field', 'spacer', 'divider', 'icon', 'meter', 'calendar']);

const ANY_TOKEN = new Proxy({}, {
  has: () => true,
  get: () => 1,
  getOwnPropertyDescriptor: () => ({ value: 1, enumerable: true, configurable: true, writable: true }),
});

export function emitKotlin(ir, options = {}) {
  return exposeInvalid(emitKotlinFile(ir, options));
}

// A control's invalid state reaches TalkBack as semantics error, as aria-invalid does on the web. Each composable that
// takes `invalid` and does not hand it on to another composable marks the node TalkBack focuses: its text field when it
// has one, otherwise its root, through the modifier it was given.
function exposeInvalid(file) {
  if (!/\binvalid: Boolean\b/.test(file.content)) return file;
  const lines = file.content.split('\n');
  let changed = false;
  for (let start = 0; start < lines.length; start += 1) {
    if (!/^(?:private |internal )?fun Werewolf\w*\(/.test(lines[start])) continue;
    let open = start;
    while (open < lines.length && lines[open] !== ') {') open += 1;
    let end = open + 1;
    while (end < lines.length && lines[end] !== '}') end += 1;
    const params = lines.slice(start, open);
    if (!params.some((line) => /^ {4}invalid: Boolean\b/.test(line))) continue;
    if (!params.some((line) => /^ {4}modifier: Modifier\b/.test(line))) continue;
    const body = lines.slice(open + 1, end);
    if (body.some((line) => /^\s+invalid = /.test(line))) continue;
    const state = body.some((line) => /^\s+val effectiveInvalid = /.test(line)) ? 'effectiveInvalid' : 'invalid';
    const fields = [];
    for (let index = open + 1; index < end; index += 1) {
      if (!/^\s+BasicTextField\($/.test(lines[index])) continue;
      let at = index + 1;
      while (at < end && !/^\s+modifier = Modifier$/.test(lines[at])) at += 1;
      if (at < end) fields.push(at);
    }
    if (fields.length > 0) {
      for (const at of fields.reverse()) {
        const pad = lines[at].match(/^\s*/)[0];
        lines.splice(at + 1, 0, `${pad}    .werewolfInvalid(${state})`);
        end += 1;
      }
    } else {
      lines.splice(open + 1, 0, `    @Suppress("NAME_SHADOWING") val modifier = modifier.werewolfInvalid(${state})`);
      end += 1;
    }
    changed = true;
    start = end;
  }
  if (!changed) return file;
  const importAt = lines.findIndex((line) => line.startsWith('import '));
  const importEnd = lines.findIndex((line, index) => index > importAt && !line.startsWith('import '));
  const imports = new Set(lines.slice(importAt, importEnd));
  imports.add('import dev.werewolfui.runtime.werewolfInvalid');
  lines.splice(importAt, importEnd - importAt, ...[...imports].sort());
  return { ...file, content: lines.join('\n') };
}

function emitKotlinFile(ir, { version } = {}) {
  if (typeof version !== 'string' || version.length === 0) throw new TypeError('emitKotlin needs a version string.');
  if (ir.behavior?.present?.layer === 'menu') return ir.behavior.present.prop ? emitMenu(ir, version) : emitContextMenu(ir, version);
  if (pickerOf(ir)) return emitPicker(ir, version);
  if (datePickerOf(ir)) return emitDatePicker(ir, version);
  if (wheelOf(ir)) return emitTimePicker(ir, version);
  if (selectOf(ir)?.indicator) return emitBar(ir, version);
  if (selectOf(ir)) return emitSelect(ir, version);
  if (discloseOf(ir)) return emitDisclose(ir, version);
  if (recordsOf(ir)) return emitRecords(ir, version);
  if (plotOf(ir).length > 0 && hideOf(ir)) return emitChart(ir, version);
  if (ir.name === 'button-group') return emitButtonGroup(ir, version);
  if (ir.name === 'conversation-list') return emitConversationList(ir, version);
  if (ir.name === 'message-list') return emitMessageList(ir, version);
  if (ir.name === 'collapsible') return emitCollapsible(ir, version);
  if (ir.name === 'copy-button') return emitCopyButton(ir, version);
  if (ir.name === 'tool-call') return emitToolCall(ir, version);
  if (ir.name === 'citation') return emitCitation(ir, version);
  if (ir.name === 'toolbar') return emitToolbar(ir, version);
  if (ir.name === 'logo') return emitLogo(ir, version);
  if (ir.name === 'phone-input') return emitPhoneInput(ir, version);
  const items = itemsOf(ir);
  if (items) {
    if (items.kind === 'checklist') return emitChecklist(ir, version);
    return items.kind === 'static' ? emitStaticItems(ir, version) : emitItems(ir, version);
  }
  if (stepOf(ir) && ir.stepRole === undefined) return emitStep(ir, version);
  if (pageOf(ir)) return emitPage(ir, version);
  if (stackOf(ir)) return emitStack(ir, version);
  if (clusterOf(ir)) return emitCluster(ir, version);
  if (cellsOf(ir)) return emitCells(ir, version);
  if (ir.name === 'attachment-preview') return emitAttachmentPreview(ir, version);
  if (ir.behavior?.code) return emitCode(ir, version);
  if (tipOf(ir)) return emitTip(ir, version);
  if (rangeOf(ir)) return emitRange(ir, version);
  if (rateOf(ir)) return emitRate(ir, version);
  if (colorOf(ir)) return emitColor(ir, version);
  if (tokenizeOf(ir)) return emitTokenize(ir, version);
  if (navigateOf(ir)) return emitNavigate(ir, version);
  if (paginateOf(ir)) return emitPaginate(ir, version);
  if (sortOf(ir)) return emitSort(ir, version);
  if (calendarOf(ir)) return emitCalendar(ir, version);
  if (ir.name === 'message-bubble') return emitMessageBubble(ir, version);
  if (ir.name === 'message-actions') return emitMessageActions(ir, version);
  if (ir.name === 'emoji-picker') return emitEmojiPicker(ir, version);
  if (ir.name === 'composer') return emitComposer(ir, version);
  const warnings = new Set();
  const imports = new Set();
  const use = (name) => imports.add(name);
  const model = buildModel(withoutPressStates(ir), warnings);
  for (const group of model.groups) typeImport(TYPES[group.property], use);
  const lines = [
    ...enumLines(model),
    '',
    ...functionLines(model, use, warnings),
  ];
  if (lines.some((line) => /(?:^|[^\w.])\d+(?:\.\d+)? \*/.test(line))) use('androidx.compose.ui.unit.times');
  return {
    path: `android/${model.typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [...imports],
      body: lines,
    }),
    warnings: [...warnings].sort(),
  };
}

function emitButtonGroup(source, version) {
  const warnings = new Set();
  const imports = new Set();
  const use = (name) => imports.add(name);
  const model = buildModel(withoutPressStates(source), warnings);
  for (const group of model.groups) typeImport(TYPES[group.property], use);
  for (const name of [
    'androidx.compose.runtime.Composable',
    'androidx.compose.runtime.CompositionLocalProvider',
    'androidx.compose.ui.Modifier',
    'androidx.compose.ui.draw.clip',
    'dev.werewolfui.runtime.LocalWerewolf',
    'dev.werewolfui.runtime.LocalWerewolfButtonGroup',
    'dev.werewolfui.runtime.LocalWerewolfFooter',
    'dev.werewolfui.runtime.WerewolfButtonGroupContainer',
    'dev.werewolfui.runtime.WerewolfButtonGroupContext',
    'dev.werewolfui.runtime.WerewolfButtonGroupFocus',
    'dev.werewolfui.runtime.WerewolfGroupButtonSize',
    'dev.werewolfui.runtime.WerewolfGroupButtonVariant',
    'dev.werewolfui.runtime.werewolfCornerShape',
    'dev.werewolfui.runtime.werewolfShadow',
    'dev.werewolfui.runtime.werewolfButtonGroupFocusRing',
    'dev.werewolfui.runtime.werewolfButtonGroupFinish',
    'androidx.compose.runtime.remember',
    'androidx.compose.foundation.background',
    'androidx.compose.foundation.layout.Box',
    'androidx.compose.foundation.layout.fillMaxHeight',
    'androidx.compose.foundation.layout.fillMaxWidth',
    'androidx.compose.foundation.layout.height',
    'androidx.compose.foundation.layout.width',
  ]) use(name);
  const enums = enumLines(model);
  const sizeValues = model.ir.props.size?.values ?? [];
  const variantValues = model.ir.props.variant?.values ?? [];
  const body = [
    ...enums,
    '',
    'private fun WerewolfButtonGroupSize.toGroupSize(): WerewolfGroupButtonSize = when (this) {',
    ...sizeValues.map((v) => {
      const k = kotlinEnumCase(v);
      return `${indent(1)}WerewolfButtonGroupSize.${k} -> WerewolfGroupButtonSize.${k}`;
    }),
    '}',
    '',
    'private fun WerewolfButtonGroupVariant.toGroupVariant(): WerewolfGroupButtonVariant = when (this) {',
    ...variantValues.map((v) => {
      const k = kotlinEnumCase(v);
      return `${indent(1)}WerewolfButtonGroupVariant.${k} -> WerewolfGroupButtonVariant.${k}`;
    }),
    '}',
    '',
    '@Composable',
    'fun WerewolfButtonGroup(',
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}attached: Boolean = true,`,
    `${indent(1)}fullWidth: Boolean = false,`,
    `${indent(1)}orientation: WerewolfButtonGroupOrientation = WerewolfButtonGroupOrientation.Horizontal,`,
    `${indent(1)}size: WerewolfButtonGroupSize = WerewolfButtonGroupSize.Lg,`,
    `${indent(1)}variant: WerewolfButtonGroupVariant = WerewolfButtonGroupVariant.Secondary,`,
    `${indent(1)}children: @Composable () -> Unit,`,
    ') {',
    `${indent(1)}val t = LocalWerewolf.current`,
    ...['root.border-radius', 'root.box-shadow', 'row.gap', 'column.gap'].flatMap((key) => {
      const [part, prop] = key.split('.');
      const g = model.groups.find((c) => c.part === part && c.property === prop);
      return g ? propertyLines(model, g, use).map((line) => `${indent(1)}${line}`) : [];
    }),
    `${indent(1)}val rootShape = werewolfCornerShape(rootBorderRadius)`,
    `${indent(1)}val isVertical = orientation == WerewolfButtonGroupOrientation.Vertical`,
    `${indent(1)}val groupSpacing = if (isVertical) columnGap else rowGap`,
    `${indent(1)}val focus = remember { WerewolfButtonGroupFocus() }`,
    `${indent(1)}val context = WerewolfButtonGroupContext(`,
    `${indent(2)}attached = attached,`,
    `${indent(2)}isVertical = isVertical,`,
    `${indent(2)}fillsWidth = fullWidth || (isVertical && LocalWerewolfFooter.current),`,
    `${indent(2)}size = size.toGroupSize(),`,
    `${indent(2)}variant = variant.toGroupVariant(),`,
    `${indent(2)}focus = focus,`,
    `${indent(1)})`,
    `${indent(1)}val groupModifier = if (attached) {`,
    `${indent(2)}modifier.werewolfShadow(rootBoxShadow, rootShape).werewolfButtonGroupFocusRing(focus, rootBorderRadius).clip(rootShape).werewolfButtonGroupFinish(rootBoxShadow, rootShape, context.variant)`,
    `${indent(1)}} else {`,
    `${indent(2)}modifier`,
    `${indent(1)}}`,
    `${indent(1)}CompositionLocalProvider(LocalWerewolfButtonGroup provides context) {`,
    `${indent(2)}WerewolfButtonGroupContainer(`,
    `${indent(3)}attached = attached,`,
    `${indent(3)}isVertical = isVertical,`,
    `${indent(3)}fullWidth = context.fillsWidth,`,
    `${indent(3)}spacing = groupSpacing,`,
    `${indent(3)}showSeam = attached && (variant == WerewolfButtonGroupVariant.Secondary || variant == WerewolfButtonGroupVariant.DestructiveSoft),`,
    `${indent(3)}variant = context.variant,`,
    `${indent(3)}modifier = groupModifier,`,
    `${indent(3)}content = children,`,
    `${indent(2)})`,
    `${indent(1)}}`,
    '}',
    '',
    '@Composable',
    'fun WerewolfButtonGroupSeparator(modifier: Modifier = Modifier) {',
    `${indent(1)}val t = LocalWerewolf.current`,
    ...['separator.border-color', 'separator.border-inline-start-width'].flatMap((key) => {
      const [part, prop] = key.split('.');
      const g = model.groups.find((c) => c.part === part && c.property === prop);
      return g ? propertyLines(model, g, use).map((line) => `${indent(1)}${line}`) : [];
    }),
    `${indent(1)}val group = LocalWerewolfButtonGroup.current`,
    `${indent(1)}val isVertical = group?.isVertical == true`,
    `${indent(1)}Box(`,
    `${indent(2)}modifier = modifier`,
    `${indent(3)}.then(if (isVertical) Modifier.fillMaxWidth().height(separatorBorderInlineStartWidth) else Modifier.width(separatorBorderInlineStartWidth).fillMaxHeight())`,
    `${indent(3)}.background(separatorBorderColor),`,
    `${indent(1)})`,
    '}',
  ];
  return {
    path: `android/${model.typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [...imports],
      body,
    }),
    warnings: [...warnings].sort(),
  };
}

function emitContextMenu(ir, version) {
  const typeName = publicType(ir.name);
  const imports = [
    'androidx.compose.runtime.Composable',
    'androidx.compose.ui.Modifier',
    'dev.werewolfui.runtime.WerewolfContextMenuHost',
    'dev.werewolfui.runtime.WerewolfMenuSection',
  ];
  const body = [
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}sections: ${nativeObjectType('sections', 'kotlin')},`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}onOpenChange: ((Boolean) -> Unit)? = null,`,
    `${indent(1)}disabled: Boolean = false,`,
    `${indent(1)}haptics: Boolean = true,`,
    `${indent(1)}content: @Composable () -> Unit,`,
    ') {',
    `${indent(1)}WerewolfContextMenuHost(`,
    `${indent(2)}sections = sections,`,
    `${indent(2)}modifier = modifier,`,
    `${indent(2)}onOpenChange = onOpenChange,`,
    `${indent(2)}disabled = disabled,`,
    `${indent(2)}haptics = haptics,`,
    `${indent(2)}content = content,`,
    `${indent(1)})`,
    '}',
  ];
  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body,
    }),
    warnings: [],
  };
}

function emitDatePicker(source, version) {
  const warnings = new Set();
  const imports = new Set();
  const use = (name) => imports.add(name);
  const { trigger } = splitDatePicker(source);
  const triggerModel = buildModel(trigger, warnings);
  for (const entry of triggerModel.groups) typeImport(TYPES[entry.property], use);
  const lines = [
    ...enumLines(triggerModel),
    '',
    ...datePickerLines(triggerModel, source, use),
    '',
    ...functionLines(triggerModel, use, warnings),
  ];
  if (lines.some((line) => /(?:^|[^\w.])\d+(?:\.\d+)? \*/.test(line))) use('androidx.compose.ui.unit.times');
  return {
    path: `android/${publicType(source.name)}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [...imports],
      body: lines,
    }),
    warnings: [...warnings].sort(),
  };
}

function datePickerLines(triggerModel, source, use) {
  for (const name of [
    'androidx.compose.foundation.layout.Arrangement',
    'androidx.compose.foundation.layout.Row',
    'androidx.compose.foundation.layout.fillMaxWidth',
    'androidx.compose.runtime.Composable', 'androidx.compose.runtime.getValue',
    'androidx.compose.runtime.mutableStateOf', 'androidx.compose.runtime.remember', 'androidx.compose.runtime.setValue',
    'androidx.compose.ui.Modifier',
    'dev.werewolfui.runtime.LocalWerewolf',
    'dev.werewolfui.runtime.WerewolfCalendarMath',
    'dev.werewolfui.runtime.LocalWerewolfStrings',
    'dev.werewolfui.runtime.WerewolfDatePickerValue',
    'dev.werewolfui.runtime.WerewolfText',
  ]) use(name);
  const type = publicType(source.name);
  const sizeDefaultMain = kotlinEnumCase(String(source.props.size.default ?? source.props.size.values[0]));
  const modeDefault = kotlinEnumCase(String(source.props.mode?.default ?? 'single'));
  const placeholderDefault = localizedString(String(source.props.placeholder?.default ?? 'Pick a date'), use);
  const startLabelDefault = localizedString(String(source.props.rangeStartLabel?.default ?? 'start of range'), use);
  const endLabelDefault = localizedString(String(source.props.rangeEndLabel?.default ?? 'end of range'), use);
  return [
    '@Composable',
    `fun ${type}(`,
    `${indent(1)}sheetTitle: String,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}mode: WerewolfCalendarMode = WerewolfCalendarMode.${modeDefault},`,
    `${indent(1)}value: WerewolfDatePickerValue? = null,`,
    `${indent(1)}onValueChange: ((WerewolfDatePickerValue?) -> Unit)? = null,`,
    `${indent(1)}minDate: String? = null,`,
    `${indent(1)}maxDate: String? = null,`,
    `${indent(1)}weekStartsOn: Int? = null,`,
    `${indent(1)}placeholder: String = ${placeholderDefault},`,
    `${indent(1)}size: ${type}Size = ${type}Size.${sizeDefaultMain},`,
    `${indent(1)}rangeStartLabel: String = ${startLabelDefault},`,
    `${indent(1)}rangeEndLabel: String = ${endLabelDefault},`,
    `${indent(1)}invalid: Boolean = false,`,
    `${indent(1)}enabled: Boolean = true,`,
    ') {',
    `${indent(1)}val t = LocalWerewolf.current`,
    `${indent(1)}var isOpen by remember { mutableStateOf(false) }`,
    `${indent(1)}var draftValue by remember { mutableStateOf<WerewolfDatePickerValue?>(null) }`,
    `${indent(1)}fun openSheet() {`,
    `${indent(2)}if (!enabled) return`,
    `${indent(2)}draftValue = value`,
    `${indent(2)}isOpen = true`,
    `${indent(1)}}`,
    `${indent(1)}val displayValue = WerewolfCalendarMath.displayText(value)`,
    `${indent(1)}val isCompleteRange = (draftValue as? WerewolfDatePickerValue.Range)?.to != null`,
    `${indent(1)}${triggerModel.typeName}(`,
    `${indent(2)}valueText = displayValue ?: placeholder,`,
    `${indent(2)}onClick = { openSheet() },`,
    `${indent(2)}modifier = modifier,`,
    `${indent(2)}enabled = enabled,`,
    `${indent(2)}invalid = invalid,`,
    `${indent(2)}placeholder = displayValue == null,`,
    `${indent(2)}size = size,`,
    `${indent(1)})`,
    `${indent(1)}WerewolfSheet(`,
    `${indent(2)}open = isOpen && enabled,`,
    `${indent(2)}onOpenChange = { next ->`,
    `${indent(3)}if (next) openSheet() else isOpen = false`,
    `${indent(2)}},`,
    `${indent(2)}title = sheetTitle.ifEmpty { placeholder },`,
    `${indent(2)}size = WerewolfSheetSize.Lg,`,
    `${indent(2)}footer = if (mode == WerewolfCalendarMode.Range) {`,
    `${indent(3)}{`,
    `${indent(4)}Row(`,
    `${indent(5)}modifier = Modifier.fillMaxWidth(),`,
    `${indent(5)}horizontalArrangement = Arrangement.spacedBy(t.spacingSm),`,
    `${indent(4)}) {`,
    `${indent(5)}WerewolfButton(`,
    `${indent(6)}onClick = {`,
    `${indent(7)}draftValue = null`,
    `${indent(7)}onValueChange?.invoke(null)`,
    `${indent(7)}isOpen = false`,
    `${indent(6)}},`,
    `${indent(6)}modifier = Modifier.weight(1f),`,
    `${indent(6)}fullWidth = true,`,
    `${indent(6)}variant = WerewolfButtonVariant.Secondary,`,
    `${indent(5)}) {`,
    `${indent(6)}WerewolfText(LocalWerewolfStrings.current.clear)`,
    `${indent(5)}}`,
    `${indent(5)}WerewolfButton(`,
    `${indent(6)}onClick = {`,
    `${indent(7)}if (isCompleteRange) {`,
    `${indent(8)}onValueChange?.invoke(draftValue)`,
    `${indent(8)}isOpen = false`,
    `${indent(7)}}`,
    `${indent(6)}},`,
    `${indent(6)}modifier = Modifier.weight(1f),`,
    `${indent(6)}enabled = isCompleteRange,`,
    `${indent(6)}fullWidth = true,`,
    `${indent(5)}) {`,
    `${indent(6)}WerewolfText(LocalWerewolfStrings.current.done)`,
    `${indent(5)}}`,
    `${indent(4)}}`,
    `${indent(3)}}`,
    `${indent(2)}} else {`,
    `${indent(3)}null`,
    `${indent(2)}},`,
    `${indent(1)}) {`,
    `${indent(2)}WerewolfCalendar(`,
    `${indent(3)}mode = mode,`,
    `${indent(3)}value = if (mode == WerewolfCalendarMode.Range) draftValue else value,`,
    `${indent(3)}onValueChange = { next ->`,
    `${indent(4)}if (mode == WerewolfCalendarMode.Range) {`,
    `${indent(5)}draftValue = next`,
    `${indent(4)}} else {`,
    `${indent(5)}onValueChange?.invoke(next)`,
    `${indent(5)}if (next != null) isOpen = false`,
    `${indent(4)}}`,
    `${indent(3)}},`,
    `${indent(3)}minDate = minDate,`,
    `${indent(3)}maxDate = maxDate,`,
    `${indent(3)}weekStartsOn = weekStartsOn,`,
    `${indent(3)}rangeStartLabel = rangeStartLabel,`,
    `${indent(3)}rangeEndLabel = rangeEndLabel,`,
    `${indent(2)})`,
    `${indent(1)}}`,
    '}',
  ];
}

function emitTimePicker(source, version) {
  const warnings = new Set();
  const imports = new Set();
  const use = (name) => imports.add(name);
  const { trigger } = splitTimePicker(source);
  const triggerModel = buildModel(trigger, warnings);
  for (const entry of triggerModel.groups) typeImport(TYPES[entry.property], use);
  const lines = [
    ...enumLines(triggerModel),
    '',
    ...timePickerLines(triggerModel, source, use),
    '',
    ...functionLines(triggerModel, use, warnings),
  ];
  if (lines.some((line) => /(?:^|[^\w.])\d+(?:\.\d+)? \*/.test(line))) use('androidx.compose.ui.unit.times');
  return {
    path: `android/${publicType(source.name)}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [...imports],
      body: lines,
    }),
    warnings: [...warnings].sort(),
  };
}

function timePickerLines(triggerModel, source, use) {
  for (const name of [
    'androidx.compose.runtime.Composable', 'androidx.compose.runtime.getValue', 'androidx.compose.runtime.mutableIntStateOf',
    'androidx.compose.runtime.mutableStateOf', 'androidx.compose.runtime.remember', 'androidx.compose.runtime.setValue',
    'androidx.compose.ui.Modifier', 'androidx.compose.ui.platform.LocalContext',
    'dev.werewolfui.runtime.WerewolfText', 'dev.werewolfui.runtime.WerewolfTimeColumns',
    'dev.werewolfui.runtime.LocalWerewolfStrings',
    'dev.werewolfui.runtime.WerewolfTimeMath', 'dev.werewolfui.runtime.WerewolfTimeStep',
  ]) use(name);
  const type = publicType(source.name);
  const sizeDefaultMain = kotlinEnumCase(String(source.props.size.default ?? source.props.size.values[0]));
  const placeholderDefault = localizedString(String(source.props.placeholder?.default ?? 'Pick a time'), use);
  const hourLabelDefault = localizedString(String(source.props.hourLabel?.default ?? 'Hours'), use);
  const minuteLabelDefault = localizedString(String(source.props.minuteLabel?.default ?? 'Minutes'), use);
  return [
    `enum class ${type}MinuteStep {`,
    `${indent(1)}One,`,
    `${indent(1)}Five,`,
    `${indent(1)}Fifteen,`,
    `${indent(1)}Thirty,`,
    '}',
    '',
    `private fun ${type}MinuteStep.toTimeStep(): WerewolfTimeStep = when (this) {`,
    `${indent(1)}${type}MinuteStep.One -> WerewolfTimeStep.One`,
    `${indent(1)}${type}MinuteStep.Five -> WerewolfTimeStep.Five`,
    `${indent(1)}${type}MinuteStep.Fifteen -> WerewolfTimeStep.Fifteen`,
    `${indent(1)}${type}MinuteStep.Thirty -> WerewolfTimeStep.Thirty`,
    '}',
    '',
    '@Composable',
    `fun ${type}(`,
    `${indent(1)}sheetTitle: String,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}value: String? = null,`,
    `${indent(1)}onValueChange: ((String) -> Unit)? = null,`,
    `${indent(1)}minuteStep: ${type}MinuteStep = ${type}MinuteStep.Five,`,
    `${indent(1)}placeholder: String = ${placeholderDefault},`,
    `${indent(1)}size: ${type}Size = ${type}Size.${sizeDefaultMain},`,
    `${indent(1)}hourLabel: String = ${hourLabelDefault},`,
    `${indent(1)}minuteLabel: String = ${minuteLabelDefault},`,
    `${indent(1)}invalid: Boolean = false,`,
    `${indent(1)}enabled: Boolean = true,`,
    ') {',
    `${indent(1)}val context = LocalContext.current`,
    `${indent(1)}var isOpen by remember { mutableStateOf(false) }`,
    `${indent(1)}var draftHour by remember { mutableIntStateOf(0) }`,
    `${indent(1)}var draftMinute by remember { mutableIntStateOf(0) }`,
    `${indent(1)}val step = minuteStep.toTimeStep()`,
    `${indent(1)}fun openSheet() {`,
    `${indent(2)}if (!enabled) return`,
    `${indent(2)}val (h, m) = WerewolfTimeMath.initialDraft(value, step)`,
    `${indent(2)}draftHour = h`,
    `${indent(2)}draftMinute = m`,
    `${indent(2)}isOpen = true`,
    `${indent(1)}}`,
    `${indent(1)}val displayValue = WerewolfTimeMath.displayText(context, value)`,
    `${indent(1)}${triggerModel.typeName}(`,
    `${indent(2)}valueText = displayValue ?: placeholder,`,
    `${indent(2)}onClick = { openSheet() },`,
    `${indent(2)}modifier = modifier,`,
    `${indent(2)}enabled = enabled,`,
    `${indent(2)}invalid = invalid,`,
    `${indent(2)}placeholder = displayValue == null,`,
    `${indent(2)}size = size,`,
    `${indent(1)})`,
    `${indent(1)}WerewolfSheet(`,
    `${indent(2)}open = isOpen && enabled,`,
    `${indent(2)}onOpenChange = { next ->`,
    `${indent(3)}if (next) openSheet() else isOpen = false`,
    `${indent(2)}},`,
    `${indent(2)}title = sheetTitle.ifEmpty { placeholder },`,
    `${indent(2)}size = WerewolfSheetSize.Md,`,
    `${indent(2)}footer = {`,
    `${indent(3)}WerewolfButton(`,
    `${indent(4)}onClick = {`,
    `${indent(5)}onValueChange?.invoke(WerewolfTimeMath.format(draftHour, draftMinute))`,
    `${indent(5)}isOpen = false`,
    `${indent(4)}},`,
    `${indent(4)}fullWidth = true,`,
    `${indent(3)}) {`,
    `${indent(4)}WerewolfText(LocalWerewolfStrings.current.done)`,
    `${indent(3)}}`,
    `${indent(2)}},`,
    `${indent(1)}) {`,
    `${indent(2)}WerewolfTimeColumns(`,
    `${indent(3)}hour = draftHour,`,
    `${indent(3)}minute = draftMinute,`,
    `${indent(3)}minuteStep = step,`,
    `${indent(3)}hourLabel = hourLabel,`,
    `${indent(3)}minuteLabel = minuteLabel,`,
    `${indent(3)}onTimeChange = { h, m ->`,
    `${indent(4)}draftHour = h`,
    `${indent(4)}draftMinute = m`,
    `${indent(3)}},`,
    `${indent(2)})`,
    `${indent(1)}}`,
    '}',
  ];
}

function emitPicker(source, version) {
  const warnings = new Set();
  const imports = new Set();
  const use = (name) => imports.add(name);
  const { trigger, mark } = splitPicker(source);
  const triggerModel = buildModel(trigger, warnings);
  const markModel = buildModel(mark, warnings);
  for (const model of [triggerModel, markModel]) {
    for (const entry of model.groups) typeImport(TYPES[entry.property], use);
  }
  const lines = [
    ...enumLines(triggerModel),
    '',
    ...pickerLines(triggerModel, source, use),
    '',
    ...functionLines(triggerModel, use, warnings),
    '',
    ...functionLines(markModel, use, warnings),
  ];
  if (lines.some((line) => /(?:^|[^\w.])\d+(?:\.\d+)? \*/.test(line))) use('androidx.compose.ui.unit.times');
  return {
    path: `android/${publicType(source.name)}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [...imports],
      body: lines,
    }),
    warnings: [...warnings].sort(),
  };
}

function pickerLines(triggerModel, source, use) {
  const picker = pickerOf(source);
  const searchable = Boolean(picker?.searchable);
  for (const name of [
    'androidx.compose.runtime.Composable', 'androidx.compose.runtime.getValue', 'androidx.compose.runtime.mutableStateOf', 'androidx.compose.runtime.remember',
    'androidx.compose.runtime.setValue', 'androidx.compose.ui.Modifier', 'dev.werewolfui.runtime.WerewolfText',
    ...(searchable ? ['androidx.compose.foundation.layout.Arrangement', 'androidx.compose.foundation.layout.Column', 'androidx.compose.foundation.layout.fillMaxWidth', 'dev.werewolfui.runtime.LocalWerewolf'] : []),
  ]) use(name);
  const type = publicType(source.name);
  const sizes = source.props.sheetSize.values.map(String);
  const sizeType = `${type}SheetSize`;
  const sizeDefault = kotlinEnumCase(String(source.props.sheetSize.default ?? sizes[0]));
  const sizeDefaultMain = kotlinEnumCase(String(source.props.size.default ?? source.props.size.values[0]));
  const listBlock = (sourceVar, pad) => [
    `${indent(pad)}WerewolfList(label = sheetTitle, variant = WerewolfListVariant.Grouped) {`,
    `${indent(pad + 1)}${sourceVar}.forEach { option ->`,
    `${indent(pad + 2)}WerewolfListItem(`,
    `${indent(pad + 3)}title = { WerewolfText(option.label) },`,
    `${indent(pad + 3)}onClick = {`,
    `${indent(pad + 4)}onValueChange(option.value)`,
    `${indent(pad + 4)}setOpen(false)`,
    `${indent(pad + 3)}},`,
    `${indent(pad + 3)}selected = option.value == value,`,
    ...(searchable ? [`${indent(pad + 3)}enabled = !option.disabled,`] : []),
    `${indent(pad + 3)}trailing = if (option.value == value) ({ ${type}Indicator() }) else null,`,
    `${indent(pad + 2)})`,
    `${indent(pad + 1)}}`,
    `${indent(pad)}}`,
  ];
  return [
    `data class ${type}Option(`,
    `${indent(1)}val value: String,`,
    `${indent(1)}val label: String,`,
    ...(searchable ? [`${indent(1)}val disabled: Boolean = false,`] : []),
    ')',
    '',
    `enum class ${sizeType} {`,
    ...sizes.map((value) => `${indent(1)}${kotlinEnumCase(value)},`),
    '}',
    '',
    '@Composable',
    `fun ${type}(`,
    `${indent(1)}options: List<${type}Option>,`,
    `${indent(1)}sheetTitle: String,`,
    ...(searchable ? [`${indent(1)}emptyText: String,`] : []),
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}value: String = "",`,
    `${indent(1)}onValueChange: (String) -> Unit = {},`,
    ...(searchable ? [
      `${indent(1)}query: String? = null,`,
      `${indent(1)}onQueryChange: ((String) -> Unit)? = null,`,
    ] : []),
    `${indent(1)}enabled: Boolean = true,`,
    `${indent(1)}placeholder: String = "",`,
    `${indent(1)}leadingIcon: (@Composable () -> Unit)? = null,`,
    `${indent(1)}invalid: Boolean = false,`,
    `${indent(1)}size: ${type}Size = ${type}Size.${sizeDefaultMain},`,
    `${indent(1)}sheetSize: ${sizeType} = ${sizeType}.${sizeDefault},`,
    `${indent(1)}open: Boolean? = null,`,
    `${indent(1)}defaultOpen: Boolean = false,`,
    `${indent(1)}onOpenChange: ((Boolean) -> Unit)? = null,`,
    ') {',
    ...(searchable ? [`${indent(1)}val t = LocalWerewolf.current`] : []),
    `${indent(1)}var storedOpen by remember { mutableStateOf(defaultOpen) }`,
    ...(searchable ? [
      `${indent(1)}var storedQuery by remember { mutableStateOf("") }`,
      `${indent(1)}val activeQuery = query ?: storedQuery`,
      `${indent(1)}fun setQuery(next: String) {`,
      `${indent(2)}storedQuery = next`,
      `${indent(2)}onQueryChange?.invoke(next)`,
      `${indent(1)}}`,
    ] : []),
    `${indent(1)}val isOpen = (open ?: storedOpen) && enabled`,
    `${indent(1)}fun setOpen(next: Boolean) {`,
    `${indent(2)}if (!enabled && next) return`,
    `${indent(2)}storedOpen = next`,
    ...(searchable ? [`${indent(2)}if (!next) storedQuery = ""`] : []),
    `${indent(2)}onOpenChange?.invoke(next)`,
    `${indent(1)}}`,
    `${indent(1)}val picked = options.firstOrNull { it.value == value }`,
    ...(searchable ? [`${indent(1)}val filteredOptions = if (onQueryChange != null || activeQuery.isEmpty()) options else options.filter { it.label.contains(activeQuery, ignoreCase = true) }`] : []),
    `${indent(1)}${triggerModel.typeName}(`,
    `${indent(2)}valueText = picked?.label ?: placeholder,`,
    `${indent(2)}onClick = { setOpen(true) },`,
    `${indent(2)}modifier = modifier,`,
    `${indent(2)}enabled = enabled,`,
    `${indent(2)}invalid = invalid,`,
    `${indent(2)}placeholder = picked == null,`,
    `${indent(2)}size = size,`,
    `${indent(2)}leadingIcon = leadingIcon,`,
    `${indent(1)})`,
    `${indent(1)}WerewolfSheet(`,
    `${indent(2)}open = isOpen,`,
    `${indent(2)}onOpenChange = { setOpen(it) },`,
    `${indent(2)}title = sheetTitle,`,
    `${indent(2)}size = when (sheetSize) {`,
    ...sizes.map((value) => `${indent(3)}${sizeType}.${kotlinEnumCase(value)} -> WerewolfSheetSize.${kotlinEnumCase(value)}`),
    `${indent(2)}},`,
    `${indent(1)}) {`,
    ...(searchable
      ? [
          `${indent(2)}Column(verticalArrangement = Arrangement.spacedBy(t.spacingMd)) {`,
          `${indent(3)}WerewolfInput(`,
          `${indent(4)}onValueChange = { setQuery(it) },`,
          `${indent(4)}placeholder = placeholder,`,
          `${indent(4)}value = activeQuery,`,
          `${indent(4)}clearable = true,`,
          `${indent(4)}onClear = { setQuery("") },`,
          `${indent(3)})`,
          `${indent(3)}if (filteredOptions.isEmpty()) {`,
          `${indent(4)}WerewolfEmptyState(`,
          `${indent(5)}title = { WerewolfText(emptyText) },`,
          `${indent(5)}modifier = Modifier.fillMaxWidth(),`,
          `${indent(4)})`,
          `${indent(3)}} else {`,
          ...listBlock('filteredOptions', 3),
          `${indent(3)}}`,
          `${indent(2)}}`,
        ]
      : listBlock('options', 2)),
    `${indent(1)}}`,
    '}',
  ];
}

function emitBar(source, version) {
  const warnings = new Set();
  const imports = new Set();
  const use = (name) => imports.add(name);
  const { select, group, item } = splitSelect(source);
  const groupModel = buildModel(group, warnings);
  const itemModel = buildModel(item, warnings);
  for (const model of [groupModel, itemModel]) {
    for (const entry of model.groups) typeImport(TYPES[entry.property], use);
  }
  const dot = barDot(source);
  const lines = [
    ...barContextLines(groupModel, use, dot),
    '',
    ...barGroupLines(groupModel, select, use, dot),
    '',
    ...barItemLines(itemModel, select, use, dot),
  ];
  if (lines.some((line) => /(?:^|[^\w.])\d+(?:\.\d+)? \*/.test(line))) use('androidx.compose.ui.unit.times');
  return {
    path: `android/${groupModel.typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [...imports],
      body: lines,
    }),
    warnings: [...warnings].sort(),
  };
}

// An item dot (something new, no number) named through the bar's dotLabel. A count above zero wins over it.
function barDot(ir) {
  return ir.props?.dot?.type === 'boolean' && ir.props?.dotLabel?.type === 'function';
}

function barContextLines(model, use, dot) {
  use('androidx.compose.runtime.mutableStateMapOf');
  use('androidx.compose.runtime.staticCompositionLocalOf');
  use('androidx.compose.ui.unit.IntRect');
  const name = `${model.typeName}Selection`;
  return [
    `internal class ${name}(`,
    `${indent(1)}val value: String?,`,
    `${indent(1)}val onSelect: (String) -> Unit,`,
    `${indent(1)}val showLabels: Boolean,`,
    `${indent(1)}val countLabel: (String, Int) -> String,`,
    ...(dot ? [`${indent(1)}val dotLabel: (String) -> String,`] : []),
    `${indent(1)}val bounds: MutableMap<String, IntRect>,`,
    `${indent(1)}val destinations: MutableSet<String>,`,
    ')',
    '',
    `internal val ${selectLocal(model)} = staticCompositionLocalOf { ${name}(null, {}, true, { label, _ -> label }, ${dot ? '{ label -> label }, ' : ''}mutableStateMapOf(), mutableSetOf()) }`,
  ];
}

function barGroupLines(model, select, use, dot) {
  for (const name of [
    'androidx.compose.runtime.Composable',
    'androidx.compose.runtime.CompositionLocalProvider',
    'androidx.compose.runtime.SideEffect',
    'androidx.compose.runtime.getValue',
    'androidx.compose.runtime.remember',
    'androidx.compose.runtime.mutableStateMapOf',
    'androidx.compose.ui.Modifier',
    'androidx.compose.ui.Alignment',
    'androidx.compose.ui.draw.drawBehind',
    'androidx.compose.ui.geometry.Size',
    'androidx.compose.ui.graphics.drawOutline',
    'androidx.compose.ui.graphics.drawscope.translate',
    'androidx.compose.ui.semantics.contentDescription',
    'androidx.compose.ui.semantics.semantics',
    'androidx.compose.ui.unit.IntRect',
    'androidx.compose.animation.core.animateFloatAsState',
    'androidx.compose.animation.core.snap',
    'androidx.compose.animation.core.tween',
    'androidx.compose.foundation.layout.Box',
    'androidx.compose.foundation.layout.Arrangement',
    'androidx.compose.foundation.layout.Row',
    'androidx.compose.foundation.layout.RowScope',
    'androidx.compose.foundation.layout.fillMaxWidth',
    'androidx.compose.foundation.layout.padding',
    'androidx.compose.foundation.layout.widthIn',
    'androidx.compose.foundation.selection.selectableGroup',
    'androidx.compose.runtime.mutableStateOf',
    'androidx.compose.runtime.setValue',
    'dev.werewolfui.runtime.LocalWerewolf',
    'dev.werewolfui.runtime.rememberReduceMotion',
    'dev.werewolfui.runtime.toCubicBezierEasing',
    'dev.werewolfui.runtime.werewolfBarInsets',
    'dev.werewolfui.runtime.werewolfBarWidth',
    'dev.werewolfui.runtime.werewolfGlass',
    'dev.werewolfui.runtime.werewolfReportBottomInset',
    'dev.werewolfui.runtime.werewolfRequireBarItems',
  ]) use(name);
  const hasListShadow = model.groups.some((entry) => entry.part === 'list' && entry.property === 'box-shadow');
  if (hasListShadow) {
    use('dev.werewolfui.runtime.werewolfShadow');
    use('dev.werewolfui.runtime.werewolfInsetShadow');
  }
  const indicatorFill = model.groups.some((entry) => entry.part === 'indicator' && entry.property === 'background-color')
    ? 'indicatorBackgroundColor'
    : model.groups.some((entry) => entry.part === 'indicator' && entry.property === 'overlay')
      ? 'indicatorOverlay'
      : 'Color.Transparent';
  const body = ['val t = LocalWerewolf.current', 'val reduced = rememberReduceMotion()', 'val bounds = remember { mutableStateMapOf<String, IntRect>() }', 'val destinations = remember { mutableSetOf<String>() }'];
  for (const entry of model.groups) body.push(...propertyLines(model, entry, use));
  body.push(...shapeLines(model, use));
  const hasListPaddingInline = model.groups.some((entry) => entry.part === 'list' && entry.property === 'padding-inline');
  const hasListPaddingBlock = model.groups.some((entry) => entry.part === 'list' && entry.property === 'padding-block');
  const listPaddingLine = hasListPaddingInline && hasListPaddingBlock
    ? `${indent(4)}.padding(horizontal = listPaddingInline, vertical = listPaddingBlock)`
    : `${indent(4)}.padding(listPadding)`;
  const drawIndicator = hasListPaddingInline && hasListPaddingBlock
    ? [
        `${indent(6)}val overhangPx = (listPaddingInline.toPx() - listPaddingBlock.toPx()).coerceAtLeast(0f)`,
        `${indent(6)}val outline = indicatorShape.createOutline(Size(indicatorWidth + overhangPx + overhangPx, indicatorBounds.height.toFloat()), layoutDirection, this)`,
        `${indent(6)}translate(left = indicatorX - overhangPx, top = indicatorBounds.top.toFloat()) {`,
      ]
    : [
        `${indent(6)}val outline = indicatorShape.createOutline(Size(indicatorWidth, indicatorBounds.height.toFloat()), layoutDirection, this)`,
        `${indent(6)}translate(left = indicatorX, top = indicatorBounds.top.toFloat()) {`,
      ];
  const spec = 'if (reduced || !placed) snap() else tween(durationMillis = indicatorTransitionDuration, easing = indicatorTransitionTimingFunction.toCubicBezierEasing())';
  body.push(
    `val indicatorBounds = ${select.prop}?.let { bounds[it] }`,
    'var placed by remember { mutableStateOf(false) }',
    'val targetX = (indicatorBounds?.left ?: 0).toFloat()',
    'val targetWidth = (indicatorBounds?.width ?: 0).toFloat()',
    'val animatedX by animateFloatAsState(',
    `${indent(1)}targetValue = targetX,`,
    `${indent(1)}animationSpec = ${spec},`,
    `${indent(1)}label = "indicatorX",`,
    ')',
    'val animatedWidth by animateFloatAsState(',
    `${indent(1)}targetValue = targetWidth,`,
    `${indent(1)}animationSpec = ${spec},`,
    `${indent(1)}label = "indicatorWidth",`,
    ')',
    'val indicatorX = if (placed) animatedX else targetX',
    'val indicatorWidth = if (placed) animatedWidth else targetWidth',
    'SideEffect { if (indicatorBounds != null) placed = true }',
    `CompositionLocalProvider(${selectLocal(model)} provides ${model.typeName}Selection(${select.prop}, ${select.event}, showLabels, countLabel, ${dot ? 'dotLabel, ' : ''}bounds, destinations)) {`,
    `${indent(1)}Box(`,
    `${indent(2)}modifier = modifier.fillMaxWidth().werewolfBarInsets(),`,
    `${indent(2)}contentAlignment = Alignment.BottomCenter,`,
    `${indent(1)}) {`,
    `${indent(2)}Row(`,
    `${indent(3)}modifier = Modifier`,
    `${indent(4)}.padding(bottom = listMarginBottom)`,
    `${indent(4)}.werewolfReportBottomInset(listMarginBottom)`,
    `${indent(4)}.werewolfBarWidth()`,
    ...(hasListShadow ? [`${indent(4)}.werewolfShadow(listBoxShadow, listShape)`] : []),
    `${indent(4)}.werewolfGlass(listShape, listBackgroundColor)`,
    ...(hasListShadow ? [`${indent(4)}.werewolfInsetShadow(listBoxShadow, listShape)`] : []),
    `${indent(4)}.selectableGroup()`,
    `${indent(4)}.semantics { contentDescription = label }`,
    listPaddingLine,
    `${indent(4)}.drawBehind {`,
    `${indent(5)}if (indicatorBounds != null) {`,
    ...drawIndicator,
    `${indent(7)}drawOutline(outline, ${indicatorFill})`,
    `${indent(6)}}`,
    `${indent(5)}}`,
    `${indent(4)}},`,
    `${indent(3)}horizontalArrangement = Arrangement.spacedBy(listGap, Alignment.CenterHorizontally),`,
    `${indent(3)}verticalAlignment = Alignment.CenterVertically,`,
    `${indent(2)}) {`,
    `${indent(3)}children()`,
    `${indent(2)}}`,
    `${indent(1)}}`,
    `${indent(1)}SideEffect { werewolfRequireBarItems(destinations.size) }`,
    '}',
  );
  use('dev.werewolfui.runtime.LocalWerewolfStrings');
  return [
    '@Composable',
    `fun ${model.typeName}(`,
    `${indent(1)}${select.prop}: String?,`,
    `${indent(1)}${select.event}: (String) -> Unit,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}label: String = LocalWerewolfStrings.current.bottomNav,`,
    `${indent(1)}showLabels: Boolean = true,`,
    `${indent(1)}countLabel: (String, Int) -> String = LocalWerewolfStrings.current.let { strings -> { itemLabel, count -> strings.bottomNavCount.replace("{label}", itemLabel).replace("{count}", count.toString()) } },`,
    ...(dot ? [`${indent(1)}dotLabel: (String) -> String = LocalWerewolfStrings.current.let { strings -> { itemLabel -> strings.bottomNavDot.replace("{label}", itemLabel) } },`] : []),
    `${indent(1)}children: @Composable RowScope.() -> Unit,`,
    ') {',
    ...body.map((line) => `${indent(1)}${line}`),
    '}',
  ];
}

function barItemLines(model, select, use, dot) {
  for (const name of [
    'androidx.compose.runtime.Composable',
    'androidx.compose.runtime.CompositionLocalProvider',
    'androidx.compose.runtime.DisposableEffect',
    'androidx.compose.runtime.getValue',
    'androidx.compose.runtime.remember',
    'androidx.compose.ui.Modifier',
    'androidx.compose.ui.Alignment',
    'androidx.compose.ui.graphics.Color',
    'androidx.compose.ui.layout.onGloballyPositioned',
    'androidx.compose.ui.layout.positionInParent',
    'androidx.compose.ui.semantics.Role',
    'androidx.compose.ui.semantics.clearAndSetSemantics',
    'androidx.compose.ui.semantics.contentDescription',
    'androidx.compose.ui.semantics.semantics',
    'androidx.compose.ui.text.TextStyle',
    'androidx.compose.ui.unit.IntRect',
    'androidx.compose.ui.unit.round',
    'androidx.compose.foundation.background',
    'androidx.compose.foundation.hoverable',
    'androidx.compose.foundation.interaction.MutableInteractionSource',
    'androidx.compose.foundation.interaction.collectIsFocusedAsState',
    'androidx.compose.foundation.interaction.collectIsHoveredAsState',
    'androidx.compose.foundation.interaction.collectIsPressedAsState',
    'androidx.compose.foundation.layout.Arrangement',
    'androidx.compose.foundation.layout.Box',
    'androidx.compose.foundation.layout.Column',
    'androidx.compose.foundation.layout.RowScope',
    'androidx.compose.foundation.layout.heightIn',
    'androidx.compose.foundation.layout.offset',
    'androidx.compose.foundation.layout.padding',
    'androidx.compose.foundation.selection.selectable',
    'androidx.compose.foundation.text.BasicText',
    'dev.werewolfui.runtime.LocalWerewolf',
    'dev.werewolfui.runtime.LocalWerewolfContentColor',
    'dev.werewolfui.runtime.LocalWerewolfFonts',
    'dev.werewolfui.runtime.WerewolfFontRole',
    'dev.werewolfui.runtime.werewolfFocusRing',
    'dev.werewolfui.runtime.werewolfFontWeight',
    'dev.werewolfui.runtime.werewolfHitArea',
    'dev.werewolfui.runtime.werewolfHungAt',
    'dev.werewolfui.runtime.werewolfIconFrame',
    'dev.werewolfui.runtime.werewolfOverlay',
    'dev.werewolfui.runtime.werewolfPressScale',
  ]) use(name);
  if (dot) use('androidx.compose.foundation.layout.size');
  const key = select.itemProp;
  const body = [
    'val t = LocalWerewolf.current',
    `val navigation = ${selectLocal({ typeName: publicType(model.ir.selectBase) })}.current`,
    `val selected = navigation.value == ${key}`,
    'val interactionSource = remember { MutableInteractionSource() }',
    'val pressed by interactionSource.collectIsPressedAsState()',
    'val hovered by interactionSource.collectIsHoveredAsState()',
    'val focusVisible by interactionSource.collectIsFocusedAsState()',
  ];
  for (const entry of model.groups) body.push(...propertyLines(model, entry, use));
  body.push(...shapeLines(model, use));
  const family = fontFamilyExpression(model, 'label');
  const labelStyle = (color) => `TextStyle(color = ${color}, fontFamily = ${family}, fontSize = labelFontSize, fontWeight = werewolfFontWeight(labelFontWeight))`;
  body.push(
    dot ? 'val accessibleName = if (count > 0) navigation.countLabel(label, count) else if (dot) navigation.dotLabel(label) else label' : 'val accessibleName = if (count > 0) navigation.countLabel(label, count) else label',
    `DisposableEffect(${key}) {`,
    `${indent(1)}navigation.destinations.add(${key})`,
    `${indent(1)}onDispose { navigation.destinations.remove(${key}) }`,
    '}',
    'Column(',
    `${indent(1)}modifier = modifier`,
    `${indent(2)}.weight(1f)`,
    `${indent(2)}.onGloballyPositioned { coordinates -> navigation.bounds[${key}] = IntRect(coordinates.positionInParent().round(), coordinates.size) }`,
    `${indent(2)}.werewolfHitArea()`,
    `${indent(2)}.heightIn(min = itemMinHeight)`,
    `${indent(2)}.selectable(`,
    `${indent(3)}selected = selected,`,
    `${indent(3)}interactionSource = interactionSource,`,
    `${indent(3)}indication = null,`,
    `${indent(3)}role = Role.Tab,`,
    `${indent(3)}onClick = { navigation.onSelect(${key}) },`,
    `${indent(2)})`,
    `${indent(2)}.hoverable(interactionSource = interactionSource)`,
    `${indent(2)}.semantics { contentDescription = accessibleName }`,
    `${indent(2)}.werewolfPressScale(itemScale != null)`,
    `${indent(2)}.werewolfFocusRing(itemOutlineColor != null, itemShape)`,
    `${indent(2)}.padding(horizontal = itemPaddingInline, vertical = itemPaddingBlock),`,
    `${indent(1)}verticalArrangement = Arrangement.spacedBy(itemGap, Alignment.CenterVertically),`,
    `${indent(1)}horizontalAlignment = Alignment.CenterHorizontally,`,
    ') {',
    `${indent(1)}Box(contentAlignment = Alignment.TopEnd) {`,
    `${indent(2)}CompositionLocalProvider(LocalWerewolfContentColor provides iconColor) {`,
    `${indent(3)}Box(modifier = Modifier.werewolfIconFrame().clearAndSetSemantics {}, contentAlignment = Alignment.Center) {`,
    `${indent(4)}if (selected) activeIcon() else icon()`,
    `${indent(3)}}`,
    `${indent(2)}}`,
    `${indent(2)}if (count > 0) {`,
    `${indent(3)}Box(`,
    `${indent(4)}modifier = Modifier`,
    `${indent(5)}.align(Alignment.TopStart)`,
    `${indent(5)}.werewolfHungAt(start = t.spacingXs * 3, top = -t.spacingXs * 2)`,
    `${indent(5)}.widthIn(min = badgeMinWidth)`,
    `${indent(5)}.heightIn(min = badgeMinHeight)`,
    `${indent(5)}.background(badgeBackgroundColor, badgeShape)`,
    `${indent(5)}.padding(horizontal = badgePaddingInline)`,
    `${indent(5)}.clearAndSetSemantics {},`,
    `${indent(4)}contentAlignment = Alignment.Center,`,
    `${indent(3)}) {`,
    `${indent(4)}BasicText(`,
    `${indent(5)}text = count.toString(),`,
    `${indent(5)}style = ${labelStyle('badgeColor')},`,
    `${indent(4)})`,
    `${indent(3)}}`,
    ...(dot ? [
      `${indent(2)}} else if (dot) {`,
      `${indent(3)}Box(`,
      `${indent(4)}modifier = Modifier`,
      `${indent(5)}.offset(x = t.spacing2xs, y = -t.spacing2xs)`,
      `${indent(5)}.size(width = dotWidth, height = dotHeight)`,
      `${indent(5)}.background(dotBackgroundColor, dotShape)`,
      `${indent(5)}.clearAndSetSemantics {},`,
      `${indent(3)})`,
    ] : []),
    `${indent(2)}}`,
    `${indent(1)}}`,
    `${indent(1)}if (navigation.showLabels) {`,
    `${indent(2)}BasicText(`,
    `${indent(3)}text = label,`,
    `${indent(3)}modifier = Modifier.clearAndSetSemantics {},`,
    `${indent(3)}maxLines = 1,`,
    `${indent(3)}style = ${labelStyle('labelColor')},`,
    `${indent(2)})`,
    `${indent(1)}}`,
    '}',
  );
  return [
    '@Composable',
    `fun RowScope.${model.typeName}(`,
    `${indent(1)}${key}: String,`,
    `${indent(1)}icon: @Composable () -> Unit,`,
    `${indent(1)}activeIcon: @Composable () -> Unit,`,
    `${indent(1)}label: String,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}count: Int = 0,`,
    ...(dot ? [`${indent(1)}dot: Boolean = false,`] : []),
    ') {',
    ...body.map((line) => `${indent(1)}${line}`),
    '}',
  ];
}

function emitSelect(source, version) {
  const warnings = new Set();
  const imports = new Set();
  const use = (name) => imports.add(name);
  const { select, group, item } = splitSelect(source);
  const groupModel = buildModel(group, warnings);
  const itemModel = buildModel(item, warnings);
  const baselineMarkOffset = slidesMark(groupModel) && has(groupModel, 'list', 'padding-bottom') && has(groupModel, 'list', 'border-bottom-width');
  groupModel.baselineMarkOffset = baselineMarkOffset;
  itemModel.baselineMarkOffset = baselineMarkOffset;
  for (const model of [groupModel, itemModel]) {
    for (const entry of model.groups) typeImport(TYPES[entry.property], use);
  }
  const lines = [
    ...enumLines(groupModel),
    '',
    ...selectContextLines(groupModel, use),
    '',
    ...selectGroupLines(groupModel, select, use, warnings),
    '',
    ...selectItemLines(itemModel, select, use, warnings),
  ];
  if (lines.some((line) => /(?:^|[^\w.])\d+(?:\.\d+)? \*/.test(line))) use('androidx.compose.ui.unit.times');
  return {
    path: `android/${groupModel.typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [...imports],
      body: lines,
    }),
    warnings: [...warnings].sort(),
  };
}

function discloseLocal(model) {
  return `Local${model.typeName}`;
}

function emitDisclose(source, version) {
  const warnings = new Set();
  const imports = new Set();
  const use = (name) => imports.add(name);
  const { disclose, group, item } = splitDisclose(source);
  const groupModel = buildModel(group, warnings);
  const itemModel = buildModel(item, warnings);
  for (const model of [groupModel, itemModel]) {
    for (const entry of model.groups) typeImport(TYPES[entry.property], use);
  }
  const lines = [
    ...enumLines(groupModel),
    ...discloseContextLines(groupModel, use),
    '',
    ...discloseGroupLines(groupModel, disclose, use),
    '',
    ...discloseItemLines(itemModel, disclose, use),
  ].filter((line, index, all) => !(index === 0 && line === '') && !(line === '' && all[index - 1] === ''));
  return {
    path: `android/${groupModel.typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [...imports],
      body: lines,
    }),
    warnings: [...warnings].sort(),
  };
}

function discloseContextLines(model, use) {
  use('androidx.compose.runtime.staticCompositionLocalOf');
  const name = `${model.typeName}Selection`;
  return [
    `internal class ${name}(`,
    `${indent(1)}val value: String?,`,
    `${indent(1)}val onToggle: (String) -> Unit,`,
    `${indent(1)}val enabled: Boolean,`,
    ')',
    '',
    `internal val ${discloseLocal(model)} = staticCompositionLocalOf { ${name}(null, {}, true) }`,
  ];
}

function discloseGroupLines(model, disclose, use) {
  use('androidx.compose.foundation.layout.Column');
  use('androidx.compose.foundation.layout.fillMaxWidth');
  use('androidx.compose.runtime.Composable');
  use('androidx.compose.runtime.CompositionLocalProvider');
  use('androidx.compose.runtime.getValue');
  use('androidx.compose.runtime.mutableStateOf');
  use('androidx.compose.runtime.remember');
  use('androidx.compose.runtime.setValue');
  use('androidx.compose.ui.Modifier');
  const slotName = Object.keys(model.ir.slots ?? {})[0] ?? 'item';
  const fallback = disclose.fallback ?? 'defaultValue';
  const collapsible = disclose.collapsible;
  const controlledParams = [
    `${disclose.prop}: String?,`,
    `${disclose.event}: (String) -> Unit,`,
    'modifier: Modifier = Modifier,',
    ...(collapsible ? [`${collapsible}: Boolean = true,`] : []),
    'enabled: Boolean = true,',
    `${slotName}: @Composable () -> Unit,`,
  ];
  const toggleExpr = collapsible
    ? `{ picked -> if (picked == ${disclose.prop}) { if (${collapsible}) ${disclose.event}("") } else ${disclose.event}(picked) }`
    : `{ picked -> if (picked != ${disclose.prop}) ${disclose.event}(picked) }`;
  const controlledBody = [
    `CompositionLocalProvider(${discloseLocal(model)} provides ${model.typeName}Selection(${disclose.prop}, ${toggleExpr}, enabled)) {`,
    `${indent(1)}Column(modifier = modifier.fillMaxWidth()) {`,
    `${indent(2)}${slotName}()`,
    `${indent(1)}}`,
    '}',
  ];
  const uncontrolledParams = [
    `${fallback}: String? = null,`,
    'modifier: Modifier = Modifier,',
    ...(collapsible ? [`${collapsible}: Boolean = true,`] : []),
    'enabled: Boolean = true,',
    `${slotName}: @Composable () -> Unit,`,
  ];
  const uncontrolledBody = [
    `var ${disclose.prop} by remember { mutableStateOf(${fallback}) }`,
    `${model.typeName}(`,
    `${indent(1)}${disclose.prop} = ${disclose.prop},`,
    `${indent(1)}${disclose.event} = { ${disclose.prop} = it.ifEmpty { null } },`,
    `${indent(1)}modifier = modifier,`,
    ...(collapsible ? [`${indent(1)}${collapsible} = ${collapsible},`] : []),
    `${indent(1)}enabled = enabled,`,
    `${indent(1)}${slotName} = ${slotName},`,
    ')',
  ];
  return [
    ...composable(model, controlledParams, controlledBody),
    '',
    ...composable(model, uncontrolledParams, uncontrolledBody),
  ];
}

function discloseItemLines(model, disclose, use) {
  use('androidx.compose.animation.AnimatedVisibility');
  use('androidx.compose.animation.core.snap');
  use('androidx.compose.animation.core.tween');
  use('androidx.compose.animation.expandVertically');
  use('androidx.compose.animation.fadeIn');
  use('androidx.compose.animation.fadeOut');
  use('androidx.compose.animation.shrinkVertically');
  use('androidx.compose.foundation.Image');
  use('androidx.compose.foundation.clickable');
  use('androidx.compose.foundation.interaction.MutableInteractionSource');
  use('androidx.compose.foundation.interaction.collectIsFocusedAsState');
  use('androidx.compose.foundation.layout.Arrangement');
  use('androidx.compose.foundation.layout.Column');
  use('androidx.compose.foundation.layout.Row');
  use('androidx.compose.foundation.layout.fillMaxWidth');
  use('androidx.compose.foundation.layout.heightIn');
  use('androidx.compose.foundation.layout.padding');
  use('androidx.compose.foundation.text.BasicText');
  use('androidx.compose.runtime.Composable');
  use('androidx.compose.runtime.CompositionLocalProvider');
  use('androidx.compose.runtime.getValue');
  use('androidx.compose.runtime.remember');
  use('androidx.compose.ui.Alignment');
  use('androidx.compose.ui.Modifier');
  use('androidx.compose.ui.draw.drawBehind');
  use('androidx.compose.ui.geometry.Offset');
  use('androidx.compose.ui.geometry.Size');
  use('androidx.compose.ui.graphics.ColorFilter');
  use('androidx.compose.ui.semantics.Role');
  use('androidx.compose.ui.semantics.heading');
  use('androidx.compose.ui.semantics.semantics');
  use('androidx.compose.ui.semantics.stateDescription');
  use('androidx.compose.ui.text.TextStyle');
  use('androidx.compose.ui.unit.IntSize');
  use('dev.werewolfui.runtime.LocalWerewolf');
  use('dev.werewolfui.runtime.LocalWerewolfContentColor');
  use('dev.werewolfui.runtime.LocalWerewolfFonts');
  use('dev.werewolfui.runtime.LocalWerewolfIcons');
  use('dev.werewolfui.runtime.LocalWerewolfStrings');
  use('dev.werewolfui.runtime.LocalWerewolfTextStyle');
  use('dev.werewolfui.runtime.WerewolfFontRole');
  use('dev.werewolfui.runtime.rememberReduceMotion');
  use('dev.werewolfui.runtime.rememberWerewolfExitSpec');
  use('dev.werewolfui.runtime.toCubicBezierEasing');
  use('dev.werewolfui.runtime.werewolfFocusRing');
  use('dev.werewolfui.runtime.werewolfFontWeight');
  use('dev.werewolfui.runtime.werewolfHalfTurn');
  use('dev.werewolfui.runtime.werewolfHitArea');
  use('dev.werewolfui.runtime.werewolfIconMdFrame');
  const groupType = publicType(model.ir.discloseBase ?? model.ir.name);
  const trigger = disclose.trigger;
  const contentPart = disclose.content;
  const iconPart = disclose.indicator;
  const hasGroup = (part, property) => model.groups.some((group) => group.part === part && group.property === property);
  const params = [
    `${disclose.prop}: String,`,
    'title: String,',
    'modifier: Modifier = Modifier,',
    'enabled: Boolean = true,',
    'content: @Composable () -> Unit,',
  ];
  const body = [
    `val selection = Local${groupType}.current`,
    `val open = selection.value == ${disclose.prop}`,
    'val itemEnabled = enabled && selection.enabled',
    'val t = LocalWerewolf.current',
    'val fonts = LocalWerewolfFonts.current',
    'val icons = LocalWerewolfIcons.current',
    'val strings = LocalWerewolfStrings.current',
    'val reduced = rememberReduceMotion()',
    'val interactions = remember { MutableInteractionSource() }',
    'val focusVisible by interactions.collectIsFocusedAsState()',
  ];
  for (const group of model.groups) {
    const lines = propertyLines(model, group, use).map((line) => line.replace(/\benabled\b/g, 'itemEnabled'));
    body.push(...lines);
  }
  body.push(...shapeLines(model, use));
  const triggerStyleParts = [
    'fontFamily = fonts.resolve(WerewolfFontRole.Sans)',
    ...(hasGroup(trigger, 'font-size') ? [`fontSize = ${trigger}FontSize`] : []),
    ...(hasGroup(trigger, 'font-weight') ? [`fontWeight = werewolfFontWeight(${trigger}FontWeight)`] : []),
    ...(hasGroup(trigger, 'color') ? [`color = ${trigger}Color`] : []),
  ];
  const contentStyleParts = [
    'fontFamily = fonts.resolve(WerewolfFontRole.Sans)',
    ...(hasGroup(contentPart, 'font-size') ? [`fontSize = ${contentPart}FontSize`] : []),
    ...(hasGroup(contentPart, 'color') ? [`color = ${contentPart}Color`] : []),
  ];
  const colModifiers = ['modifier', '.fillMaxWidth()'];
  if (hasGroup('item', 'border-bottom-width') && hasGroup('item', 'border-color')) {
    colModifiers.push('.drawBehind {', `${indent(1)}val stroke = itemBorderBottomWidth.toPx()`, `${indent(1)}drawRect(color = itemBorderColor, topLeft = Offset(0f, size.height - stroke), size = Size(size.width, stroke))`, '}');
  }
  const triggerModifiers = [
    '.fillMaxWidth()',
    '.semantics {',
    `${indent(1)}heading()`,
    `${indent(1)}stateDescription = if (open) strings.expanded else strings.collapsed`,
    '}',
    `.clickable(enabled = itemEnabled, role = Role.Button, interactionSource = interactions, indication = null) { selection.onToggle(${disclose.prop}) }`,
    '.werewolfHitArea()',
    ...(hasGroup(trigger, 'min-height') ? [`.heightIn(min = ${trigger}MinHeight)`] : []),
    ...(hasGroup(trigger, 'outline-color') ? [`.werewolfFocusRing(${trigger}OutlineColor != null, ${trigger}Shape)`] : []),
    ...(hasGroup(trigger, 'padding-block') ? [`.padding(vertical = ${trigger}PaddingBlock)`] : []),
  ];
  const contentAlphaSpec = `if (reduced) snap() else tween<Float>(durationMillis = ${contentPart}TransitionDuration, easing = ${contentPart}TransitionTimingFunction.toCubicBezierEasing())`;
  const contentSizeSpec = `if (reduced) snap() else tween<IntSize>(durationMillis = ${contentPart}TransitionDuration, easing = ${contentPart}TransitionTimingFunction.toCubicBezierEasing())`;
  const contentExitAlphaSpec = `rememberWerewolfExitSpec<Float>(reduced, ${contentPart}TransitionDuration)`;
  const contentExitSizeSpec = `rememberWerewolfExitSpec<IntSize>(reduced, ${contentPart}TransitionDuration)`;
  body.push(
    `val triggerTextStyle = TextStyle(${triggerStyleParts.join(', ')})`,
    `val contentTextStyle = TextStyle(${contentStyleParts.join(', ')})`,
    `val contentAlphaSpec = ${contentAlphaSpec}`,
    `val contentSizeSpec = ${contentSizeSpec}`,
    `val contentExitAlphaSpec = ${contentExitAlphaSpec}`,
    `val contentExitSizeSpec = ${contentExitSizeSpec}`,
    'Column(',
    `${indent(1)}modifier = ${colModifiers.join('\n' + indent(2)).replace(/\n        /g, '\n' + indent(2))},`,
    ') {',
    `${indent(1)}Row(`,
    `${indent(2)}modifier = Modifier`,
    ...triggerModifiers.map((m) => `${indent(3)}${m}`),
    `${indent(2)},`,
    `${indent(2)}verticalAlignment = Alignment.CenterVertically,`,
    ...(hasGroup(trigger, 'gap') ? [`${indent(2)}horizontalArrangement = Arrangement.spacedBy(${trigger}Gap),`] : []),
    `${indent(1)}) {`,
    `${indent(2)}BasicText(text = title, style = triggerTextStyle, modifier = Modifier.weight(1f))`,
    ...(iconPart ? [
      `${indent(2)}Image(`,
      `${indent(3)}imageVector = icons.chevronDown,`,
      `${indent(3)}contentDescription = null,`,
      ...(hasGroup(iconPart, 'color') ? [`${indent(3)}colorFilter = ColorFilter.tint(${iconPart}Color),`] : []),
      `${indent(3)}modifier = Modifier`,
      `${indent(4)}.werewolfIconMdFrame()`,
      `${indent(4)}.werewolfHalfTurn(open, ${iconPart}TransitionDuration, ${iconPart}TransitionTimingFunction),`,
      `${indent(2)})`,
    ] : []),
    `${indent(1)}}`,
    `${indent(1)}AnimatedVisibility(`,
    `${indent(2)}visible = open,`,
    `${indent(2)}enter = if (reduced) fadeIn(animationSpec = contentAlphaSpec) else fadeIn(animationSpec = contentAlphaSpec) + expandVertically(animationSpec = contentSizeSpec),`,
    `${indent(2)}exit = if (reduced) fadeOut(animationSpec = contentExitAlphaSpec) else fadeOut(animationSpec = contentExitAlphaSpec) + shrinkVertically(animationSpec = contentExitSizeSpec),`,
    `${indent(1)}) {`,
    `${indent(2)}Column(`,
    `${indent(3)}modifier = Modifier`,
    `${indent(4)}.fillMaxWidth()`,
    ...(hasGroup('body', 'padding-bottom') ? [`${indent(4)}.padding(bottom = bodyPaddingBottom),`] : [`${indent(4)},`]),
    `${indent(2)}) {`,
    `${indent(3)}CompositionLocalProvider(`,
    `${indent(4)}LocalWerewolfContentColor provides ${contentPart}Color,`,
    `${indent(4)}LocalWerewolfTextStyle provides contentTextStyle,`,
    `${indent(3)}) {`,
    `${indent(4)}content()`,
    `${indent(3)}}`,
    `${indent(2)}}`,
    `${indent(1)}}`,
    '}',
  );
  return composable(model, params, body);
}

function emitItems(source, version) {
  const warnings = new Set();
  const imports = new Set();
  const use = (name) => imports.add(name);
  const { group, item } = splitItems(source);
  const groupModel = buildModel(group, warnings);
  const itemModel = buildModel(item, warnings);
  for (const model of [groupModel, itemModel]) {
    for (const entry of model.groups) typeImport(TYPES[entry.property], use);
  }
  const lines = [
    ...enumLines(groupModel),
    '',
    ...itemsContextLines(groupModel, use),
    '',
    ...itemsGroupLines(groupModel, use, warnings),
    '',
    ...itemsItemLines(itemModel, use, warnings),
  ];
  if (lines.some((line) => /(?:^|[^\w.])\d+(?:\.\d+)? \*/.test(line))) use('androidx.compose.ui.unit.times');
  return {
    path: `android/${groupModel.typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [...imports],
      body: lines,
    }),
    warnings: [...warnings].sort(),
  };
}

function emitStaticItems(source, version) {
  const warnings = new Set();
  const imports = new Set();
  const use = (name) => imports.add(name);
  const { group, item } = splitStaticItems(source);
  const groupModel = buildModel(group, warnings);
  const itemModel = buildModel(item, warnings);
  for (const model of [groupModel, itemModel]) {
    for (const entry of model.groups) typeImport(TYPES[entry.property], use);
  }
  const lines = [
    ...enumLines(groupModel),
    '',
    ...enumLines(itemModel),
    '',
    ...itemsContextLines(groupModel, use),
    '',
    ...staticGroupLines(groupModel, use, warnings),
    '',
    ...composable(itemModel, parameterLines(itemModel, use, new Set(itemModel.ir.itemsInherited ?? [])), functionBody(itemModel, use, warnings)),
  ];
  if (lines.some((line) => /(?:^|[^\w.])\d+(?:\.\d+)? \*/.test(line))) use('androidx.compose.ui.unit.times');
  return {
    path: `android/${groupModel.typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [...imports],
      body: lines.filter((line, index) => !(line === '' && (index === 0 || lines[index - 1] === ''))),
    }),
    warnings: [...warnings].sort(),
  };
}

function staticGroupLines(model, use, warnings) {
  use('androidx.compose.runtime.Composable');
  use('androidx.compose.ui.Modifier');
  use('dev.werewolfui.runtime.LocalWerewolf');
  const slot = Object.keys(model.ir.slots ?? {})[0];
  const scope = model.ir.props?.orientation ? '' : 'ColumnScope.';
  if (scope) use('androidx.compose.foundation.layout.ColumnScope');
  const inherited = (model.ir.itemsInherited ?? []).map((prop) => {
    const type = enumTypeName(model, prop);
    return `${prop}: ${type} = ${type}.${kotlinEnumCase(String(model.ir.props[prop].default ?? model.ir.props[prop].values[0]))},`;
  });
  const params = ['label: String = "",', 'modifier: Modifier = Modifier,', ...inherited, `${slot}: @Composable ${scope}() -> Unit,`];
  return composable(model, params, functionBody(model, use, warnings));
}

function itemsContextLines(model, use) {
  use('androidx.compose.runtime.staticCompositionLocalOf');
  const name = `${model.typeName}Inherited`;
  const inherited = model.ir.itemsInherited ?? [];
  const defaults = inherited.map((prop) => {
    const definition = model.ir.props[prop];
    return `${enumTypeName(model, prop)}.${kotlinEnumCase(String(definition.default ?? definition.values[0]))}`;
  });
  return [
    `internal class ${name}(`,
    ...inherited.map((prop) => `${indent(1)}val ${prop}: ${enumTypeName(model, prop)},`),
    ')',
    '',
    `internal val ${itemsLocal(model)} = staticCompositionLocalOf { ${name}(${defaults.join(', ')}) }`,
  ];
}

function itemsGroupLines(model, use, warnings) {
  use('androidx.compose.runtime.Composable');
  use('androidx.compose.ui.Modifier');
  use('androidx.compose.foundation.layout.ColumnScope');
  use('dev.werewolfui.runtime.LocalWerewolf');
  const type = enumTypeName(model, 'variant');
  const fallback = model.ir.props.variant.default ?? model.ir.props.variant.values[0];
  const params = [
    'label: String,',
    'modifier: Modifier = Modifier,',
    `variant: ${type} = ${type}.${kotlinEnumCase(String(fallback))},`,
    'selectionMode: Boolean = false,',
    'content: @Composable ColumnScope.() -> Unit,',
  ];
  return composable(model, params, functionBody(model, use, warnings));
}

function itemsItemLines(model, use, warnings) {
  use('androidx.compose.runtime.Composable');
  use('androidx.compose.ui.Modifier');
  use('dev.werewolfui.runtime.LocalWerewolf');
  use('dev.werewolfui.runtime.WerewolfListAction');
  const slot = '@Composable () -> Unit';
  const params = [
    `title: ${slot},`,
    'modifier: Modifier = Modifier,',
    'onClick: (() -> Unit)? = null,',
    'selected: Boolean = false,',
    'onSelectedChange: ((Boolean) -> Unit)? = null,',
    'enabled: Boolean = true,',
    'chevron: Boolean = false,',
    'leadingActions: List<WerewolfListAction> = emptyList(),',
    'trailingActions: List<WerewolfListAction> = emptyList(),',
    `leading: (${slot})? = null,`,
    `supporting: (${slot})? = null,`,
    `trailing: (${slot})? = null,`,
  ];
  return composable(model, params, functionBody(model, use, warnings));
}

function emitStep(source, version) {
  const warnings = new Set();
  const imports = new Set();
  const use = (name) => imports.add(name);
  const { step, group, decrement, increment } = splitStep(source);
  const groupModel = buildModel(group, warnings);
  const buttons = [buildModel(decrement, warnings), buildModel(increment, warnings)];
  for (const model of [groupModel, ...buttons]) {
    for (const entry of model.groups) typeImport(TYPES[entry.property], use);
  }
  const lines = [
    ...enumLines(groupModel),
    '',
    ...stepGroupLines(groupModel, step, use, warnings),
  ];
  for (const model of buttons) {
    lines.push('', ...composable(model, parameterLines(model, use), functionBody(model, use, warnings)));
  }
  if (lines.some((line) => /(?:^|[^\w.])\d+(?:\.\d+)? \*/.test(line))) use('androidx.compose.ui.unit.times');
  return {
    path: `android/${groupModel.typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [...imports],
      body: lines,
    }),
    warnings: [...warnings].sort(),
  };
}

function stepGroupLines(model, step, use, warnings) {
  use('androidx.compose.runtime.Composable');
  use('androidx.compose.ui.Modifier');
  use('dev.werewolfui.runtime.LocalWerewolf');
  use('androidx.compose.runtime.getValue');
  use('androidx.compose.runtime.mutableStateOf');
  use('androidx.compose.runtime.remember');
  use('androidx.compose.runtime.setValue');
  const fallback = step.fallback ?? 'defaultValue';
  const valueType = step.nullable ? 'Float?' : 'Float';
  const minOptional = model.ir.props[step.min]?.default === undefined;
  const omit = new Set([step.prop, step.event, step.fallback].filter(Boolean));
  const rest = parameterLines(model, use, omit);
  const controlled = [`${step.prop}: ${valueType},`, `${step.event}: (${valueType}) -> Unit,`, ...rest];
  // Kotlin overloads by parameter types, not names: with the event second in both forms the two functions have
  // the same signature and do not compile, so the uncontrolled form takes it after the modifier.
  const modifierAt = rest.findIndex((line) => line.startsWith('modifier:'));
  const event = `${step.event}: (${valueType}) -> Unit = {},`;
  const tail = modifierAt === -1 ? [event, ...rest] : [...rest.slice(0, modifierAt + 1), event, ...rest.slice(modifierAt + 1)];
  const uncontrolled = [`${fallback}: ${valueType} = ${step.nullable ? 'null' : `${Number(model.ir.props[fallback]?.default ?? 0)}f`},`, ...tail];
  const names = rest.map((line) => line.replace(/,$/, '').split(':')[0].trim());
  const seed = step.nullable
    ? `${fallback}?.let { raw -> val low = ${minOptional ? `if (${step.min} != null) maxOf(${step.min}, raw) else raw` : `maxOf(${step.min}, raw)`}; if (${step.max} != null) minOf(${step.max}, low) else low }`
    : `${fallback}.coerceIn(${step.min}, maxOf(${step.min}, ${step.max} ?: Float.POSITIVE_INFINITY))`;
  const body = [
    `var ${step.prop} by remember { mutableStateOf(${seed}) }`,
    `${model.typeName}(`,
    `${indent(1)}${step.prop} = ${step.prop},`,
    `${indent(1)}${step.event} = { ${step.prop} = it; ${step.event}(it) },`,
    ...names.map((name) => `${indent(1)}${name} = ${name},`),
    ')',
  ];
  return [
    ...composable(model, controlled, functionBody(model, use, warnings)),
    '',
    ...composable(model, uncontrolled, body),
  ];
}

function emitRecords(source, version) {
  const warnings = new Set();
  const imports = new Set();
  const use = (name) => imports.add(name);
  const model = buildModel(source, warnings);
  for (const group of model.groups) typeImport(TYPES[group.property], use);
  const lines = recordsLines(model, use);
  if (lines.some((line) => /(?:^|[^\w.])\d+(?:\.\d+)? \*/.test(line))) use('androidx.compose.ui.unit.times');
  return {
    path: `android/${model.typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [...imports],
      body: lines,
    }),
    warnings: [...warnings].sort(),
  };
}

function recordsLines(model, use) {
  const records = recordsOf(model.ir);
  const { body, empty, bar } = records.parts;
  const { body: bodySlot, empty: emptySlot, bar: barSlot } = records.slots;
  const props = model.ir.props;
  for (const name of [
    'androidx.compose.runtime.Composable',
    'androidx.compose.runtime.getValue',
    'androidx.compose.runtime.mutableStateOf',
    'androidx.compose.runtime.remember',
    'androidx.compose.runtime.setValue',
    'androidx.compose.ui.Alignment',
    'androidx.compose.ui.Modifier',
    'androidx.compose.ui.layout.onSizeChanged',
    'androidx.compose.ui.platform.LocalDensity',
    'androidx.compose.ui.semantics.contentDescription',
    'androidx.compose.ui.semantics.semantics',
    'androidx.compose.ui.unit.dp',
    'androidx.compose.foundation.layout.Arrangement',
    'androidx.compose.foundation.layout.Box',
    'androidx.compose.foundation.layout.Column',
    'androidx.compose.foundation.layout.ColumnScope',
    'androidx.compose.foundation.layout.ExperimentalLayoutApi',
    'androidx.compose.foundation.layout.FlowRow',
    'androidx.compose.foundation.layout.RowScope',
    'androidx.compose.foundation.layout.WindowInsets',
    'androidx.compose.foundation.layout.fillMaxSize',
    'androidx.compose.foundation.layout.fillMaxWidth',
    'androidx.compose.foundation.layout.navigationBars',
    'androidx.compose.foundation.layout.padding',
    'androidx.compose.foundation.rememberScrollState',
    'androidx.compose.foundation.verticalScroll',
    'androidx.compose.runtime.CompositionLocalProvider',
    'androidx.compose.ui.text.style.TextAlign',
    'dev.werewolfui.runtime.LocalWerewolf',
    'dev.werewolfui.runtime.LocalWerewolfBottomInset',
    'dev.werewolfui.runtime.LocalWerewolfContentColor',
    'dev.werewolfui.runtime.LocalWerewolfFonts',
    'dev.werewolfui.runtime.LocalWerewolfStrings',
    'dev.werewolfui.runtime.LocalWerewolfTextStyle',
    'dev.werewolfui.runtime.WerewolfBarArrival',
    'dev.werewolfui.runtime.WerewolfFontRole',
    'dev.werewolfui.runtime.werewolfPending',
  ]) use(name);
  const params = [
    `${records.label}: String,`,
    'modifier: Modifier = Modifier,',
    `${records.pending}: Boolean = ${props[records.pending]?.default === true},`,
    `${records.pendingLabel}: String = ${localizedString(String(props[records.pendingLabel]?.default ?? 'Loading'), use)},`,
    `${records.empty}: Boolean = ${props[records.empty]?.default === true},`,
    `${records.selecting}: Boolean = ${props[records.selecting]?.default === true},`,
    `${barSlot}: (@Composable RowScope.() -> Unit)? = null,`,
    `${emptySlot}: @Composable () -> Unit,`,
    `${bodySlot}: @Composable ColumnScope.() -> Unit,`,
  ];
  const gap = has(model, bar, 'gap') ? dpOrZero(model, bar, 'gap', use) : '0.dp';
  const gapExpr = gap.includes('?:') ? `(${gap})` : gap;
  const none = { pressed: false, hover: false, focus: false };
  const chain = (part) => modifierLines(model, use, new Map(), none, part, false);
  const withChain = (level, head, part) => {
    const parts = [...head, ...chain(part)];
    const out = [`${indent(level)}modifier = Modifier`];
    parts.forEach((line, index) => out.push(`${indent(level + 1)}${line}${index === parts.length - 1 ? ',' : ''}`));
    return out;
  };
  const lines = [
    'val t = LocalWerewolf.current',
    'val fonts = LocalWerewolfFonts.current',
    'val bottomInset = LocalWerewolfBottomInset.current',
    'val density = LocalDensity.current',
    'val navBarBottom = with(density) { WindowInsets.navigationBars.getBottom(this).toDp() }',
    'val effectiveBottomInset = if (bottomInset > 0.dp) bottomInset else navBarBottom',
  ];
  for (const group of model.groups) lines.push(...propertyLines(model, group, use));
  lines.push(...shapeLines(model, use));
  lines.push('var barHeight by remember { mutableStateOf(0.dp) }');
  lines.push(`val showsBar = ${records.selecting} && ${barSlot} != null`);
  const provided = providedColor(model);
  const rootStyleFields = ['fontFamily = fonts.resolve(WerewolfFontRole.Sans)'];
  if (has(model, 'root', 'font-size')) rootStyleFields.push(`fontSize = ${value('root', 'font-size')}`);
  lines.push(`val rootTextStyle = LocalWerewolfTextStyle.current.copy(${rootStyleFields.join(', ')})`);
  const emptyProviders = [];
  if (has(model, empty, 'color')) emptyProviders.push(`LocalWerewolfContentColor provides ${parenthesizeElvis(value(empty, 'color'))}`);
  const emptyStyleFields = ['textAlign = TextAlign.Center'];
  if (has(model, empty, 'color')) emptyStyleFields.push(`color = ${parenthesizeElvis(value(empty, 'color'))}`);
  if (has(model, empty, 'font-size')) emptyStyleFields.push(`fontSize = ${value(empty, 'font-size')}`);
  emptyProviders.push(`LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(${emptyStyleFields.join(', ')})`);
  const inner = [];
  inner.push('Box(');
  inner.push(`${indent(1)}modifier = modifier.semantics { contentDescription = ${records.label} },`);
  inner.push(') {');
  inner.push(`${indent(1)}Column(`);
  inner.push(`${indent(2)}modifier = Modifier`);
  inner.push(`${indent(3)}.fillMaxSize()`);
  inner.push(`${indent(3)}.verticalScroll(rememberScrollState())`);
  inner.push(`${indent(3)}.padding(bottom = if (showsBar) barHeight + effectiveBottomInset + ${gapExpr} + ${gapExpr} else 0.dp)`);
  inner.push(`${indent(3)}.werewolfPending(${records.pending}, ${records.pendingLabel}),`);
  inner.push(`${indent(1)}) {`);
  inner.push(`${indent(2)}if (${records.empty}) {`);
  inner.push(`${indent(3)}Box(`);
  inner.push(...withChain(4, ['.fillMaxWidth()'], empty));
  inner.push(`${indent(4)}contentAlignment = Alignment.Center,`);
  inner.push(`${indent(3)}) {`);
  inner.push(`${indent(4)}CompositionLocalProvider(`);
  for (const entry of emptyProviders) inner.push(`${indent(5)}${entry},`);
  inner.push(`${indent(4)}) {`);
  inner.push(`${indent(5)}${emptySlot}()`);
  inner.push(`${indent(4)}}`);
  inner.push(`${indent(3)}}`);
  inner.push(`${indent(2)}} else {`);
  inner.push(`${indent(3)}${bodySlot}()`);
  inner.push(`${indent(2)}}`);
  inner.push(`${indent(1)}}`);
  inner.push(`${indent(1)}WerewolfBarArrival(shown = showsBar, modifier = Modifier.align(Alignment.BottomCenter)) {`);
  inner.push(`${indent(2)}FlowRow(`);
  inner.push(...withChain(3, [
    '.fillMaxWidth()',
    `.padding(horizontal = ${gapExpr})`,
    `.padding(bottom = effectiveBottomInset + ${gapExpr})`,
    '.onSizeChanged { barHeight = with(density) { it.height.toDp() } }',
  ], bar));
  inner.push(`${indent(3)}horizontalArrangement = Arrangement.spacedBy(${gap}),`);
  inner.push(`${indent(3)}verticalArrangement = Arrangement.spacedBy(${gap}),`);
  inner.push(`${indent(3)}itemVerticalAlignment = Alignment.CenterVertically,`);
  inner.push(`${indent(2)}) {`);
  inner.push(`${indent(3)}${barSlot}?.invoke(this)`);
  inner.push(`${indent(2)}}`);
  inner.push(`${indent(1)}}`);
  inner.push('}');
  const rootProviders = [
    ...(provided ? [`LocalWerewolfContentColor provides ${parenthesizeElvis(value(provided.part, 'color'))}`] : []),
    'LocalWerewolfTextStyle provides rootTextStyle',
  ];
  lines.push('CompositionLocalProvider(');
  for (const entry of rootProviders) lines.push(`${indent(1)}${entry},`);
  lines.push(') {');
  for (const line of inner) lines.push(`${indent(1)}${line}`);
  lines.push('}');
  return composable(model, params, lines);
}

function emitPage(source, version) {
  const warnings = new Set();
  const imports = new Set();
  const use = (name) => imports.add(name);
  const page = pageOf(source);
  const model = buildModel(source, warnings);
  for (const group of model.groups) typeImport(TYPES[group.property], use);
  const containerGroups = model.groups.filter((group) => group.part !== page.icon);
  const iconGroups = model.groups.filter((group) => group.part === page.icon);
  const viewportRadius = value(page.viewport, 'border-radius');
  const pillFill = value(page.pill, 'background-color');
  const pillRadius = value(page.pill, 'border-radius');
  const pillPaddingInline = value(page.pill, 'padding-inline');
  const pillPaddingBlock = value(page.pill, 'padding-block');
  const pillShadow = value(page.pill, 'box-shadow');
  const dotRadius = value(page.dot, 'border-radius');
  const iconColor = value(page.icon, 'color');
  const defaultFallback = Number(source.props[page.fallback]?.default ?? 0);
  const defaultLoop = source.props[page.loop]?.default === true;

  use('androidx.compose.foundation.background');
  use('androidx.compose.foundation.clickable');
  use('androidx.compose.foundation.layout.Box');
  use('androidx.compose.foundation.layout.Row');
  use('androidx.compose.foundation.layout.fillMaxWidth');
  use('androidx.compose.foundation.layout.padding');
  use('androidx.compose.foundation.layout.size');
  use('androidx.compose.runtime.Composable');
  use('androidx.compose.runtime.getValue');
  use('androidx.compose.runtime.mutableIntStateOf');
  use('androidx.compose.runtime.remember');
  use('androidx.compose.runtime.setValue');
  use('androidx.compose.ui.Alignment');
  use('androidx.compose.ui.Modifier');
  use('androidx.compose.ui.draw.clip');
  use('androidx.compose.ui.graphics.Color');
  use('androidx.compose.ui.graphics.Shape');
  use('androidx.compose.ui.semantics.Role');
  use('androidx.compose.ui.semantics.contentDescription');
  use('androidx.compose.ui.semantics.selected');
  use('androidx.compose.ui.semantics.semantics');
  use('dev.werewolfui.runtime.LocalWerewolf');
  use('dev.werewolfui.runtime.LocalWerewolfStrings');
  use('dev.werewolfui.runtime.WerewolfCarouselPager');
  use('dev.werewolfui.runtime.werewolfCornerShape');
  use('dev.werewolfui.runtime.werewolfGlass');
  use('dev.werewolfui.runtime.werewolfShadow');

  const containerPropertyLines = [];
  for (const group of containerGroups) containerPropertyLines.push(...propertyLines(model, group, use));
  const iconPropertyLines = [];
  for (const group of iconGroups) iconPropertyLines.push(...propertyLines(model, group, use));

  const lines = [
    '@Composable',
    `fun ${model.typeName}(`,
    `${indent(1)}${page.count}: Int,`,
    `${indent(1)}${page.label}: String,`,
    `${indent(1)}${page.prop}: Int,`,
    `${indent(1)}${page.event}: (Int) -> Unit,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}${page.loop}: Boolean = ${defaultLoop},`,
    `${indent(1)}${page.slot}: @Composable (Int) -> Unit,`,
    ') {',
    `${indent(1)}val t = LocalWerewolf.current`,
    ...containerPropertyLines.map((line) => `${indent(1)}${line}`),
    `${indent(1)}var requestToken by remember { mutableIntStateOf(0) }`,
    `${indent(1)}var requestedIndex by remember { mutableIntStateOf(0) }`,
    `${indent(1)}val shown = if (${page.count} <= 0) 0 else if (${page.loop}) ((${page.prop} % ${page.count}) + ${page.count}) % ${page.count} else ${page.prop}.coerceIn(0, ${page.count} - 1)`,
    `${indent(1)}fun commit(next: Int, animated: Boolean) {`,
    `${indent(2)}if (${page.count} <= 0) return`,
    `${indent(2)}val value = if (${page.loop}) ((next % ${page.count}) + ${page.count}) % ${page.count} else next.coerceIn(0, ${page.count} - 1)`,
    `${indent(2)}if (animated) {`,
    `${indent(3)}requestedIndex = value`,
    `${indent(3)}requestToken += 1`,
    `${indent(2)}}`,
    `${indent(2)}if (value != shown) ${page.event}(value)`,
    `${indent(1)}}`,
    `${indent(1)}val viewportShape = werewolfCornerShape(${viewportRadius})`,
    `${indent(1)}val pillShape = werewolfCornerShape(${pillRadius})`,
    `${indent(1)}val dotShape = werewolfCornerShape(${dotRadius})`,
    `${indent(1)}Box(modifier = modifier.semantics { contentDescription = ${page.label} }) {`,
    `${indent(2)}Box(modifier = Modifier.fillMaxWidth().clip(viewportShape)) {`,
    `${indent(3)}when {`,
    `${indent(4)}${page.count} <= 0 -> Unit`,
    `${indent(4)}${page.count} == 1 -> ${page.slot}(0)`,
    `${indent(4)}else -> WerewolfCarouselPager(`,
    `${indent(5)}count = ${page.count},`,
    `${indent(5)}currentIndex = shown,`,
    `${indent(5)}loop = ${page.loop},`,
    `${indent(5)}requestToken = requestToken,`,
    `${indent(5)}requestedIndex = requestedIndex,`,
    `${indent(5)}onIndexChange = { commit(it, animated = false) },`,
    `${indent(5)}modifier = Modifier.fillMaxWidth(),`,
    `${indent(5)}slide = ${page.slot},`,
    `${indent(4)})`,
    `${indent(3)}}`,
    `${indent(2)}}`,
    `${indent(2)}if (${page.count} > 1) {`,
    `${indent(3)}Row(`,
    `${indent(4)}modifier = Modifier`,
    `${indent(5)}.align(Alignment.BottomCenter)`,
    `${indent(5)}.padding(bottom = t.spacingSm)`,
    `${indent(5)}.werewolfShadow(${pillShadow}, pillShape)`,
    `${indent(5)}.werewolfGlass(pillShape, ${pillFill})`,
    `${indent(5)}.padding(horizontal = ${pillPaddingInline}, vertical = ${pillPaddingBlock}),`,
    `${indent(4)}verticalAlignment = Alignment.CenterVertically,`,
    `${indent(3)}) {`,
    `${indent(4)}repeat(${page.count}) { dotIndex ->`,
    `${indent(5)}${model.typeName}Dot(`,
    `${indent(6)}current = dotIndex == shown,`,
    `${indent(6)}count = ${page.count},`,
    `${indent(6)}dotIndex = dotIndex,`,
    `${indent(6)}dotShape = dotShape,`,
    `${indent(6)}onSelect = { commit(dotIndex, animated = true) },`,
    `${indent(5)})`,
    `${indent(4)}}`,
    `${indent(3)}}`,
    `${indent(2)}}`,
    `${indent(1)}}`,
    '}',
    '',
    '@Composable',
    `private fun ${model.typeName}Dot(`,
    `${indent(1)}current: Boolean,`,
    `${indent(1)}count: Int,`,
    `${indent(1)}dotIndex: Int,`,
    `${indent(1)}dotShape: Shape,`,
    `${indent(1)}onSelect: () -> Unit,`,
    ') {',
    `${indent(1)}val t = LocalWerewolf.current`,
    `${indent(1)}val slideTemplate = LocalWerewolfStrings.current.slideOf`,
    ...iconPropertyLines.map((line) => `${indent(1)}${line}`),
    `${indent(1)}Box(`,
    `${indent(2)}modifier = Modifier`,
    `${indent(3)}.size(t.spacingSm + t.spacingSm)`,
    `${indent(3)}.clip(dotShape)`,
    `${indent(3)}.clickable(role = Role.Button, onClick = onSelect)`,
    `${indent(3)}.semantics {`,
    `${indent(4)}selected = current`,
    `${indent(4)}contentDescription = slideTemplate.replace("{current}", (dotIndex + 1).toString()).replace("{total}", count.toString())`,
    `${indent(3)}},`,
    `${indent(2)}contentAlignment = Alignment.Center,`,
    `${indent(1)}) {`,
    `${indent(2)}Box(`,
    `${indent(3)}modifier = Modifier`,
    `${indent(4)}.size(t.spacingSm)`,
    `${indent(4)}.background(${iconColor} ?: Color.Transparent, dotShape),`,
    `${indent(2)})`,
    `${indent(1)}}`,
    '}',
    '',
    '@Composable',
    `fun ${model.typeName}(`,
    `${indent(1)}${page.count}: Int,`,
    `${indent(1)}${page.label}: String,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}${page.fallback ?? 'defaultIndex'}: Int = ${defaultFallback},`,
    `${indent(1)}${page.event}: (Int) -> Unit = {},`,
    `${indent(1)}${page.loop}: Boolean = ${defaultLoop},`,
    `${indent(1)}${page.slot}: @Composable (Int) -> Unit,`,
    ') {',
    `${indent(1)}var ${page.prop} by remember { mutableIntStateOf(${page.fallback ?? 'defaultIndex'}) }`,
    `${indent(1)}${model.typeName}(`,
    `${indent(2)}${page.count} = ${page.count},`,
    `${indent(2)}${page.label} = ${page.label},`,
    `${indent(2)}${page.prop} = ${page.prop},`,
    `${indent(2)}${page.event} = { next ->`,
    `${indent(3)}if (next != ${page.prop}) {`,
    `${indent(4)}${page.prop} = next`,
    `${indent(4)}${page.event}(next)`,
    `${indent(3)}}`,
    `${indent(2)}},`,
    `${indent(2)}modifier = modifier,`,
    `${indent(2)}${page.loop} = ${page.loop},`,
    `${indent(2)}${page.slot} = ${page.slot},`,
    `${indent(1)})`,
    '}',
  ];

  return {
    path: `android/${model.typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [...imports],
      body: lines,
    }),
    warnings: [...warnings].sort(),
  };
}

function emitStack(source, version) {
  const warnings = new Set();
  const imports = new Set();
  const use = (name) => imports.add(name);
  const model = buildModel(source, warnings);
  for (const group of model.groups) typeImport(TYPES[group.property], use);
  const lines = [...enumLines(model), '', ...stackLines(model, use, warnings)];
  if (lines.some((line) => /(?:^|[^\w.])\d+(?:\.\d+)? \*/.test(line))) use('androidx.compose.ui.unit.times');
  return {
    path: `android/${model.typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [...imports],
      body: lines,
    }),
    warnings: [...warnings].sort(),
  };
}

function stackLines(model, use, warnings) {
  const { stack } = model;
  const press = stack.press ? kotlinProp(stack.press) : null;
  const root = nodePart(model, model.ir.structure.root);
  use('androidx.compose.runtime.Composable');
  use('androidx.compose.ui.Modifier');
  use('androidx.compose.ui.Alignment');
  use('androidx.compose.foundation.layout.Arrangement');
  use('androidx.compose.foundation.layout.Box');
  use('androidx.compose.foundation.layout.Row');
  use('androidx.compose.ui.zIndex');
  use('dev.werewolfui.runtime.LocalWerewolf');
  const enums = Object.entries(model.ir.props ?? {}).filter(([, prop]) => prop.type === 'enum');
  const params = [
    `${stack.count}: Int,`,
    'modifier: Modifier = Modifier,',
    `${stack.label}: String = "",`,
    `${stack.max}: Int = ${Number(model.ir.props[stack.max]?.default ?? 0)},`,
    ...(press ? [`${press}: (() -> Unit)? = null,`] : []),
    ...enums.map(([name, prop]) => `${name}: ${enumTypeName(model, name)} = ${enumTypeName(model, name)}.${kotlinEnumCase(String(prop.default ?? prop.values[0]))},`),
    `${stack.slot}: @Composable (Int) -> Unit,`,
  ];
  const body = ['val t = LocalWerewolf.current'];
  for (const group of model.groups) body.push(...propertyLines(model, group, use));
  body.push(...shapeLines(model, use));
  body.push(`val shownCount = maxOf(0, minOf(maxOf(1, ${stack.max}), ${stack.count}))`);
  body.push(`val overflow = maxOf(0, ${stack.count} - shownCount)`);
  if (press) {
    use('androidx.compose.runtime.getValue');
    use('androidx.compose.runtime.remember');
    use('androidx.compose.foundation.clickable');
    use('androidx.compose.foundation.interaction.MutableInteractionSource');
    use('androidx.compose.foundation.interaction.collectIsFocusedAsState');
    use('androidx.compose.foundation.interaction.collectIsPressedAsState');
    use('androidx.compose.foundation.shape.CircleShape');
    use('androidx.compose.ui.semantics.Role');
    use('androidx.compose.ui.semantics.contentDescription');
    use('androidx.compose.ui.semantics.semantics');
    use('dev.werewolfui.runtime.werewolfFocusRing');
    use('dev.werewolfui.runtime.werewolfHitArea');
    use('dev.werewolfui.runtime.werewolfPressScale');
    body.push('val interactionSource = remember { MutableInteractionSource() }');
    body.push('val pressed by interactionSource.collectIsPressedAsState()');
    body.push('val focusVisible by interactionSource.collectIsFocusedAsState()');
  }
  use('androidx.compose.ui.semantics.Role');
  use('androidx.compose.ui.semantics.clearAndSetSemantics');
  use('androidx.compose.ui.semantics.contentDescription');
  use('androidx.compose.ui.semantics.hideFromAccessibility');
  use('androidx.compose.ui.semantics.role');
  const stackModifier = [];
  if (press) {
    stackModifier.push(`val stackModifier = if (${press} != null) {`);
    stackModifier.push(`${indent(1)}modifier`);
    stackModifier.push(`${indent(2)}.let { base ->`);
    stackModifier.push(`${indent(3)}if (${stack.label}.isNotEmpty()) base.clearAndSetSemantics {`);
    stackModifier.push(`${indent(4)}role = Role.Button`);
    stackModifier.push(`${indent(4)}contentDescription = ${stack.label}`);
    stackModifier.push(`${indent(3)}} else base.semantics(mergeDescendants = true) {}`);
    stackModifier.push(`${indent(2)}}`);
    stackModifier.push(`${indent(2)}.clickable(interactionSource = interactionSource, indication = null, role = Role.Button, onClick = ${press})`);
    stackModifier.push(`${indent(2)}.werewolfHitArea()`);
    stackModifier.push(`${indent(2)}.werewolfFocusRing(focusVisible, CircleShape)`);
    stackModifier.push(`${indent(2)}.werewolfPressScale(pressed)`);
    stackModifier.push('} else {');
    stackModifier.push(`${indent(1)}modifier.clearAndSetSemantics {`);
    stackModifier.push(`${indent(2)}if (${stack.label}.isEmpty()) hideFromAccessibility() else {`);
    stackModifier.push(`${indent(3)}contentDescription = ${stack.label}`);
    stackModifier.push(`${indent(3)}role = Role.Image`);
    stackModifier.push(`${indent(2)}}`);
    stackModifier.push(`${indent(1)}}`);
    stackModifier.push('}');
  } else {
    stackModifier.push(`val stackModifier = modifier.clearAndSetSemantics {`);
    stackModifier.push(`${indent(1)}if (${stack.label}.isEmpty()) hideFromAccessibility() else {`);
    stackModifier.push(`${indent(2)}contentDescription = ${stack.label}`);
    stackModifier.push(`${indent(2)}role = Role.Image`);
    stackModifier.push(`${indent(1)}}`);
    stackModifier.push('}');
  }
  body.push(...stackModifier);
  const none = { pressed: false, hover: false, focus: false };
  const chain = (part) => modifierLines(model, use, new Map(), none, part, false);
  const withChain = (level, part, head = []) => {
    const lines = [...head, ...chain(part)];
    const out = [`${indent(level)}modifier = Modifier`];
    lines.forEach((line, index) => out.push(`${indent(level + 1)}${line}${index === lines.length - 1 ? ',' : ''}`));
    return out;
  };
  const gap = isNullable(model, root, 'gap') ? `(${value(root, 'gap')} ?: 0.dp)` : value(root, 'gap');
  if (isNullable(model, root, 'gap')) use('androidx.compose.ui.unit.dp');
  body.push('Row(');
  body.push(`${indent(1)}modifier = stackModifier,`);
  body.push(`${indent(1)}horizontalArrangement = Arrangement.spacedBy(${has(model, root, 'gap') ? gap : '0.dp'}),`);
  body.push(`${indent(1)}verticalAlignment = Alignment.CenterVertically,`);
  body.push(') {');
  body.push(`${indent(1)}repeat(shownCount) { index ->`);
  body.push(`${indent(2)}Box(`);
  body.push(...withChain(3, stack.item, ['.zIndex((shownCount - index).toFloat())']));
  body.push(`${indent(3)}contentAlignment = Alignment.Center,`);
  body.push(`${indent(2)}) {`);
  body.push(`${indent(3)}${stack.slot}(index)`);
  body.push(`${indent(2)}}`);
  body.push(`${indent(1)}}`);
  body.push(`${indent(1)}if (overflow > 0) {`);
  body.push(`${indent(2)}Box(`);
  body.push(...withChain(3, stack.item));
  body.push(`${indent(3)}contentAlignment = Alignment.Center,`);
  body.push(`${indent(2)}) {`);
  use('androidx.compose.ui.draw.clip');
  body.push(`${indent(3)}Box(`);
  body.push(...withChain(4, stack.more, [`.clip(${camel(stack.more)}Shape)`]));
  body.push(`${indent(4)}contentAlignment = Alignment.Center,`);
  body.push(`${indent(3)}) {`);
  const text = textLines({ kind: 'text', part: stack.more }, model, use, new Map(), null);
  for (const line of text) body.push(`${indent(4)}${line}`);
  body.push(`${indent(3)}}`);
  body.push(`${indent(2)}}`);
  body.push(`${indent(1)}}`);
  body.push('}');
  void warnings;
  return composable(model, params, body);
}

function emitCluster(source, version) {
  const warnings = new Set();
  const imports = new Set();
  const use = (name) => imports.add(name);
  const model = buildModel(source, warnings);
  for (const group of model.groups) typeImport(TYPES[group.property], use);
  const lines = [...enumLines(model), '', ...clusterLines(model, use, warnings)];
  if (lines.some((line) => /(?:^|[^\w.])\d+(?:\.\d+)? \*/.test(line))) use('androidx.compose.ui.unit.times');
  return {
    path: `android/${model.typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [...imports],
      body: lines,
    }),
    warnings: [...warnings].sort(),
  };
}

function clusterLines(model, use, warnings) {
  const { cluster } = model;
  const root = nodePart(model, model.ir.structure.root);
  use('androidx.compose.runtime.Composable');
  use('androidx.compose.ui.Modifier');
  use('androidx.compose.ui.Alignment');
  use('androidx.compose.foundation.layout.Box');
  use('androidx.compose.foundation.layout.fillMaxSize');
  use('androidx.compose.ui.semantics.Role');
  use('androidx.compose.ui.semantics.clearAndSetSemantics');
  use('androidx.compose.ui.semantics.contentDescription');
  use('androidx.compose.ui.semantics.hideFromAccessibility');
  use('androidx.compose.ui.semantics.role');
  use('dev.werewolfui.runtime.LocalWerewolf');
  use('dev.werewolfui.runtime.WerewolfCluster');
  use('dev.werewolfui.runtime.werewolfClusterMoreText');
  const enums = Object.entries(model.ir.props ?? {}).filter(([, prop]) => prop.type === 'enum');
  const labelRequired = model.ir.props?.[cluster.label]?.required === true;
  const labelParam = labelRequired ? `${cluster.label}: String,` : `${cluster.label}: String = "",`;
  const params = [
    `${cluster.count}: Int,`,
    labelParam,
    'modifier: Modifier = Modifier,',
    ...enums.map(([name, prop]) => `${name}: ${enumTypeName(model, name)} = ${enumTypeName(model, name)}.${kotlinEnumCase(String(prop.default ?? prop.values[0]))},`),
    `${cluster.slot}: @Composable (Int) -> Unit,`,
  ];
  const body = ['val t = LocalWerewolf.current'];
  for (const group of model.groups) body.push(...propertyLines(model, group, use));
  body.push(...shapeLines(model, use));
  body.push(`val clusterModifier = modifier.clearAndSetSemantics {`);
  body.push(`${indent(1)}if (${cluster.label}.isEmpty()) hideFromAccessibility() else {`);
  body.push(`${indent(2)}contentDescription = ${cluster.label}`);
  body.push(`${indent(2)}role = Role.Image`);
  body.push(`${indent(1)}}`);
  body.push('}');
  const none = { pressed: false, hover: false, focus: false };
  const chain = (part) => modifierLines(model, use, new Map(), none, part, false);
  const rootSize = has(model, root, 'width') ? (isNullable(model, root, 'width') ? `(${value(root, 'width')} ?: t.spacing2xl)` : value(root, 'width')) : 't.spacing2xl';
  const hasSm = model.ir.props?.size?.values?.includes('sm');
  const hasLg = model.ir.props?.size?.values?.includes('lg');
  const sizeType = model.ir.props?.size ? enumTypeName(model, 'size') : null;
  const showText = hasSm && sizeType ? `size != ${sizeType}.Sm` : 'true';
  const showPlus = hasLg && sizeType ? `size == ${sizeType}.Lg` : 'true';
  body.push('WerewolfCluster(');
  body.push(`${indent(1)}count = ${cluster.count},`);
  body.push(`${indent(1)}rootSize = ${rootSize},`);
  body.push(`${indent(1)}ringWidth = t.spacing2xs,`);
  body.push(`${indent(1)}ringColor = t.colorBackgroundPage,`);
  body.push(`${indent(1)}showText = ${showText},`);
  body.push(`${indent(1)}modifier = clusterModifier,`);
  body.push(`${indent(1)}tile = ${cluster.slot},`);
  body.push(`${indent(1)}more = { rest ->`);
  const moreLines = chain(cluster.more);
  body.push(`${indent(2)}Box(`);
  body.push(`${indent(3)}modifier = Modifier`);
  body.push(`${indent(4)}.fillMaxSize()`);
  moreLines.forEach((line, index) => body.push(`${indent(4)}${line}${index === moreLines.length - 1 ? ',' : ''}`));
  body.push(`${indent(3)}contentAlignment = Alignment.Center,`);
  body.push(`${indent(2)}) {`);
  const text = textLines({ kind: 'text', part: cluster.more, showText, showPlus }, model, use, new Map(), null);
  for (const line of text) body.push(`${indent(3)}${line}`);
  body.push(`${indent(2)}}`);
  body.push(`${indent(1)}},`);
  body.push(')');
  void warnings;
  return composable(model, params, body);
}

function emitCells(source, version) {
  const warnings = new Set();
  const imports = new Set();
  const use = (name) => imports.add(name);
  const model = buildModel(withoutPressStates(source), warnings);
  for (const group of model.groups) typeImport(TYPES[group.property], use);
  const lines = [...enumLines(model), '', ...cellsLines(model, use, warnings)];
  return {
    path: `android/${model.typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [...imports],
      body: lines,
    }),
    warnings: [...warnings].sort(),
  };
}

function cellsLines(model, use, warnings) {
  const { cells } = model;
  const root = nodePart(model, model.ir.structure.root);
  const group = cells.group;
  const cell = cells.cell;
  const caret = cells.caret;
  const separator = cells.separator;
  const field = cells.field;
  const hasGroup = (part, property) => model.groups.some((entry) => entry.part === part && entry.property === property);
  const propVar = (part, property) => `${camel(part)}${pascal(property)}`;
  use('androidx.compose.foundation.background');
  use(model.ir.disabledDashed?.includes(cell) ? 'dev.werewolfui.runtime.werewolfBorder' : 'androidx.compose.foundation.border');
  use('androidx.compose.foundation.interaction.MutableInteractionSource');
  use('androidx.compose.foundation.interaction.collectIsFocusedAsState');
  use('androidx.compose.foundation.layout.Arrangement');
  use('androidx.compose.foundation.layout.Box');
  use('androidx.compose.foundation.layout.Row');
  use('androidx.compose.foundation.layout.defaultMinSize');
  use('androidx.compose.foundation.layout.height');
  use('androidx.compose.foundation.layout.width');
  use('androidx.compose.foundation.shape.RoundedCornerShape');
  use('dev.werewolfui.runtime.werewolfCornerShape');
  use('androidx.compose.foundation.text.BasicText');
  use('androidx.compose.foundation.text.BasicTextField');
  use('androidx.compose.foundation.text.KeyboardOptions');
  use('androidx.compose.runtime.Composable');
  use('androidx.compose.runtime.getValue');
  use('androidx.compose.runtime.remember');
  use('androidx.compose.ui.Alignment');
  use('androidx.compose.ui.Modifier');
  use('androidx.compose.ui.autofill.ContentType');
  use('androidx.compose.ui.graphics.Color');
  use('androidx.compose.ui.graphics.SolidColor');
  use('androidx.compose.ui.semantics.clearAndSetSemantics');
  use('androidx.compose.ui.semantics.contentType');
  use('androidx.compose.ui.semantics.semantics');
  use('androidx.compose.ui.text.TextStyle');
  use('androidx.compose.ui.text.input.KeyboardType');
  use('androidx.compose.ui.unit.dp');
  use('androidx.compose.ui.zIndex');
  use('dev.werewolfui.runtime.LocalWerewolf');
  use('dev.werewolfui.runtime.LocalWerewolfFonts');
  use('dev.werewolfui.runtime.LocalWerewolfStrings');
  use('dev.werewolfui.runtime.WerewolfFontRole');
  if (hasGroup(cell, 'ring-color')) use(hasGroup(cell, 'ring-width') ? 'dev.werewolfui.runtime.werewolfRing' : 'dev.werewolfui.runtime.werewolfFocusRing');
  use('dev.werewolfui.runtime.werewolfHitArea');
  use('androidx.compose.ui.semantics.contentDescription');
  if (hasGroup(group, 'box-shadow')) use('dev.werewolfui.runtime.werewolfShadow');
  const lengthDefault = Number(model.ir.props?.[cells.length]?.default ?? 6);
  const params = [
    `${cells.prop}: String,`,
    `${cells.event}: (String) -> Unit,`,
    ...(cells.complete ? [`${cells.complete}: ((String) -> Unit)? = null,`] : []),
    'modifier: Modifier = Modifier,',
    `${cells.length}: Int = ${lengthDefault},`,
  ];
  for (const [name, prop] of Object.entries(model.ir.props ?? {}).sort(([a], [b]) => a.localeCompare(b))) {
    if (name === cells.prop || name === cells.event || name === cells.complete || name === cells.length) continue;
    if (prop.type === 'enum') {
      const type = enumTypeName(model, name);
      params.push(`${name}: ${type} = ${type}.${kotlinEnumCase(String(prop.default ?? prop.values[0]))},`);
    } else if (prop.type === 'boolean') {
      const kotlinName = name === 'disabled' ? 'enabled' : name;
      const defaultVal = name === 'disabled' ? !prop.default : Boolean(prop.default);
      params.push(`${kotlinName}: Boolean = ${defaultVal},`);
    }
  }
  const body = [
    'val t = LocalWerewolf.current',
    'val codeLabel = LocalWerewolfStrings.current.verificationCode',
    'val interactionSource = remember { MutableInteractionSource() }',
    'val focusVisible by interactionSource.collectIsFocusedAsState()',
  ];
  for (const entry of model.groups) body.push(...propertyLines(model, entry, use));
  body.push(...shapeLines(model, use));
  const patternType = cells.pattern ? enumTypeName(model, cells.pattern) : null;
  const variantType = cells.variant ? enumTypeName(model, cells.variant) : null;
  const filterExpr = patternType
    ? `if (${cells.pattern} == ${patternType}.Numeric) raw.filter { it.isDigit() } else raw.filter { it.isLetterOrDigit() }`
    : `raw.filter { it.isDigit() }`;
  body.push(`fun filterCode(raw: String): String = (${filterExpr}).take(${cells.length}.coerceAtLeast(0))`);
  body.push(`val current = filterCode(${cells.prop})`);
  body.push(`val count = ${cells.length}.coerceAtLeast(0)`);
  body.push('val activeIndex = if (focusVisible && count > 0) current.length.coerceAtMost(count - 1) else -1');
  body.push('val caretIndex = if (focusVisible && current.length < count) current.length else -1');
  body.push('val splitAt = (count + 1) shr 1');
  if (variantType) {
    body.push(`val ranges = if (${cells.variant} == ${variantType}.Split && count > 1) listOf(0 until splitAt, splitAt until count) else listOf(0 until count)`);
  } else {
    body.push('val ranges = listOf(0 until count)');
  }
  const rootGap = hasGroup(root, 'gap') ? propVar(root, 'gap') : '0.dp';
  const cellBorderWidth = hasGroup(cell, 'border-width') ? propVar(cell, 'border-width') : '0.dp';
  const cellRadius = hasGroup(cell, 'border-radius') ? propVar(cell, 'border-radius') : '0.dp';
  const cellBorder = hasGroup(cell, 'border-color') ? propVar(cell, 'border-color') : 't.colorBorderStrong';
  const cellBgGroup = model.groups.find((entry) => entry.part === cell && entry.property === 'background-color');
  const cellBg = !cellBgGroup
    ? 't.colorBackgroundRaised'
    : treeHasNull(groupTree(model, cellBgGroup))
      ? `(${propVar(cell, 'background-color')} ?: Color.Transparent)`
      : propVar(cell, 'background-color');
  const invalidCond = model.ir.props?.invalid ? ' || invalid' : '';
  const cellFontFamily = hasGroup(cell, 'font-family') ? fontFamilyExpression(model, cell) : 'LocalWerewolfFonts.current.resolve(WerewolfFontRole.Sans)';
  const fieldFontFamily = field && hasGroup(field, 'font-family') ? fontFamilyExpression(model, field) : cellFontFamily;
  body.push('Box(modifier = modifier.werewolfHitArea(), contentAlignment = Alignment.Center) {');
  body.push(`${indent(1)}Row(`);
  body.push(`${indent(2)}horizontalArrangement = Arrangement.spacedBy(${rootGap}),`);
  body.push(`${indent(2)}verticalAlignment = Alignment.CenterVertically,`);
  body.push(`${indent(2)}modifier = Modifier.clearAndSetSemantics {},`);
  body.push(`${indent(1)}) {`);
  body.push(`${indent(2)}ranges.forEachIndexed { groupIndex, range ->`);
  if (separator) {
    const sepColor = hasGroup(separator, 'border-color') ? propVar(separator, 'border-color') : 't.colorBorderStrong';
    const sepHeight = hasGroup(separator, 'border-top-width') ? propVar(separator, 'border-top-width') : 't.borderWidth';
    body.push(`${indent(3)}if (groupIndex > 0) {`);
    body.push(`${indent(4)}Box(modifier = Modifier.width(${rootGap}).height(${sepHeight}).background(${sepColor}))`);
    body.push(`${indent(3)}}`);
  }
  const groupShadowMod = hasGroup(group, 'box-shadow')
    ? `if (enabled) Modifier.werewolfShadow(${propVar(group, 'box-shadow')}, werewolfCornerShape(${cellRadius})) else Modifier`
    : 'Modifier';
  body.push(`${indent(3)}Row(`);
  body.push(`${indent(4)}horizontalArrangement = Arrangement.spacedBy(-${cellBorderWidth}),`);
  body.push(`${indent(4)}verticalAlignment = Alignment.CenterVertically,`);
  body.push(`${indent(4)}modifier = ${groupShadowMod},`);
  body.push(`${indent(3)}) {`);
  body.push(`${indent(4)}for (index in range) {`);
  body.push(`${indent(5)}val isFirst = index == range.first`);
  body.push(`${indent(5)}val isLast = index == range.last`);
  body.push(`${indent(5)}val isActive = focusVisible && index == activeIndex`);
  body.push(`${indent(5)}val cellShape = werewolfCornerShape(topStart = if (isFirst) ${cellRadius} else 0.dp, topEnd = if (isLast) ${cellRadius} else 0.dp, bottomEnd = if (isLast) ${cellRadius} else 0.dp, bottomStart = if (isFirst) ${cellRadius} else 0.dp)`);
  body.push(`${indent(5)}val borderPaint = if (isActive || !enabled${invalidCond}) ${cellBorder} else t.colorBorderStrong`);
  body.push(`${indent(5)}Box(`);
  body.push(`${indent(6)}modifier = Modifier`);
  body.push(`${indent(7)}.zIndex(if (isActive) 1f else 0f)`);
  if (hasGroup(cell, 'width') && hasGroup(cell, 'height')) {
    body.push(`${indent(7)}.defaultMinSize(minWidth = ${propVar(cell, 'width')}, minHeight = ${propVar(cell, 'height')})`);
  }
  if (hasGroup(cell, 'ring-color')) {
    body.push(hasGroup(cell, 'ring-width')
      ? `${indent(7)}.werewolfRing(if (isActive) ${propVar(cell, 'ring-color')} else null, ${propVar(cell, 'ring-width')}, cellShape)`
      : `${indent(7)}.werewolfFocusRing(if (isActive) ${propVar(cell, 'ring-color')} else null, cellShape)`);
  }
  body.push(`${indent(7)}.background(if (enabled) ${cellBg} else Color.Transparent, cellShape)`);
  body.push(model.ir.disabledDashed?.includes(cell)
    ? `${indent(7)}.werewolfBorder(${cellBorderWidth}, borderPaint, cellShape, dashed = !enabled),`
    : `${indent(7)}.border(${cellBorderWidth}, borderPaint, cellShape),`);
  body.push(`${indent(6)}contentAlignment = Alignment.Center,`);
  body.push(`${indent(5)}) {`);
  body.push(`${indent(6)}if (index < current.length) {`);
  body.push(`${indent(7)}BasicText(`);
  body.push(`${indent(8)}text = current[index].toString(),`);
  body.push(`${indent(8)}style = TextStyle(`);
  if (hasGroup(cell, 'color')) body.push(`${indent(9)}color = ${propVar(cell, 'color')},`);
  if (hasGroup(cell, 'font-size')) body.push(`${indent(9)}fontSize = ${propVar(cell, 'font-size')},`);
  body.push(`${indent(9)}fontFamily = ${cellFontFamily},`);
  body.push(`${indent(9)}fontFeatureSettings = "tnum",`);
  body.push(`${indent(8)}),`);
  body.push(`${indent(7)})`);
  body.push(`${indent(6)}} else if (index == caretIndex) {`);
  const caretColor = hasGroup(caret, 'background-color') ? propVar(caret, 'background-color') : 't.colorAccent';
  const caretRadius = hasGroup(caret, 'border-radius') ? propVar(caret, 'border-radius') : 't.radiusInner';
  const caretHeight = hasGroup(cell, 'height') ? `${propVar(cell, 'height')} / (1 + 1)` : 't.sizeElementLg / (1 + 1)';
  body.push(`${indent(7)}Box(modifier = Modifier.width(${cellBorderWidth} + ${cellBorderWidth}).height(${caretHeight}).background(${caretColor}, RoundedCornerShape(${caretRadius})))`);
  body.push(`${indent(6)}}`);
  body.push(`${indent(5)}}`);
  body.push(`${indent(4)}}`);
  body.push(`${indent(3)}}`);
  body.push(`${indent(2)}}`);
  body.push(`${indent(1)}}`);
  const keyboardExpr = patternType
    ? `if (${cells.pattern} == ${patternType}.Numeric) KeyboardType.Number else KeyboardType.Ascii`
    : 'KeyboardType.Number';
  body.push(`${indent(1)}BasicTextField(`);
  body.push(`${indent(2)}value = current,`);
  body.push(`${indent(2)}onValueChange = { raw ->`);
  body.push(`${indent(3)}val next = filterCode(raw)`);
  body.push(`${indent(3)}if (next != current) {`);
  body.push(`${indent(4)}${cells.event}(next)`);
  if (cells.complete) {
    body.push(`${indent(4)}if (next.length == count && current.length < count) ${cells.complete}?.invoke(next)`);
  }
  body.push(`${indent(3)}}`);
  body.push(`${indent(2)}},`);
  body.push(`${indent(2)}modifier = Modifier`);
  body.push(`${indent(3)}.matchParentSize()`);
  body.push(`${indent(3)}.semantics { contentType = ContentType.SmsOtpCode; contentDescription = codeLabel },`);
  body.push(`${indent(2)}enabled = enabled,`);
  body.push(`${indent(2)}singleLine = true,`);
  body.push(`${indent(2)}cursorBrush = SolidColor(Color.Transparent),`);
  body.push(`${indent(2)}textStyle = TextStyle(`);
  body.push(`${indent(3)}color = Color.Transparent,`);
  if (field && hasGroup(field, 'font-size')) body.push(`${indent(3)}fontSize = ${propVar(field, 'font-size')},`);
  body.push(`${indent(3)}fontFamily = ${fieldFontFamily},`);
  body.push(`${indent(2)}),`);
  body.push(`${indent(2)}keyboardOptions = KeyboardOptions(keyboardType = ${keyboardExpr}),`);
  body.push(`${indent(2)}interactionSource = interactionSource,`);
  body.push(`${indent(1)})`);
  body.push('}');
  void warnings;
  return composable(model, params, body);
}

function findKotlinNode(node, predicate) {
  if (!node) return null;
  if (predicate(node)) return node;
  for (const child of node.children ?? []) {
    const found = findKotlinNode(child, predicate);
    if (found) return found;
  }
  return null;
}

function emitRate(ir, version) {
  const rate = rateOf(ir);
  const typeName = publicType(ir.name);
  const sizeType = `${typeName}Size`;
  const imports = [
    'androidx.compose.runtime.Composable',
    'androidx.compose.ui.Modifier',
    'dev.werewolfui.runtime.WerewolfRatingControl',
    'dev.werewolfui.runtime.WerewolfRatingStyleSize',
    'dev.werewolfui.runtime.werewolfHitArea',
  ];
  const lines = [
    `enum class ${sizeType} {`,
    ...(ir.props?.[rate.size]?.values ?? ['sm', 'md', 'lg']).map((v) => `${indent(1)}${kotlinEnumCase(v)},`),
    '}',
    '',
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}${rate.prop}: Int? = null,`,
    `${indent(1)}${rate.fallback}: Int = ${Number(ir.props?.[rate.fallback]?.default ?? 0)},`,
    `${indent(1)}${rate.event}: ((Int) -> Unit)? = null,`,
    `${indent(1)}${rate.max}: Int = ${Number(ir.props?.[rate.max]?.default ?? 5)},`,
    `${indent(1)}${rate.size}: ${sizeType} = ${sizeType}.${kotlinEnumCase(String(ir.props?.[rate.size]?.default ?? 'md'))},`,
    `${indent(1)}${rate.readOnly}: Boolean = false,`,
    `${indent(1)}enabled: Boolean = true,`,
    `${indent(1)}${rate.label}: String = "",`,
    ') {',
    `${indent(1)}val sizeStep = when (${rate.size}) {`,
    `${indent(2)}${sizeType}.Sm -> WerewolfRatingStyleSize.Sm`,
    `${indent(2)}${sizeType}.Md -> WerewolfRatingStyleSize.Md`,
    `${indent(2)}${sizeType}.Lg -> WerewolfRatingStyleSize.Lg`,
    `${indent(1)}}`,
    `${indent(1)}WerewolfRatingControl(`,
    `${indent(2)}value = ${rate.prop},`,
    `${indent(2)}defaultValue = ${rate.fallback},`,
    `${indent(2)}onValueChange = ${rate.event},`,
    `${indent(2)}max = ${rate.max},`,
    `${indent(2)}size = sizeStep,`,
    `${indent(2)}readOnly = ${rate.readOnly},`,
    `${indent(2)}enabled = enabled,`,
    `${indent(2)}label = ${rate.label},`,
    `${indent(2)}modifier = modifier.werewolfHitArea(),`,
    `${indent(1)})`,
    '}',
  ];
  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body: lines,
    }),
    warnings: [],
  };
}
function emitNavigate(ir, version) {
  const nav = navigateOf(ir);
  const typeName = publicType(ir.name);
  const imports = [
    'androidx.compose.runtime.Composable',
    'androidx.compose.ui.Modifier',
    'dev.werewolfui.runtime.LocalWerewolfStrings',
    'dev.werewolfui.runtime.WerewolfBreadcrumbControl',
    'dev.werewolfui.runtime.WerewolfBreadcrumbItem',
  ];
  const lines = [
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}${nav.items}: List<WerewolfBreadcrumbItem>,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}${nav.label}: String = LocalWerewolfStrings.current.breadcrumb,`,
    `${indent(1)}${nav.maxItems}: Int? = null,`,
    ') {',
    `${indent(1)}WerewolfBreadcrumbControl(`,
    `${indent(2)}items = ${nav.items},`,
    `${indent(2)}label = ${nav.label},`,
    `${indent(2)}maxItems = ${nav.maxItems},`,
    `${indent(2)}modifier = modifier,`,
    `${indent(1)})`,
    '}',
  ];
  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body: lines,
    }),
    warnings: [],
  };
}

function emitPaginate(ir, version) {
  const pag = paginateOf(ir);
  const typeName = publicType(ir.name);
  const imports = [
    'androidx.compose.runtime.Composable',
    'androidx.compose.ui.Modifier',
    'dev.werewolfui.runtime.LocalWerewolfStrings',
    'dev.werewolfui.runtime.WerewolfPaginationControl',
  ];
  const lines = [
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}${pag.page}: Int,`,
    `${indent(1)}${pag.pageCount}: Int,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}${pag.event}: ((Int) -> Unit)? = null,`,
    `${indent(1)}${pag.siblingCount}: Int = 1,`,
    `${indent(1)}${pag.label}: String = LocalWerewolfStrings.current.pagination,`,
    `${indent(1)}${pag.previousLabel}: String = LocalWerewolfStrings.current.previous,`,
    `${indent(1)}${pag.nextLabel}: String = LocalWerewolfStrings.current.next,`,
    ') {',
    `${indent(1)}WerewolfPaginationControl(`,
    `${indent(2)}page = ${pag.page},`,
    `${indent(2)}pageCount = ${pag.pageCount},`,
    `${indent(2)}onPageChange = ${pag.event},`,
    `${indent(2)}siblingCount = ${pag.siblingCount},`,
    `${indent(2)}label = ${pag.label},`,
    `${indent(2)}previousLabel = ${pag.previousLabel},`,
    `${indent(2)}nextLabel = ${pag.nextLabel},`,
    `${indent(2)}modifier = modifier,`,
    `${indent(1)})`,
    '}',
  ];
  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body: lines,
    }),
    warnings: [],
  };
}

function emitSort(ir, version) {
  const sort = sortOf(ir);
  const typeName = publicType(ir.name);
  const sizeType = `${typeName}Size`;
  const imports = [
    'androidx.compose.runtime.Composable',
    'androidx.compose.ui.Modifier',
    'dev.werewolfui.runtime.WerewolfSortableItem',
    'dev.werewolfui.runtime.WerewolfSortableListControl',
    'dev.werewolfui.runtime.WerewolfSortableListStyleSize',
  ];
  const lines = [
    `enum class ${sizeType} { Sm, Md }`,
    '',
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}${sort.label}: String,`,
    `${indent(1)}${sort.items}: List<WerewolfSortableItem>,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}${sort.prop}: List<String>? = null,`,
    `${indent(1)}${sort.default}: List<String>? = null,`,
    `${indent(1)}${sort.event}: ((List<String>) -> Unit)? = null,`,
    `${indent(1)}${sort.size}: ${sizeType} = ${sizeType}.Md,`,
    `${indent(1)}${sort.disabled}: Boolean = false,`,
    ') {',
    `${indent(1)}WerewolfSortableListControl(`,
    `${indent(2)}items = ${sort.items},`,
    `${indent(2)}value = ${sort.prop},`,
    `${indent(2)}defaultValue = ${sort.default},`,
    `${indent(2)}onValueChange = ${sort.event},`,
    `${indent(2)}size = if (${sort.size} == ${sizeType}.Sm) WerewolfSortableListStyleSize.Sm else WerewolfSortableListStyleSize.Md,`,
    `${indent(2)}disabled = ${sort.disabled},`,
    `${indent(2)}label = ${sort.label},`,
    `${indent(2)}modifier = modifier,`,
    `${indent(1)})`,
    '}',
  ];
  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body: lines,
    }),
    warnings: [],
  };
}

function emitTokenize(ir, version) {
  const tok = tokenizeOf(ir);
  const typeName = publicType(ir.name);
  const sizeType = `${typeName}Size`;
  const imports = [
    'androidx.compose.runtime.Composable',
    'androidx.compose.ui.Modifier',
    'dev.werewolfui.runtime.WerewolfTokenizerChipContent',
    'dev.werewolfui.runtime.WerewolfTokenizerControl',
    'dev.werewolfui.runtime.WerewolfTokenizerSizeStep',
    'dev.werewolfui.runtime.werewolfHitArea',
  ];
  const lines = [
    `enum class ${sizeType} {`,
    ...(ir.props?.[tok.size]?.values ?? ['sm', 'md', 'lg', 'xl']).map((s) => `${indent(1)}${kotlinEnumCase(s)},`),
    '}',
    '',
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}${tok.label}: String = "",`,
    `${indent(1)}${tok.prop}: List<String>? = null,`,
    `${indent(1)}${tok.default}: List<String> = emptyList(),`,
    `${indent(1)}${tok.event}: ((List<String>) -> Unit)? = null,`,
    `${indent(1)}${tok.placeholder}: String = "",`,
    `${indent(1)}${tok.size}: ${sizeType} = ${sizeType}.${kotlinEnumCase(String(ir.props?.[tok.size]?.default ?? 'md'))},`,
    `${indent(1)}${tok.max}: Int? = null,`,
    `${indent(1)}enabled: Boolean = true,`,
    `${indent(1)}${tok.invalid}: Boolean = false,`,
    ') {',
    `${indent(1)}val sizeStep = when (${tok.size}) {`,
    `${indent(2)}${sizeType}.Sm -> WerewolfTokenizerSizeStep.Sm`,
    `${indent(2)}${sizeType}.Md -> WerewolfTokenizerSizeStep.Md`,
    `${indent(2)}${sizeType}.Lg -> WerewolfTokenizerSizeStep.Lg`,
    `${indent(2)}${sizeType}.Xl -> WerewolfTokenizerSizeStep.Xl`,
    `${indent(1)}}`,
    `${indent(1)}WerewolfTokenizerControl(`,
    `${indent(2)}label = ${tok.label},`,
    `${indent(2)}value = ${tok.prop},`,
    `${indent(2)}defaultValue = ${tok.default},`,
    `${indent(2)}onValueChange = ${tok.event},`,
    `${indent(2)}placeholder = ${tok.placeholder},`,
    `${indent(2)}size = sizeStep,`,
    `${indent(2)}maxCount = ${tok.max},`,
    `${indent(2)}enabled = enabled,`,
    `${indent(2)}invalid = ${tok.invalid},`,
    `${indent(2)}modifier = modifier.werewolfHitArea(),`,
    `${indent(2)}renderToken = { token, onRemove, isEnabled ->`,
    `${indent(3)}WerewolfToken(color = WerewolfTokenColor.Gray) {`,
    `${indent(4)}WerewolfTokenizerChipContent(label = token, canRemove = isEnabled, onRemove = onRemove)`,
    `${indent(3)}}`,
    `${indent(2)}},`,
    `${indent(1)})`,
    '}',
  ];
  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body: lines,
    }),
    warnings: [],
  };
}

function emitColor(ir, version) {
  const color = colorOf(ir);
  const typeName = publicType(ir.name);
  const variantType = `${typeName}Variant`;
  const sizeType = `${typeName}Size`;
  const imports = [
    'androidx.compose.runtime.Composable',
    'androidx.compose.ui.Modifier',
    'dev.werewolfui.runtime.LocalWerewolfStrings',
    'dev.werewolfui.runtime.WerewolfColorPickerControl',
    'dev.werewolfui.runtime.WerewolfColorPickerMode',
    'dev.werewolfui.runtime.WerewolfColorPickerSizeStep',
    'dev.werewolfui.runtime.werewolfHitArea',
  ];
  const lines = [
    `enum class ${variantType} {`,
    ...(ir.props?.[color.variant]?.values ?? ['input', 'swatch', 'inline']).map((v) => `${indent(1)}${kotlinEnumCase(v)},`),
    '}',
    '',
    `enum class ${sizeType} {`,
    ...(ir.props?.[color.size]?.values ?? ['sm', 'md', 'lg', 'xl']).map((s) => `${indent(1)}${kotlinEnumCase(s)},`),
    '}',
    '',
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}${color.label}: String = "",`,
    `${indent(1)}${color.prop}: String? = null,`,
    `${indent(1)}${color.default}: String = "",`,
    `${indent(1)}${color.event}: ((String) -> Unit)? = null,`,
    `${indent(1)}${color.commit}: ((String) -> Unit)? = null,`,
    `${indent(1)}${color.open}: Boolean? = null,`,
    `${indent(1)}${color.defaultOpen}: Boolean = false,`,
    `${indent(1)}${color.onOpenChange}: ((Boolean) -> Unit)? = null,`,
    `${indent(1)}${color.variant}: ${variantType} = ${variantType}.${kotlinEnumCase(String(ir.props?.[color.variant]?.default ?? 'input'))},`,
    `${indent(1)}${color.size}: ${sizeType} = ${sizeType}.${kotlinEnumCase(String(ir.props?.[color.size]?.default ?? 'md'))},`,
    `${indent(1)}${color.triggerLabel}: String? = null,`,
    `${indent(1)}${color.swatches}: List<String> = emptyList(),`,
    `${indent(1)}${color.showHexField}: Boolean = true,`,
    `${indent(1)}${color.areaLabel}: String = LocalWerewolfStrings.current.colorArea,`,
    `${indent(1)}${color.hueLabel}: String = LocalWerewolfStrings.current.colorHue,`,
    `${indent(1)}${color.hexLabel}: String = LocalWerewolfStrings.current.colorHex,`,
    `${indent(1)}${color.hexPlaceholder}: String? = null,`,
    `${indent(1)}${color.hexError}: String? = null,`,
    `${indent(1)}${color.title}: String? = null,`,
    `${indent(1)}enabled: Boolean = true,`,
    `${indent(1)}${color.invalid}: Boolean = false,`,
    ') {',
    `${indent(1)}val mode = when (${color.variant}) {`,
    `${indent(2)}${variantType}.Input -> WerewolfColorPickerMode.Input`,
    `${indent(2)}${variantType}.Swatch -> WerewolfColorPickerMode.Swatch`,
    `${indent(2)}${variantType}.Inline -> WerewolfColorPickerMode.Inline`,
    `${indent(1)}}`,
    `${indent(1)}val sizeStep = when (${color.size}) {`,
    `${indent(2)}${sizeType}.Sm -> WerewolfColorPickerSizeStep.Sm`,
    `${indent(2)}${sizeType}.Md -> WerewolfColorPickerSizeStep.Md`,
    `${indent(2)}${sizeType}.Lg -> WerewolfColorPickerSizeStep.Lg`,
    `${indent(2)}${sizeType}.Xl -> WerewolfColorPickerSizeStep.Xl`,
    `${indent(1)}}`,
    `${indent(1)}WerewolfColorPickerControl(`,
    `${indent(2)}label = ${color.label},`,
    `${indent(2)}value = ${color.prop},`,
    `${indent(2)}defaultValue = ${color.default},`,
    `${indent(2)}onValueChange = ${color.event},`,
    `${indent(2)}onValueCommit = ${color.commit},`,
    `${indent(2)}open = ${color.open},`,
    `${indent(2)}defaultOpen = ${color.defaultOpen},`,
    `${indent(2)}onOpenChange = ${color.onOpenChange},`,
    `${indent(2)}mode = mode,`,
    `${indent(2)}size = sizeStep,`,
    `${indent(2)}triggerLabel = ${color.triggerLabel},`,
    `${indent(2)}swatches = ${color.swatches},`,
    `${indent(2)}showHexField = ${color.showHexField},`,
    `${indent(2)}areaLabel = ${color.areaLabel},`,
    `${indent(2)}hueLabel = ${color.hueLabel},`,
    `${indent(2)}hexLabel = ${color.hexLabel},`,
    `${indent(2)}hexPlaceholder = ${color.hexPlaceholder},`,
    `${indent(2)}hexError = ${color.hexError},`,
    `${indent(2)}title = ${color.title},`,
    `${indent(2)}enabled = enabled,`,
    `${indent(2)}invalid = ${color.invalid},`,
    `${indent(2)}modifier = modifier.werewolfHitArea(),`,
    `${indent(1)})`,
    '}',
  ];
  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body: lines,
    }),
    warnings: [],
  };
}

function emitRange(source, version) {
  const range = rangeOf(source);
  const warnings = new Set();
  const imports = new Set();
  const use = (name) => imports.add(name);
  const model = buildModel(source, warnings);
  const typeName = model.typeName;
  const { prop, fallback, event, commit, min, max, step, variant, steps, label, haptics } = range;
  const variantType = enumTypeName(model, variant);
  const variantDefault = kotlinEnumCase(String(source.props[variant].default ?? source.props[variant].values[0]));
  const float = (number) => `${Number.isInteger(Number(number)) ? Number(number) : String(number)}f`;
  const defaultValue = float(source.props[fallback]?.default ?? 0);
  const minDefault = float(source.props[min]?.default ?? 0);
  const maxDefault = float(source.props[max]?.default ?? 100);
  const stepDefault = float(source.props[step]?.default ?? 1);
  const hapticsDefault = source.props[haptics]?.default === false ? 'false' : 'true';
  const groupOf = (part, property) => model.groups.find((group) => group.part === part && group.property === property);
  const nullableOf = (part, property) => {
    const group = groupOf(part, property);
    return group ? treeHasNull(groupTree(model, group)) : false;
  };
  const arg = (part, property, fallbackValue) => {
    if (!groupOf(part, property)) return fallbackValue;
    return nullableOf(part, property) ? `${value(part, property)} ?: ${fallbackValue}` : value(part, property);
  };
  const rangeFill = nullableOf('range', 'color') ? `${value('range', 'color')} ?: ${arg('range', 'background-color', 'Color.Transparent')}` : arg('range', 'background-color', 'Color.Transparent');

  for (const group of model.groups) typeImport(TYPES[group.property], use);
  use('androidx.compose.runtime.Composable');
  use('androidx.compose.runtime.getValue');
  use('androidx.compose.runtime.mutableStateOf');
  use('androidx.compose.runtime.remember');
  use('androidx.compose.runtime.setValue');
  use('androidx.compose.ui.Modifier');
  use('androidx.compose.ui.graphics.Color');
  use('dev.werewolfui.runtime.LocalWerewolf');
  use('dev.werewolfui.runtime.WerewolfFontRole');
  use('dev.werewolfui.runtime.WerewolfRange');
  use('dev.werewolfui.runtime.WerewolfSliderBubbleStyle');
  use('dev.werewolfui.runtime.WerewolfSliderControl');
  use('dev.werewolfui.runtime.WerewolfSliderStyle');
  use('dev.werewolfui.runtime.werewolfHitArea');
  const fontGroup = groupOf('value', 'font-family');
  const mono = fontGroup && JSON.stringify(groupTree(model, fontGroup)).includes('Mono');
  const lines = [...enumLines(model), '', '@Composable', `fun ${typeName}(`];
  lines.push(`${indent(1)}${label}: String,`);
  lines.push(`${indent(1)}modifier: Modifier = Modifier,`);
  lines.push(`${indent(1)}${prop}: Float? = null,`);
  lines.push(`${indent(1)}${fallback}: Float = ${defaultValue},`);
  lines.push(`${indent(1)}${event}: ((Float) -> Unit)? = null,`);
  if (commit) lines.push(`${indent(1)}${commit}: ((Float) -> Unit)? = null,`);
  lines.push(`${indent(1)}${min}: Float = ${minDefault},`);
  lines.push(`${indent(1)}${max}: Float = ${maxDefault},`);
  lines.push(`${indent(1)}${step}: Float = ${stepDefault},`);
  lines.push(`${indent(1)}${variant}: ${variantType} = ${variantType}.${variantDefault},`);
  if (haptics) lines.push(`${indent(1)}${haptics}: Boolean = ${hapticsDefault},`);
  lines.push(`${indent(1)}enabled: Boolean = true,`);
  lines.push(') {');
  const body = [
    'val t = LocalWerewolf.current',
    `var current by remember { mutableStateOf(${fallback}) }`,
    'var focusVisible by remember { mutableStateOf(false) }',
    `val resolved = WerewolfRange.clamp(${prop} ?: current, ${min}, ${max})`,
  ];
  for (const group of model.groups) body.push(...propertyLines(model, group, use));
  body.push('val bubble = WerewolfSliderBubbleStyle(');
  body.push(`${indent(1)}background = ${arg('value', 'background-color', 'Color.Transparent')},`);
  body.push(`${indent(1)}foreground = ${arg('value', 'color', 'Color.Transparent')},`);
  body.push(`${indent(1)}radius = ${arg('value', 'border-radius', '0.dp')},`);
  body.push(`${indent(1)}shadow = ${arg('value', 'box-shadow', 'emptyList()')},`);
  body.push(`${indent(1)}role = WerewolfFontRole.${mono ? 'Mono' : 'Sans'},`);
  body.push(`${indent(1)}fontSize = ${arg('value', 'font-size', '0.sp')},`);
  body.push(`${indent(1)}horizontalPadding = ${arg('value', 'padding-inline', '0.dp')},`);
  body.push(`${indent(1)}verticalPadding = ${arg('value', 'padding-block', '0.dp')},`);
  body.push(`${indent(1)}gap = ${arg('value', 'gap', '0.dp')},`);
  body.push(')');
  body.push('val style = WerewolfSliderStyle(');
  body.push(`${indent(1)}trackColor = ${arg('track', 'background-color', 'Color.Transparent')},`);
  body.push(`${indent(1)}rangeColor = ${rangeFill},`);
  body.push(`${indent(1)}trackHeight = ${arg('track', 'height', '0.dp')},`);
  body.push(`${indent(1)}trackBorderWidth = ${arg('track', 'border-width', '0.dp')},`);
  body.push(`${indent(1)}trackInsetShadow = ${arg('track', 'inset-shadow', 'emptyList()')},`);
  body.push(`${indent(1)}thumbColor = ${arg('thumb', 'background-color', 'Color.Transparent')},`);
  body.push(`${indent(1)}thumbBorderColor = ${arg('thumb', 'border-color', 'Color.Transparent')},`);
  body.push(`${indent(1)}thumbBorderWidth = ${arg('thumb', 'border-width', '0.dp')},`);
  body.push(`${indent(1)}thumbRadius = ${arg('thumb', 'border-radius', '0.dp')},`);
  body.push(`${indent(1)}thumbShadow = ${arg('thumb', 'box-shadow', 'emptyList()')},`);
  body.push(`${indent(1)}thumbWidth = ${arg('thumb', 'width', '0.dp')},`);
  body.push(`${indent(1)}thumbHeight = ${arg('thumb', 'height', '0.dp')},`);
  body.push(`${indent(1)}focusColor = ${groupOf('thumb', 'outline-color') ? value('thumb', 'outline-color') : 'null'},`);
  body.push(`${indent(1)}gripColor = ${arg('grip', 'color', 'Color.Transparent')},`);
  body.push(`${indent(1)}gripWidth = ${arg('grip', 'width', '0.dp')},`);
  body.push(`${indent(1)}gripHeight = ${arg('grip', 'height', '0.dp')},`);
  body.push(`${indent(1)}tickColor = ${arg('indicator', 'color', 'Color.Transparent')},`);
  body.push(`${indent(1)}tickActiveColor = ${rangeFill},`);
  body.push(`${indent(1)}tickWidth = ${arg('indicator', 'width', '0.dp')},`);
  body.push(`${indent(1)}tickHeight = ${arg('indicator', 'height', '0.dp')},`);
  body.push(`${indent(1)}tickGap = ${arg('indicator', 'gap', '0.dp')},`);
  body.push(`${indent(1)}bubble = bubble,`);
  body.push(')');
  body.push('WerewolfSliderControl(');
  body.push(`${indent(1)}label = ${label},`);
  body.push(`${indent(1)}value = resolved,`);
  body.push(`${indent(1)}lower = ${min},`);
  body.push(`${indent(1)}upper = ${max},`);
  body.push(`${indent(1)}step = ${step},`);
  body.push(`${indent(1)}snaps = ${variant} == ${variantType}.${kotlinEnumCase(steps)},`);
  body.push(`${indent(1)}haptics = ${haptics ?? 'false'},`);
  body.push(`${indent(1)}enabled = enabled,`);
  body.push(`${indent(1)}style = style,`);
  body.push(`${indent(1)}onFocusChange = { focusVisible = it },`);
  body.push(`${indent(1)}onChange = { next ->`);
  body.push(`${indent(2)}if (${prop} == null) current = next`);
  body.push(`${indent(2)}${event}?.invoke(next)`);
  body.push(`${indent(1)}},`);
  body.push(`${indent(1)}onCommit = { next -> ${commit ? `${commit}?.invoke(next)` : 'Unit'} },`);
  body.push(`${indent(1)}modifier = modifier.werewolfHitArea(),`);
  body.push(')');
  for (const line of body) lines.push(`${indent(1)}${line}`);
  lines.push('}');
  if (lines.some((line) => /\b0\.sp\b/.test(line))) use('androidx.compose.ui.unit.sp');
  if (lines.some((line) => /\b0\.dp\b/.test(line))) use('androidx.compose.ui.unit.dp');
  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [...imports],
      body: lines,
    }),
    warnings: [...warnings].sort(),
  };
}

function calendarOf(ir) {
  const visit = (node) => {
    if (!node) return false;
    if (node.kind === 'calendar') return true;
    return (node.children ?? []).some(visit);
  };
  return visit(ir?.structure?.root);
}

function calendarToken(source, state, part, property, fallback) {
  const combination = source.combinations.find((entry) => entry.state === state);
  const binding = combination?.bindings.find((entry) => entry.part === part && entry.property === property);
  if (!binding?.token) return fallback;
  return tokenReference(binding.token, { platform: 'kotlin', type: binding.type });
}

function emitCalendar(source, version) {
  const typeName = publicType(source.name);
  const modeType = `${typeName}Mode`;
  const modeDefault = kotlinEnumCase(String(source.props.mode?.default ?? 'single'));
  const imports = [
    'androidx.compose.runtime.Composable',
    'androidx.compose.runtime.getValue',
    'androidx.compose.runtime.mutableStateOf',
    'androidx.compose.runtime.remember',
    'androidx.compose.runtime.setValue',
    'androidx.compose.ui.Modifier',
    'dev.werewolfui.runtime.LocalWerewolf',
    'dev.werewolfui.runtime.LocalWerewolfStrings',
    'dev.werewolfui.runtime.WerewolfCalendarGrid',
    'dev.werewolfui.runtime.WerewolfCalendarStyle',
    'dev.werewolfui.runtime.WerewolfControlLatch',
    'dev.werewolfui.runtime.WerewolfDatePickerValue',
    'dev.werewolfui.runtime.rememberReduceMotion',
    'dev.werewolfui.runtime.werewolfHitArea',
  ];
  const useCalendar = (name) => { if (!imports.includes(name)) imports.push(name); };
  const startLabelDefault = localizedString(String(source.props.rangeStartLabel?.default ?? 'start of range'), useCalendar);
  const endLabelDefault = localizedString(String(source.props.rangeEndLabel?.default ?? 'end of range'), useCalendar);
  const lines = [
    `enum class ${modeType} {`,
    ...source.props.mode.values.map((entry) => `${indent(1)}${kotlinEnumCase(entry)},`),
    '}',
    '',
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}mode: ${modeType} = ${modeType}.${modeDefault},`,
    `${indent(1)}value: WerewolfDatePickerValue? = null,`,
    `${indent(1)}defaultValue: WerewolfDatePickerValue? = null,`,
    `${indent(1)}onValueChange: ((WerewolfDatePickerValue?) -> Unit)? = null,`,
    `${indent(1)}minDate: String? = null,`,
    `${indent(1)}maxDate: String? = null,`,
    `${indent(1)}weekStartsOn: Int? = null,`,
    `${indent(1)}enabled: Boolean = true,`,
    `${indent(1)}rangeStartLabel: String = ${startLabelDefault},`,
    `${indent(1)}rangeEndLabel: String = ${endLabelDefault},`,
    ') {',
    `${indent(1)}val t = LocalWerewolf.current`,
    `${indent(1)}val reduced = rememberReduceMotion()`,
    `${indent(1)}var current by remember { mutableStateOf(defaultValue) }`,
    `${indent(1)}val latch = remember { WerewolfControlLatch() }`,
    `${indent(1)}val style = WerewolfCalendarStyle(`,
    `${indent(2)}rootFontFamily = ${calendarToken(source, 'default', 'root', 'font-family', 't.fontFamilySans')},`,
    `${indent(2)}rootColor = ${calendarToken(source, 'default', 'root', 'color', 't.colorTextPrimary')},`,
    `${indent(2)}rootPadding = ${calendarToken(source, 'default', 'root', 'padding', 't.spacingMd')},`,
    `${indent(2)}labelFontSize = ${calendarToken(source, 'default', 'label', 'font-size', 't.fontSizeSm')},`,
    `${indent(2)}labelFontWeight = ${calendarToken(source, 'default', 'label', 'font-weight', 't.fontWeightMedium')},`,
    `${indent(2)}labelHeight = ${calendarToken(source, 'default', 'label', 'height', 't.sizeElementMd')},`,
    `${indent(2)}headFontSize = ${calendarToken(source, 'default', 'head', 'font-size', 't.fontSizeXs')},`,
    `${indent(2)}headFontWeight = ${calendarToken(source, 'default', 'head', 'font-weight', 't.fontWeightMedium')},`,
    `${indent(2)}headColor = ${calendarToken(source, 'default', 'head', 'color', 't.colorTextSecondary')},`,
    `${indent(2)}itemHeight = ${calendarToken(source, 'default', 'item', 'height', 't.sizeElementMd')},`,
    `${indent(2)}itemBorderWidth = ${calendarToken(source, 'default', 'item', 'border-width', 't.borderWidth')},`,
    `${indent(2)}itemRadius = ${calendarToken(source, 'default', 'item', 'border-radius', 't.radiusElement')},`,
    `${indent(2)}itemFontSize = ${calendarToken(source, 'default', 'item', 'font-size', 't.fontSizeSm')},`,
    `${indent(2)}itemFontWeight = ${calendarToken(source, 'default', 'item', 'font-weight', 't.fontWeightMedium')},`,
    `${indent(2)}itemHoverOverlay = ${calendarToken(source, 'hover', 'item', 'overlay', 't.colorOverlayHover')},`,
    `${indent(2)}itemPressedOverlay = ${calendarToken(source, 'pressed', 'item', 'overlay', 't.colorOverlayPressed')},`,
    `${indent(2)}itemDisabledColor = ${calendarToken(source, 'disabled', 'item', 'color', 't.colorTextDisabled')},`,
    `${indent(2)}selectedBackgroundColor = ${calendarToken(source, 'selected', 'item', 'background-color', 't.colorAccent')},`,
    `${indent(2)}selectedColor = ${calendarToken(source, 'selected', 'item', 'color', 't.colorTextOnAccent')},`,
    `${indent(2)}iconColor = ${calendarToken(source, 'default', 'icon', 'color', 't.colorIconSecondary')},`,
    `${indent(2)}rangeBackgroundColor = ${calendarToken(source, 'default', 'range', 'background-color', 't.colorAccentMuted')},`,
    `${indent(2)}rangeColor = ${calendarToken(source, 'default', 'range', 'color', 't.colorTextOnMuted')},`,
    `${indent(2)}focusRingColor = ${calendarToken(source, 'focus-visible', 'item', 'outline-color', 't.colorFocusRing')},`,
    `${indent(2)}focusRingWidth = ${calendarToken(source, 'focus-visible', 'item', 'outline-width', 't.outlineWidthFocusRing')},`,
    `${indent(2)}focusRingOffset = ${calendarToken(source, 'focus-visible', 'item', 'outline-offset', 't.outlineOffsetFocusRing')},`,
    `${indent(2)}itemTransitionDurationMs = ${calendarToken(source, 'default', 'item', 'transition-duration', 't.durationFastMs')},`,
    `${indent(2)}itemTransitionEasing = ${calendarToken(source, 'default', 'item', 'transition-timing-function', 't.easeStandard')},`,
    `${indent(2)}itemScalePressed = ${calendarToken(source, 'pressed', 'item', 'scale', 't.scalePressed')},`,
    `${indent(1)})`,
    `${indent(1)}WerewolfCalendarGrid(`,
    `${indent(2)}isRange = mode == ${modeType}.Range,`,
    `${indent(2)}value = if (latch.see(value != null)) value else current,`,
    `${indent(2)}minDate = minDate,`,
    `${indent(2)}maxDate = maxDate,`,
    `${indent(2)}weekStartsOn = weekStartsOn,`,
    `${indent(2)}rangeStartLabel = rangeStartLabel,`,
    `${indent(2)}rangeEndLabel = rangeEndLabel,`,
    `${indent(2)}enabled = enabled,`,
    `${indent(2)}style = style,`,
    `${indent(2)}onChange = { next ->`,
    `${indent(3)}if (!latch.see(value != null)) current = next`,
    `${indent(3)}onValueChange?.invoke(next)`,
    `${indent(2)}},`,
    `${indent(2)}modifier = modifier.werewolfHitArea(),`,
    `${indent(1)})`,
    '}',
  ];
  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body: lines,
    }),
    warnings: [],
  };
}

function emojiPickerToken(source, state, part, property, fallback) {
  const combination = source.combinations.find((entry) => entry.state === state);
  const binding = combination?.bindings.findLast((entry) => entry.part === part && entry.property === property);
  if (!binding?.token) return fallback;
  return tokenReference(binding.token, { platform: 'kotlin', type: binding.type });
}

function emitMessageActions(source, version) {
  const typeName = publicType(source.name);
  const pinnedDefault = source.props?.pinned?.default === true ? 'true' : 'false';
  const imports = [
    'androidx.compose.runtime.Composable',
    'androidx.compose.ui.Modifier',
    'dev.werewolfui.runtime.LocalWerewolf',
    'dev.werewolfui.runtime.LocalWerewolfStrings',
    'dev.werewolfui.runtime.WerewolfMenuSection',
    'dev.werewolfui.runtime.WerewolfMessageActionsDefaults',
    'dev.werewolfui.runtime.WerewolfMessageActionsHost',
    'dev.werewolfui.runtime.WerewolfMessageActionsLabels',
    'dev.werewolfui.runtime.WerewolfMessageActionsStyle',
    'dev.werewolfui.runtime.rememberReduceMotion',
    'dev.werewolfui.runtime.werewolfHitArea',
  ];
  const lines = [
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}onReact: ((String) -> Unit)? = null,`,
    `${indent(1)}quickReactions: List<String> = WerewolfMessageActionsDefaults.quickReactions,`,
    `${indent(1)}frequentEmoji: List<String>? = null,`,
    `${indent(1)}onReply: (() -> Unit)? = null,`,
    `${indent(1)}onForward: (() -> Unit)? = null,`,
    `${indent(1)}pinned: Boolean = ${pinnedDefault},`,
    `${indent(1)}onPinnedChange: ((Boolean) -> Unit)? = null,`,
    `${indent(1)}onSelect: (() -> Unit)? = null,`,
    `${indent(1)}sections: List<WerewolfMenuSection> = emptyList(),`,
    `${indent(1)}disabled: Boolean = false,`,
    `${indent(1)}haptics: Boolean = true,`,
    `${indent(1)}onOpenChange: ((Boolean) -> Unit)? = null,`,
    `${indent(1)}labels: WerewolfMessageActionsLabels = WerewolfMessageActionsLabels.from(LocalWerewolfStrings.current),`,
    `${indent(1)}content: @Composable () -> Unit,`,
    ') {',
    `${indent(1)}val t = LocalWerewolf.current`,
    `${indent(1)}val reduced = rememberReduceMotion()`,
    `${indent(1)}val style = WerewolfMessageActionsStyle(`,
    `${indent(2)}rootFontFamily = ${calendarToken(source, 'default', 'root', 'font-family', 't.fontFamilySans')},`,
    `${indent(2)}rootGap = ${calendarToken(source, 'default', 'root', 'gap', 't.spacing2xs')},`,
    `${indent(2)}rootRadius = ${calendarToken(source, 'default', 'root', 'border-radius', 't.radiusElement')},`,
    `${indent(2)}rootBackgroundColor = ${calendarToken(source, 'default', 'root', 'background-color', 't.colorBackgroundRaised')},`,
    `${indent(2)}rootPadding = ${calendarToken(source, 'default', 'root', 'padding', 't.spacing2xs')},`,
    `${indent(2)}rootShadow = ${calendarToken(source, 'default', 'root', 'box-shadow', 't.shadowMed')},`,
    `${indent(2)}rootRingColor = ${calendarToken(source, 'default', 'root', 'ring-color', 't.colorBorder')},`,
    `${indent(2)}reactionRadius = ${calendarToken(source, 'default', 'reaction', 'border-radius', 't.radiusElement')},`,
    `${indent(2)}reactionFontSize = ${calendarToken(source, 'default', 'reaction', 'font-size', 't.fontSizeXl')},`,
    `${indent(2)}reactionHoverOverlay = ${calendarToken(source, 'hover', 'reaction', 'overlay', 't.colorOverlayHover')},`,
    `${indent(2)}reactionPressedOverlay = ${calendarToken(source, 'pressed', 'reaction', 'overlay', 't.colorOverlayPressed')},`,
    `${indent(2)}reactionScalePressed = ${calendarToken(source, 'pressed', 'reaction', 'scale', 't.scalePressed')},`,
    `${indent(2)}reactionTransitionDurationMs = ${calendarToken(source, 'default', 'reaction', 'transition-duration', 't.durationFastMs')},`,
    `${indent(2)}reactionTransitionEasing = ${calendarToken(source, 'default', 'reaction', 'transition-timing-function', 't.easeStandard')},`,
    `${indent(2)}focusRingColor = ${calendarToken(source, 'focus-visible', 'reaction', 'outline-color', 't.colorFocusRing')},`,
    `${indent(2)}focusRingWidth = ${calendarToken(source, 'focus-visible', 'reaction', 'outline-width', 't.outlineWidthFocusRing')},`,
    `${indent(2)}focusRingOffset = ${calendarToken(source, 'focus-visible', 'reaction', 'outline-offset', 't.outlineOffsetFocusRing')},`,
    `${indent(1)})`,
    `${indent(1)}WerewolfMessageActionsHost(`,
    `${indent(2)}onReact = onReact,`,
    `${indent(2)}quickReactions = quickReactions,`,
    `${indent(2)}frequentEmoji = frequentEmoji,`,
    `${indent(2)}onReply = onReply,`,
    `${indent(2)}onForward = onForward,`,
    `${indent(2)}pinned = pinned,`,
    `${indent(2)}onPinnedChange = onPinnedChange,`,
    `${indent(2)}onSelect = onSelect,`,
    `${indent(2)}sections = sections,`,
    `${indent(2)}labels = labels,`,
    `${indent(2)}disabled = disabled,`,
    `${indent(2)}haptics = haptics,`,
    `${indent(2)}onOpenChange = onOpenChange,`,
    `${indent(2)}style = style,`,
    `${indent(2)}modifier = modifier.werewolfHitArea(),`,
    `${indent(2)}pickerSheet = { pickerOpen, onPickerOpenChange, onPick ->`,
    `${indent(3)}WerewolfSheet(`,
    `${indent(4)}open = pickerOpen,`,
    `${indent(4)}onOpenChange = onPickerOpenChange,`,
    `${indent(4)}title = labels.emojiPicker.picker,`,
    `${indent(3)}) {`,
    `${indent(4)}WerewolfEmojiPicker(`,
    `${indent(5)}onEmojiSelect = onPick,`,
    `${indent(5)}frequent = frequentEmoji ?: quickReactions,`,
    `${indent(5)}autoFocus = true,`,
    `${indent(5)}labels = labels.emojiPicker,`,
    `${indent(4)})`,
    `${indent(3)}}`,
    `${indent(2)}},`,
    `${indent(2)}content = content,`,
    `${indent(1)})`,
    '}',
  ];
  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body: lines,
    }),
    warnings: [],
  };
}

function emitEmojiPicker(source, version) {
  const typeName = publicType(source.name);
  const columnsDefault = Number(source.props?.columns?.default ?? 8);
  const autoFocusDefault = source.props?.autoFocus?.default === true;
  const imports = [
    'androidx.compose.runtime.Composable',
    'androidx.compose.ui.Modifier',
    'dev.werewolfui.runtime.LocalWerewolf',
    'dev.werewolfui.runtime.LocalWerewolfStrings',
    'dev.werewolfui.runtime.WerewolfEmojiCategory',
    'dev.werewolfui.runtime.WerewolfEmojiData',
    'dev.werewolfui.runtime.WerewolfEmojiPickerLabels',
    'dev.werewolfui.runtime.WerewolfEmojiPickerStyle',
    'dev.werewolfui.runtime.WerewolfEmojiPickerView',
    'dev.werewolfui.runtime.rememberReduceMotion',
  ];
  const lines = [
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}onEmojiSelect: ((String) -> Unit)? = null,`,
    `${indent(1)}frequent: List<String> = emptyList(),`,
    `${indent(1)}categories: List<WerewolfEmojiCategory> = WerewolfEmojiData.categories,`,
    `${indent(1)}columns: Int = ${columnsDefault},`,
    `${indent(1)}autoFocus: Boolean = ${autoFocusDefault},`,
    `${indent(1)}enabled: Boolean = true,`,
    `${indent(1)}labels: WerewolfEmojiPickerLabels = WerewolfEmojiPickerLabels.from(LocalWerewolfStrings.current),`,
    ') {',
    `${indent(1)}val t = LocalWerewolf.current`,
    `${indent(1)}val reduced = rememberReduceMotion()`,
    `${indent(1)}val style = WerewolfEmojiPickerStyle(`,
    `${indent(2)}rootFontFamily = ${calendarToken(source, 'default', 'root', 'font-family', 't.fontFamilySans')},`,
    `${indent(2)}rootGap = ${calendarToken(source, 'default', 'root', 'gap', 't.spacingSm')},`,
    `${indent(2)}navGap = ${calendarToken(source, 'default', 'nav', 'gap', 't.spacing2xs')},`,
    `${indent(2)}categoryRadius = ${calendarToken(source, 'default', 'category', 'border-radius', 't.radiusElement')},`,
    `${indent(2)}categoryColor = ${calendarToken(source, 'default', 'category', 'color', 't.colorIconSecondary')},`,
    `${indent(2)}categoryCurrentBackgroundColor = ${emojiPickerToken(source, 'current', 'category', 'background-color', 't.colorAccentMuted')},`,
    `${indent(2)}categoryCurrentColor = ${emojiPickerToken(source, 'current', 'category', 'color', 't.colorIconAccent')},`,
    `${indent(2)}categoryHoverOverlay = ${calendarToken(source, 'hover', 'category', 'overlay', 't.colorOverlayHover')},`,
    `${indent(2)}categoryPressedOverlay = ${calendarToken(source, 'pressed', 'category', 'overlay', 't.colorOverlayPressed')},`,
    `${indent(2)}viewportRadius = ${calendarToken(source, 'default', 'viewport', 'border-radius', 't.radiusContainer')},`,
    `${indent(2)}sectionGap = ${calendarToken(source, 'default', 'section', 'gap', 't.spacingXs')},`,
    `${indent(2)}sectionPaddingBottom = ${calendarToken(source, 'default', 'section', 'padding-bottom', 't.spacingSm')},`,
    `${indent(2)}headingFontSize = ${calendarToken(source, 'default', 'heading', 'font-size', 't.fontSizeXs')},`,
    `${indent(2)}headingFontWeight = ${calendarToken(source, 'default', 'heading', 'font-weight', 't.fontWeightMedium')},`,
    `${indent(2)}headingColor = ${calendarToken(source, 'default', 'heading', 'color', 't.colorTextSecondary')},`,
    `${indent(2)}itemRadius = ${calendarToken(source, 'default', 'item', 'border-radius', 't.radiusElement')},`,
    `${indent(2)}itemFontSize = ${calendarToken(source, 'default', 'item', 'font-size', 't.fontSizeXl')},`,
    `${indent(2)}itemHoverOverlay = ${calendarToken(source, 'hover', 'item', 'overlay', 't.colorOverlayHover')},`,
    `${indent(2)}itemPressedOverlay = ${calendarToken(source, 'pressed', 'item', 'overlay', 't.colorOverlayPressed')},`,
    `${indent(2)}itemScalePressed = ${calendarToken(source, 'pressed', 'item', 'scale', 't.scalePressed')},`,
    `${indent(2)}itemTransitionDurationMs = ${calendarToken(source, 'default', 'item', 'transition-duration', 't.durationFastMs')},`,
    `${indent(2)}itemTransitionEasing = ${calendarToken(source, 'default', 'item', 'transition-timing-function', 't.easeStandard')},`,
    `${indent(2)}focusRingColor = ${calendarToken(source, 'focus-visible', 'item', 'outline-color', 't.colorFocusRing')},`,
    `${indent(2)}focusRingWidth = ${calendarToken(source, 'focus-visible', 'item', 'outline-width', 't.outlineWidthFocusRing')},`,
    `${indent(2)}focusRingOffset = ${calendarToken(source, 'focus-visible', 'item', 'outline-offset', 't.outlineOffsetFocusRing')},`,
    `${indent(2)}emptyFontSize = ${calendarToken(source, 'default', 'empty', 'font-size', 't.fontSizeSm')},`,
    `${indent(2)}emptyColor = ${calendarToken(source, 'default', 'empty', 'color', 't.colorTextSecondary')},`,
    `${indent(1)})`,
    `${indent(1)}WerewolfEmojiPickerView(`,
    `${indent(2)}frequent = frequent,`,
    `${indent(2)}categories = categories,`,
    `${indent(2)}columns = columns,`,
    `${indent(2)}autoFocus = autoFocus,`,
    `${indent(2)}labels = labels,`,
    `${indent(2)}enabled = enabled,`,
    `${indent(2)}style = style,`,
    `${indent(2)}onEmojiSelect = onEmojiSelect,`,
    `${indent(2)}modifier = modifier,`,
    `${indent(1)})`,
    '}',
  ];
  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body: lines,
    }),
    warnings: [],
  };
}

function emitTip(source, version) {
  const tip = tipOf(source);
  const typeName = publicType(source.name);
  const imports = new Set();
  const use = (name) => imports.add(name);
  const sideDefault = kotlinEnumCase(String(source.props?.[tip.side]?.default ?? 'top'));
  const alignDefault = kotlinEnumCase(String(source.props?.[tip.align]?.default ?? 'center'));
  const disabledDefault = source.props?.[tip.disabled]?.default === true ? 'true' : 'false';
  const hasOpen = Boolean(tip.open);
  const hasOnOpenChange = Boolean(tip.onOpenChange);

  use('androidx.compose.foundation.background');
  use('androidx.compose.foundation.border');
  use('androidx.compose.foundation.layout.Box');
  use('androidx.compose.foundation.layout.padding');
  use('androidx.compose.runtime.Composable');
  use('androidx.compose.ui.Modifier');
  use('androidx.compose.ui.draw.clip');
  use('androidx.compose.ui.graphics.Color');
  use('dev.werewolfui.runtime.LocalWerewolf');
  use('dev.werewolfui.runtime.WerewolfOverlayAlign');
  use('dev.werewolfui.runtime.WerewolfOverlaySide');
  use('dev.werewolfui.runtime.WerewolfTip');
  use('dev.werewolfui.runtime.WerewolfTooltipLabel');
  use('dev.werewolfui.runtime.werewolfCornerShape');
  use('dev.werewolfui.runtime.werewolfShadow');
  use('dev.werewolfui.runtime.werewolfInsetShadow');

  const lines = [
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}${tip.content}: String,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}${tip.side}: WerewolfOverlaySide = WerewolfOverlaySide.${sideDefault},`,
    `${indent(1)}${tip.align}: WerewolfOverlayAlign = WerewolfOverlayAlign.${alignDefault},`,
    `${indent(1)}${tip.disabled}: Boolean = ${disabledDefault},`,
    ...(hasOpen ? [`${indent(1)}${tip.open}: Boolean? = null,`] : []),
    ...(hasOnOpenChange ? [`${indent(1)}${tip.onOpenChange}: ((Boolean) -> Unit)? = null,`] : []),
    `${indent(1)}trigger: @Composable () -> Unit,`,
    ') {',
    `${indent(1)}val t = LocalWerewolf.current`,
    `${indent(1)}// werewolf:property=root.background-color`,
    `${indent(1)}val rootBackgroundColor = t.colorBackgroundInverse`,
    `${indent(1)}// werewolf:property=root.color`,
    `${indent(1)}val rootColor = t.colorTextInverse`,
    `${indent(1)}// werewolf:property=root.border-width`,
    `${indent(1)}val rootBorderWidth = t.borderWidth`,
    `${indent(1)}// werewolf:property=root.border-radius`,
    `${indent(1)}val rootBorderRadius = t.radiusElement`,
    `${indent(1)}// werewolf:property=root.box-shadow`,
    `${indent(1)}val rootBoxShadow = t.shadowMed`,
    `${indent(1)}// werewolf:property=root.font-family`,
    `${indent(1)}val rootFontFamily = t.fontFamilySans`,
    `${indent(1)}// werewolf:property=root.font-size`,
    `${indent(1)}val rootFontSize = t.fontSizeSm`,
    `${indent(1)}// werewolf:property=root.padding-inline`,
    `${indent(1)}val rootPaddingInline = t.spacingSm`,
    `${indent(1)}// werewolf:property=root.padding-block`,
    `${indent(1)}val rootPaddingBlock = t.spacingXs`,
    `${indent(1)}WerewolfTip(`,
    `${indent(2)}content = ${tip.content},`,
    `${indent(2)}modifier = modifier,`,
    `${indent(2)}side = ${tip.side},`,
    `${indent(2)}align = ${tip.align},`,
    `${indent(2)}disabled = ${tip.disabled},`,
    ...(hasOpen ? [`${indent(2)}open = ${tip.open},`] : []),
    ...(hasOnOpenChange ? [`${indent(2)}onOpenChange = ${tip.onOpenChange},`] : []),
    `${indent(2)}bubble = {`,
    `${indent(3)}val shape = werewolfCornerShape(rootBorderRadius)`,
    `${indent(3)}Box(`,
    `${indent(4)}modifier = Modifier`,
    `${indent(5)}.werewolfShadow(rootBoxShadow, shape)`,
    `${indent(5)}.clip(shape)`,
    `${indent(5)}.background(rootBackgroundColor)`,
    `${indent(5)}.werewolfInsetShadow(rootBoxShadow, shape, rootBorderWidth)`,
    `${indent(5)}.border(rootBorderWidth, Color.Transparent, shape)`,
    `${indent(5)}.padding(horizontal = rootPaddingInline, vertical = rootPaddingBlock),`,
    `${indent(3)}) {`,
    `${indent(4)}WerewolfTooltipLabel(`,
    `${indent(5)}text = ${tip.content},`,
    `${indent(5)}color = rootColor,`,
    `${indent(5)}fontFamily = rootFontFamily,`,
    `${indent(5)}fontSize = rootFontSize,`,
    `${indent(4)})`,
    `${indent(3)}}`,
    `${indent(2)}},`,
    `${indent(2)}trigger = trigger,`,
    `${indent(1)})`,
    '}',
  ];

  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [...imports],
      body: lines,
    }),
    warnings: [],
  };
}

function emitAttachmentPreview(source, version) {
  const warnings = new Set();
  const imports = new Set();
  const use = (name) => imports.add(name);
  const model = buildModel(source, warnings);
  for (const group of model.groups) typeImport(TYPES[group.property], use);
  const lines = [...enumLines(model), '', ...attachmentPreviewLines(model, use)];
  if (lines.some((line) => /(?:^|[^\w.])\d+(?:\.\d+)? \*/.test(line))) use('androidx.compose.ui.unit.times');
  return {
    path: `android/${model.typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [...imports],
      body: lines,
    }),
    warnings: [...warnings].sort(),
  };
}

function attachmentPreviewLines(model, use) {
  use('androidx.compose.animation.animateColorAsState');
  use('androidx.compose.animation.core.animateFloatAsState');
  use('androidx.compose.ui.platform.LocalInspectionMode');
  use('androidx.compose.animation.core.snap');
  use('androidx.compose.animation.core.tween');
  use('androidx.compose.foundation.Image');
  use('androidx.compose.foundation.background');
  use('androidx.compose.foundation.border');
  use('androidx.compose.foundation.clickable');
  use('androidx.compose.foundation.layout.Arrangement');
  use('androidx.compose.foundation.layout.Box');
  use('androidx.compose.foundation.layout.Column');
  use('androidx.compose.foundation.layout.Row');
  use('androidx.compose.foundation.layout.fillMaxWidth');
  use('androidx.compose.foundation.layout.padding');
  use('androidx.compose.foundation.layout.size');
  use('androidx.compose.foundation.layout.widthIn');
  use('androidx.compose.foundation.text.BasicText');
  use('androidx.compose.runtime.Composable');
  use('androidx.compose.runtime.LaunchedEffect');
  use('androidx.compose.runtime.getValue');
  use('androidx.compose.runtime.mutableStateOf');
  use('androidx.compose.runtime.remember');
  use('androidx.compose.runtime.setValue');
  use('androidx.compose.ui.Alignment');
  use('androidx.compose.ui.Modifier');
  use('androidx.compose.ui.draw.alpha');
  use('androidx.compose.ui.draw.clip');
  use('androidx.compose.ui.graphics.Color');
  use('androidx.compose.ui.graphics.ColorFilter');
  use('androidx.compose.ui.graphics.vector.ImageVector');
  use('androidx.compose.ui.semantics.Role');
  use('androidx.compose.ui.semantics.contentDescription');
  use('androidx.compose.ui.semantics.semantics');
  use('androidx.compose.ui.text.TextStyle');
  use('androidx.compose.ui.text.style.TextOverflow');
  use('dev.werewolfui.runtime.LocalWerewolf');
  use('dev.werewolfui.runtime.LocalWerewolfFonts');
  use('dev.werewolfui.runtime.LocalWerewolfIcons');
  use('dev.werewolfui.runtime.LocalWerewolfStrings');
  use('dev.werewolfui.runtime.LocalWerewolfTextStyle');
  use('dev.werewolfui.runtime.WerewolfFontRole');
  use('dev.werewolfui.runtime.rememberReduceMotion');
  use('dev.werewolfui.runtime.toCubicBezierEasing');
  use('dev.werewolfui.runtime.werewolfFontWeight');
  use('dev.werewolfui.runtime.werewolfHitArea');
  use('dev.werewolfui.runtime.werewolfShadow');
  use('dev.werewolfui.runtime.werewolfInsetShadow');

  const removeDefault = String(model.ir.props?.removeLabel?.default ?? 'Remove {name}');
  const uploadingDefault = String(model.ir.props?.uploadingLabel?.default ?? 'Uploading {name}');

  const body = [
    'val t = LocalWerewolf.current',
    'val fonts = LocalWerewolfFonts.current',
    'val icons = LocalWerewolfIcons.current',
    'val reduced = rememberReduceMotion()',
    'val invalid = !error.isNullOrEmpty()',
    'val loading = (progress != null || indeterminate) && !invalid',
  ];
  for (const group of model.groups) body.push(...propertyLines(model, group, use));
  body.push(...shapeLines(model, use));
  body.push(
    'val inspection = LocalInspectionMode.current',
    'var appeared by remember { mutableStateOf(inspection) }',
    'LaunchedEffect(Unit) { appeared = true }',
    `val enterDuration = ${value('root', 'transition-duration')} ?: t.durationMediumMs`,
    `val enterEasing = (${value('root', 'transition-timing-function')} ?: t.easeEnter).toCubicBezierEasing()`,
    'val tileAlpha by animateFloatAsState(',
    `${indent(1)}targetValue = if (appeared) 1f else 0f,`,
    `${indent(1)}animationSpec = if (reduced) snap() else tween(durationMillis = enterDuration, easing = enterEasing),`,
    `${indent(1)}label = "attachment-preview-enter",`,
    ')',
    'val animatedBorderColor by animateColorAsState(',
    `${indent(1)}targetValue = ${value('root', 'border-color')} ?: Color.Transparent,`,
    `${indent(1)}animationSpec = if (reduced) snap() else tween(durationMillis = enterDuration, easing = enterEasing),`,
    `${indent(1)}label = "attachment-preview-border",`,
    ')',
    'val animatedImageAlpha by animateFloatAsState(',
    `${indent(1)}targetValue = ${value('image', 'opacity')} ?: 1f,`,
    `${indent(1)}animationSpec = if (reduced) snap() else tween(durationMillis = enterDuration, easing = (${value('image', 'transition-timing-function')} ?: t.easeStandard).toCubicBezierEasing()),`,
    `${indent(1)}label = "attachment-preview-image-opacity",`,
    ')',
    'val resolvedRemoveLabel = removeLabel.replace("{name}", name)',
    'val resolvedUploadingLabel = uploadingLabel.replace("{name}", name)',
    'val nameStyle = LocalWerewolfTextStyle.current.merge(',
    `${indent(1)}TextStyle(`,
    `${indent(2)}color = ${value('name', 'color')} ?: t.colorTextPrimary,`,
    `${indent(2)}fontFamily = fonts.resolve(WerewolfFontRole.Sans),`,
    `${indent(2)}fontSize = ${value('name', 'font-size')} ?: t.fontSizeSm,`,
    `${indent(2)}fontWeight = werewolfFontWeight(${value('name', 'font-weight')} ?: t.fontWeightMedium),`,
    `${indent(1)})`,
    ')',
    'val metaStyle = LocalWerewolfTextStyle.current.merge(',
    `${indent(1)}TextStyle(`,
    `${indent(2)}color = ${value('meta', 'color')} ?: t.colorTextSecondary,`,
    `${indent(2)}fontFamily = fonts.resolve(WerewolfFontRole.Sans),`,
    `${indent(2)}fontSize = ${value('meta', 'font-size')} ?: t.fontSizeXs,`,
    `${indent(1)})`,
    ')',
    'val errorStyle = LocalWerewolfTextStyle.current.merge(',
    `${indent(1)}TextStyle(`,
    `${indent(2)}color = ${value('error', 'color')} ?: t.colorTextDanger,`,
    `${indent(2)}fontFamily = fonts.resolve(WerewolfFontRole.Sans),`,
    `${indent(2)}fontSize = ${value('error', 'font-size')} ?: t.fontSizeXs,`,
    `${indent(1)})`,
    ')',
    'val tileModifier = modifier',
    `${indent(1)}.widthIn(max = ${value('root', 'width')} ?: (t.spacing4xl * (1 + 1 + 1 + 1)))`,
    `${indent(1)}.fillMaxWidth()`,
    `${indent(1)}.alpha(tileAlpha)`,
    `${indent(1)}.werewolfShadow(${value('root', 'box-shadow')} ?: t.shadowPanel, rootShape)`,
    `${indent(1)}.clip(rootShape)`,
    `${indent(1)}.background(${value('root', 'background-color')} ?: t.colorBackgroundSurface, rootShape)`,
    `${indent(1)}.werewolfInsetShadow(${value('root', 'box-shadow')} ?: t.shadowPanel, rootShape, ${value('root', 'border-width')} ?: t.borderWidth)`,
    `${indent(1)}.border(${value('root', 'border-width')} ?: t.borderWidth, animatedBorderColor, rootShape)`,
    `${indent(1)}.then(if (onClick != null) Modifier.werewolfHitArea().clickable(role = Role.Button, onClick = onClick) else Modifier)`,
    `${indent(1)}.padding(${value('root', 'padding')} ?: t.spacingSm)`,
    'Row(',
    `${indent(1)}modifier = tileModifier,`,
    `${indent(1)}verticalAlignment = Alignment.CenterVertically,`,
    `${indent(1)}horizontalArrangement = Arrangement.spacedBy(${value('root', 'gap')} ?: t.spacingSm),`,
    ') {',
    `${indent(1)}Box(`,
    `${indent(2)}modifier = Modifier`,
    `${indent(3)}.size(${value('thumbnail', 'width')} ?: (t.spacing2xl + t.spacingSm), ${value('thumbnail', 'height')} ?: (t.spacing2xl + t.spacingSm))`,
    `${indent(3)}.clip(thumbnailShape)`,
    `${indent(3)}.background(${value('thumbnail', 'background-color')} ?: t.colorBackgroundWell),`,
    `${indent(2)}contentAlignment = Alignment.Center,`,
    `${indent(1)}) {`,
    `${indent(2)}if (thumbnail != null) {`,
    `${indent(3)}Box(modifier = Modifier.alpha(animatedImageAlpha)) {`,
    `${indent(4)}thumbnail()`,
    `${indent(3)}}`,
    `${indent(2)}} else {`,
    `${indent(3)}Image(`,
    `${indent(4)}imageVector = attachmentPreviewIconFor(icons, type, name),`,
    `${indent(4)}contentDescription = null,`,
    `${indent(4)}colorFilter = ColorFilter.tint(${value('thumbnail', 'color')} ?: t.colorIconSecondary),`,
    `${indent(4)}modifier = Modifier.size(${value('icon', 'width')} ?: t.sizeIconLg, ${value('icon', 'height')} ?: t.sizeIconLg),`,
    `${indent(3)})`,
    `${indent(2)}}`,
    `${indent(1)}}`,
    `${indent(1)}Column(`,
    `${indent(2)}modifier = Modifier.weight(1f),`,
    `${indent(2)}verticalArrangement = Arrangement.spacedBy(${value('body', 'gap')} ?: t.spacingXs),`,
    `${indent(1)}) {`,
    `${indent(2)}BasicText(text = name, style = nameStyle, maxLines = 1, overflow = TextOverflow.Ellipsis)`,
    `${indent(2)}when {`,
    `${indent(3)}invalid && error != null -> BasicText(text = error, style = errorStyle, maxLines = 1, overflow = TextOverflow.Ellipsis)`,
    `${indent(3)}loading -> WerewolfProgress(`,
    `${indent(4)}value = if (indeterminate) null else progress,`,
    `${indent(4)}size = WerewolfProgressSize.Sm,`,
    `${indent(4)}variant = WerewolfProgressVariant.Bar,`,
    `${indent(4)}modifier = Modifier.fillMaxWidth().semantics { contentDescription = resolvedUploadingLabel },`,
    `${indent(3)})`,
    `${indent(3)}!sizeLabel.isNullOrEmpty() -> BasicText(text = sizeLabel, style = metaStyle, maxLines = 1, overflow = TextOverflow.Ellipsis)`,
    `${indent(2)}}`,
    `${indent(1)}}`,
    `${indent(1)}if (onRemove != null) {`,
    `${indent(2)}WerewolfButton(`,
    `${indent(3)}onClick = onRemove,`,
    `${indent(3)}iconOnly = true,`,
    `${indent(3)}accessibilityLabel = resolvedRemoveLabel,`,
    `${indent(3)}size = WerewolfButtonSize.Sm,`,
    `${indent(3)}variant = WerewolfButtonVariant.Ghost,`,
    `${indent(2)}) {`,
    `${indent(3)}Image(`,
    `${indent(4)}imageVector = icons.x,`,
    `${indent(4)}contentDescription = null,`,
    `${indent(4)}colorFilter = ColorFilter.tint(LocalWerewolfTextStyle.current.color),`,
    `${indent(4)}modifier = Modifier.size(${value('remove', 'width')} ?: t.sizeIconMd, ${value('remove', 'height')} ?: t.sizeIconMd),`,
    `${indent(3)})`,
    `${indent(2)}}`,
    `${indent(1)}}`,
    '}',
  );

  return [
    '@Composable',
    `fun ${model.typeName}(`,
    `${indent(1)}name: String,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}type: String? = null,`,
    `${indent(1)}sizeLabel: String? = null,`,
    `${indent(1)}thumbnail: (@Composable () -> Unit)? = null,`,
    `${indent(1)}progress: Float? = null,`,
    `${indent(1)}indeterminate: Boolean = false,`,
    `${indent(1)}error: String? = null,`,
    `${indent(1)}removeLabel: String = ${localizedString(removeDefault, use)},`,
    `${indent(1)}uploadingLabel: String = ${localizedString(uploadingDefault, use)},`,
    `${indent(1)}onRemove: (() -> Unit)? = null,`,
    `${indent(1)}onClick: (() -> Unit)? = null,`,
    ') {',
    ...body.map((line) => (line ? `${indent(1)}${line}` : '')),
    '}',
    '',
    'private fun attachmentPreviewIconFor(icons: dev.werewolfui.runtime.WerewolfIcons, type: String?, name: String): ImageVector {',
    `${indent(1)}val mime = (type ?: "").lowercase()`,
    `${indent(1)}val extension = name.lowercase().substringAfterLast('.', "")`,
    `${indent(1)}return when {`,
    `${indent(2)}mime.startsWith("image/") -> icons.photo`,
    `${indent(2)}mime.startsWith("video/") -> icons.video`,
    `${indent(2)}mime.startsWith("audio/") -> icons.music`,
    `${indent(2)}mime == "application/pdf" || extension == "pdf" -> icons.filePdf`,
    `${indent(2)}mime.contains("zip") || mime.contains("compressed") || mime.contains("tar") || mime.contains("gzip") || extension in setOf("zip", "gz", "tar", "rar", "7z") -> icons.fileZip`,
    `${indent(2)}mime.startsWith("text/") || extension in setOf("txt", "md", "csv", "json", "doc", "docx") -> icons.fileText`,
    `${indent(2)}else -> icons.file`,
    `${indent(1)}}`,
    '}',
  ];
}

function emitCode(source, version) {
  const warnings = new Set();
  const imports = new Set();
  const use = (name) => imports.add(name);
  const model = buildModel(source, warnings);
  for (const group of model.groups) typeImport(TYPES[group.property], use);
  const lines = [...enumLines(model), '', ...codeLines(model, use, warnings)];
  if (lines.some((line) => /(?:^|[^\w.])\d+(?:\.\d+)? \*/.test(line))) use('androidx.compose.ui.unit.times');
  return {
    path: `android/${model.typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [...imports],
      body: lines,
    }),
    warnings: [...warnings].sort(),
  };
}

function codeLines(model, use, warnings) {
  const codeBehavior = model.ir.behavior.code;
  const prop = codeBehavior.prop;
  const lineNumFlag = codeBehavior.lineNumbers ?? 'showLineNumbers';
  const startLineProp = codeBehavior.startLine ?? 'startLine';
  const linePart = codeBehavior.line;
  const lineNumPart = codeBehavior.lineNumber ?? 'lineNumber';
  const copyButton = findKotlinNode(model.ir.structure.root, (node) => Boolean(node.press));
  const copyIcon = copyButton ? (copyButton.children ?? []).find((child) => child.kind === 'icon') : null;
  const copyPress = copyButton?.press ?? 'onCopy';
  const copyLabel = copyButton?.label ?? 'copyLabel';
  const copyLabelDefault = model.ir.props?.[copyLabel]?.default ?? 'Copy code';
  const startLineDefault = model.ir.props?.[startLineProp]?.default ?? 1;

  use('androidx.compose.foundation.background');
  use('androidx.compose.foundation.horizontalScroll');
  use('androidx.compose.foundation.layout.Arrangement');
  use('androidx.compose.foundation.layout.Box');
  use('androidx.compose.foundation.layout.Column');
  use('androidx.compose.foundation.layout.Row');
  use('androidx.compose.foundation.layout.fillMaxWidth');
  use('androidx.compose.foundation.layout.height');
  use('androidx.compose.foundation.layout.padding');
  use('androidx.compose.foundation.rememberScrollState');
  use('androidx.compose.foundation.text.BasicText');
  use('androidx.compose.runtime.Composable');
  use('androidx.compose.ui.Alignment');
  use('androidx.compose.ui.Modifier');
  use('androidx.compose.ui.draw.alpha');
  use('androidx.compose.ui.semantics.clearAndSetSemantics');
  use('androidx.compose.ui.text.TextStyle');
  use('androidx.compose.ui.text.style.TextOverflow');
  use('androidx.compose.ui.unit.dp');
  use('dev.werewolfui.runtime.LocalWerewolf');
  use('dev.werewolfui.runtime.LocalWerewolfFonts');
  use('dev.werewolfui.runtime.WerewolfFontRole');
  use('dev.werewolfui.runtime.werewolfFontWeight');

  const enums = Object.entries(model.ir.props ?? {})
    .filter(([, p]) => p.type === 'enum')
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const params = [
    `${prop}: String,`,
    'modifier: Modifier = Modifier,',
    'language: String = "",',
    'filename: String = "",',
    ...enums.map(([name, p]) => `${name}: ${enumTypeName(model, name)} = ${enumTypeName(model, name)}.${kotlinEnumCase(String(p.default ?? p.values[0]))},`),
    `${lineNumFlag}: Boolean = false,`,
    `${startLineProp}: Int = ${startLineDefault},`,
    'showCopyButton: Boolean = true,',
    `${copyLabel}: String = ${localizedString(String(copyLabelDefault), use)},`,
    `${copyPress}: () -> Unit = {},`,
  ];

  const body = ['val t = LocalWerewolf.current'];
  for (const group of model.groups) body.push(...propertyLines(model, group, use));
  body.push(...shapeLines(model, use));
  body.push('val fonts = LocalWerewolfFonts.current');
  body.push(`val trimmed = if (${prop}.endsWith("\\n")) ${prop}.dropLast(1) else ${prop}`);
  body.push('val lines = trimmed.split("\\n")');
  body.push('val hasHeader = filename.isNotEmpty() || language.isNotEmpty()');
  body.push(`val lastNumber = ${startLineProp} + (lines.size - 1).coerceAtLeast(0)`);
  body.push('val numberTemplate = "0".repeat(lastNumber.toString().length)');

  const none = { pressed: false, hover: false, focus: false };
  const rootChrome = modifierLines(model, use, new Map(), none, 'root', false);
  const copyButtonLines = copyButton
    ? pressLines(copyButton, model, use, warnings, new Map())
    : [];

  const hasLgSize = Boolean(model.ir.props?.size?.values?.includes('lg'));
  body.push('Column(');
  body.push(`${indent(1)}modifier = modifier`);
  body.push(`${indent(2)}.fillMaxWidth()`);
  rootChrome.forEach((line, index) => body.push(`${indent(2)}${line}${index === rootChrome.length - 1 ? ',' : ''}`));
  body.push(') {');
  body.push(`${indent(1)}if (hasHeader) {`);
  body.push(`${indent(2)}Row(`);
  body.push(`${indent(3)}modifier = Modifier`);
  body.push(`${indent(4)}.fillMaxWidth()`);
  body.push(`${indent(4)}.padding(`);
  body.push(`${indent(5)}start = ${value(linePart, 'padding-inline')},`);
  body.push(`${indent(5)}end = if (showCopyButton) ${hasLgSize ? `(if (size == ${enumTypeName(model, 'size')}.Lg) t.spacingSm else t.spacingXs)` : 't.spacingXs'} else ${value(linePart, 'padding-inline')},`);
  body.push(`${indent(5)}top = ${value('header', 'padding-block')},`);
  body.push(`${indent(5)}bottom = ${value('header', 'padding-block')},`);
  body.push(`${indent(4)}),`);
  body.push(`${indent(3)}verticalAlignment = Alignment.CenterVertically,`);
  body.push(`${indent(3)}horizontalArrangement = Arrangement.spacedBy(${value('header', 'gap')}),`);
  body.push(`${indent(2)}) {`);
  body.push(`${indent(3)}Row(`);
  body.push(`${indent(4)}modifier = Modifier.weight(1f),`);
  body.push(`${indent(4)}verticalAlignment = Alignment.CenterVertically,`);
  body.push(`${indent(4)}horizontalArrangement = Arrangement.spacedBy(${value('header', 'gap')}),`);
  body.push(`${indent(3)}) {`);
  body.push(`${indent(4)}if (filename.isNotEmpty()) {`);
  body.push(`${indent(5)}BasicText(`);
  body.push(`${indent(6)}text = filename,`);
  body.push(`${indent(6)}modifier = Modifier.weight(1f, fill = false),`);
  body.push(`${indent(6)}maxLines = 1,`);
  body.push(`${indent(6)}overflow = TextOverflow.Ellipsis,`);
  body.push(`${indent(6)}style = TextStyle(`);
  body.push(`${indent(7)}color = ${value('name', 'color')},`);
  body.push(`${indent(7)}fontFamily = fonts.resolve(WerewolfFontRole.Mono),`);
  body.push(`${indent(7)}fontSize = ${value('name', 'font-size')},`);
  body.push(`${indent(7)}fontWeight = ${fontWeightExpr(model, 'name')},`);
  body.push(`${indent(6)}),`);
  body.push(`${indent(5)})`);
  body.push(`${indent(4)}}`);
  body.push(`${indent(4)}if (language.isNotEmpty()) {`);
  body.push(`${indent(5)}BasicText(`);
  body.push(`${indent(6)}text = language,`);
  body.push(`${indent(6)}maxLines = 1,`);
  body.push(`${indent(6)}style = TextStyle(`);
  body.push(`${indent(7)}color = ${value('label', 'color')},`);
  body.push(`${indent(7)}fontFamily = fonts.resolve(WerewolfFontRole.Sans),`);
  body.push(`${indent(7)}fontSize = ${value('label', 'font-size')},`);
  body.push(`${indent(6)}),`);
  body.push(`${indent(5)})`);
  body.push(`${indent(4)}}`);
  body.push(`${indent(3)}}`);
  body.push(`${indent(3)}if (showCopyButton) {`);
  for (const line of copyButtonLines) body.push(`${indent(4)}${line}`);
  body.push(`${indent(3)}}`);
  body.push(`${indent(2)}}`);
  body.push(`${indent(2)}Box(`);
  body.push(`${indent(3)}modifier = Modifier`);
  body.push(`${indent(4)}.fillMaxWidth()`);
  body.push(`${indent(4)}.height(${value('header', 'border-bottom-width')})`);
  body.push(`${indent(4)}.background(${value('header', 'border-color')}),`);
  body.push(`${indent(2)})`);
  body.push(`${indent(1)}}`);
  body.push(`${indent(1)}Box(modifier = Modifier.fillMaxWidth()) {`);
  body.push(`${indent(2)}Box(`);
  body.push(`${indent(3)}modifier = Modifier`);
  body.push(`${indent(4)}.fillMaxWidth()`);
  body.push(`${indent(4)}.horizontalScroll(rememberScrollState()),`);
  body.push(`${indent(2)}) {`);
  body.push(`${indent(3)}Column(`);
  body.push(`${indent(4)}modifier = Modifier`);
  body.push(`${indent(5)}.padding(vertical = ${value('content', 'padding-block')})`);
  body.push(`${indent(5)}.padding(end = if (!hasHeader && showCopyButton) t.sizeIconMd + t.spacingLg + t.spacingLg else 0.dp),`);
  body.push(`${indent(3)}) {`);
  body.push(`${indent(4)}lines.forEachIndexed { index, lineText ->`);
  body.push(`${indent(5)}Row(`);
  body.push(`${indent(6)}modifier = Modifier.padding(horizontal = ${value(linePart, 'padding-inline')}),`);
  body.push(`${indent(6)}horizontalArrangement = Arrangement.spacedBy(${value(linePart, 'gap')}),`);
  body.push(`${indent(5)}) {`);
  body.push(`${indent(6)}if (${lineNumFlag}) {`);
  body.push(`${indent(7)}Box(`);
  body.push(`${indent(8)}modifier = Modifier.clearAndSetSemantics {},`);
  body.push(`${indent(8)}contentAlignment = Alignment.CenterEnd,`);
  body.push(`${indent(7)}) {`);
  body.push(`${indent(8)}BasicText(`);
  body.push(`${indent(9)}text = numberTemplate,`);
  body.push(`${indent(9)}modifier = Modifier.alpha(0f),`);
  body.push(`${indent(9)}style = TextStyle(`);
  body.push(`${indent(10)}fontFamily = fonts.resolve(WerewolfFontRole.Mono),`);
  body.push(`${indent(10)}fontSize = ${value('root', 'font-size')},`);
  body.push(`${indent(10)}lineHeight = ${value('root', 'line-height')},`);
  body.push(`${indent(10)}fontFeatureSettings = "tnum",`);
  body.push(`${indent(9)}),`);
  body.push(`${indent(8)})`);
  body.push(`${indent(8)}BasicText(`);
  body.push(`${indent(9)}text = "\${${startLineProp} + index}",`);
  body.push(`${indent(9)}style = TextStyle(`);
  body.push(`${indent(10)}color = ${value(lineNumPart, 'color')},`);
  body.push(`${indent(10)}fontFamily = fonts.resolve(WerewolfFontRole.Mono),`);
  body.push(`${indent(10)}fontSize = ${value('root', 'font-size')},`);
  body.push(`${indent(10)}lineHeight = ${value('root', 'line-height')},`);
  body.push(`${indent(10)}fontFeatureSettings = "tnum",`);
  body.push(`${indent(9)}),`);
  body.push(`${indent(8)})`);
  body.push(`${indent(7)}}`);
  body.push(`${indent(6)}}`);
  body.push(`${indent(6)}BasicText(`);
  body.push(`${indent(7)}text = lineText.ifEmpty { " " },`);
  body.push(`${indent(7)}softWrap = false,`);
  body.push(`${indent(7)}style = TextStyle(`);
  body.push(`${indent(8)}color = ${value('root', 'color')},`);
  body.push(`${indent(8)}fontFamily = fonts.resolve(WerewolfFontRole.Mono),`);
  body.push(`${indent(8)}fontSize = ${value('root', 'font-size')},`);
  body.push(`${indent(8)}lineHeight = ${value('root', 'line-height')},`);
  body.push(`${indent(7)}),`);
  body.push(`${indent(6)})`);
  body.push(`${indent(5)}}`);
  body.push(`${indent(4)}}`);
  body.push(`${indent(3)}}`);
  body.push(`${indent(2)}}`);
  body.push(`${indent(2)}if (!hasHeader && showCopyButton) {`);
  body.push(`${indent(3)}Box(`);
  body.push(`${indent(4)}modifier = Modifier`);
  body.push(`${indent(5)}.align(Alignment.TopEnd)`);
  body.push(`${indent(5)}.padding(t.spacingXs),`);
  body.push(`${indent(3)}) {`);
  for (const line of copyButtonLines) body.push(`${indent(4)}${line}`);
  body.push(`${indent(3)}}`);
  body.push(`${indent(2)}}`);
  body.push(`${indent(1)}}`);
  body.push('}');
  void copyIcon;
  return composable(model, params, body);
}

function stepPreludeLines(model, step, use) {
  if (hasKind(model.ir.structure?.root, 'field')) use('dev.werewolfui.runtime.WerewolfNumberText');
  if (!model.field && !step.nullable && model.ir.props[step.min]?.default !== undefined) {
    return [
      `val atMin = ${step.prop} <= ${step.min}`,
      `val atMax = ${step.max} != null && ${step.prop} >= ${step.max}`,
      `val formattedValue = if (${step.prop} % 1f == 0f) ${step.prop}.toLong().toString() else ${step.prop}.toString()`,
      'val onStep: (Float) -> Unit = { direction ->',
      `${indent(1)}val moved = ${step.min} + Math.round((${step.prop} + direction * ${step.step} - ${step.min}) / ${step.step}) * ${step.step}`,
      `${indent(1)}val next = moved.coerceIn(${step.min}, maxOf(${step.min}, ${step.max} ?: Float.POSITIVE_INFINITY))`,
      `${indent(1)}if (next != ${step.prop}) ${step.event}(next)`,
      '}',
    ];
  }
  use('androidx.compose.runtime.LaunchedEffect');
  use('androidx.compose.runtime.getValue');
  use('androidx.compose.runtime.mutableStateOf');
  use('androidx.compose.runtime.remember');
  use('androidx.compose.runtime.setValue');
  const minOptional = model.ir.props[step.min]?.default === undefined;
  const originExpr = minOptional ? `${step.min} ?: 0f` : step.min;
  const atMinExpr = step.nullable
    ? (minOptional ? `${step.min} != null && ${step.prop} != null && ${step.prop} <= ${step.min}` : `${step.prop} != null && ${step.prop} <= ${step.min}`)
    : (minOptional ? `${step.min} != null && ${step.prop} <= ${step.min}` : `${step.prop} <= ${step.min}`);
  const atMaxExpr = step.nullable
    ? `${step.max} != null && ${step.prop} != null && ${step.prop} >= ${step.max}`
    : `${step.max} != null && ${step.prop} >= ${step.max}`;
  const clampLines = [
    minOptional ? `val cappedLow = if (${step.min} != null) maxOf(${step.min}, moved) else moved` : `val cappedLow = maxOf(${step.min}, moved)`,
    `val next = if (${step.max} != null) minOf(${step.max}, cappedLow) else cappedLow`,
  ];
  const lines = [
    `val formatNumber: (Float?) -> String = { number -> if (number == null) "" else if (number % 1f == 0f) number.toLong().toString() else number.toString() }`,
    `var draftText by remember { mutableStateOf(formatNumber(${step.prop})) }`,
    'var parseInvalid by remember { mutableStateOf(false) }',
    'var rangeInvalid by remember { mutableStateOf(false) }',
    'var wasFocused by remember { mutableStateOf(false) }',
    `LaunchedEffect(${step.prop}) {`,
    `${indent(1)}if (!wasFocused) {`,
    `${indent(2)}draftText = formatNumber(${step.prop})`,
    `${indent(2)}parseInvalid = false`,
    `${indent(2)}rangeInvalid = false`,
    `${indent(1)}}`,
    '}',
    'val effectiveInvalid = invalid || parseInvalid || rangeInvalid',
    `val atMin = ${atMinExpr}`,
    `val atMax = ${atMaxExpr}`,
    'val onStep: (Float) -> Unit = { direction ->',
    `${indent(1)}val origin = ${originExpr}`,
    `${indent(1)}val base = ${step.prop} ?: origin`,
    `${indent(1)}val moved = origin + Math.round((base + direction * ${step.step} - origin) / ${step.step}) * ${step.step}`,
    ...clampLines.map((line) => `${indent(1)}${line}`),
    `${indent(1)}parseInvalid = false`,
    `${indent(1)}rangeInvalid = false`,
    `${indent(1)}draftText = formatNumber(next)`,
    `${indent(1)}if (next != ${step.prop}) ${step.event}(next)`,
    '}',
  ];
  if (model.field) {
    const minCheck = minOptional ? `(${step.min} != null && parsed < ${step.min})` : `(parsed < ${step.min})`;
    const maxCheck = `(${step.max} != null && parsed > ${step.max})`;
    lines.push(
      'val commitDraft: () -> Unit = {',
      `${indent(1)}val trimmed = draftText.trim()`,
      `${indent(1)}if (trimmed.isEmpty()) {`,
      `${indent(2)}parseInvalid = false`,
      `${indent(2)}rangeInvalid = false`,
      `${indent(2)}if (${step.prop} != null) ${step.event}(null)`,
      `${indent(1)}} else {`,
      `${indent(2)}val parsed = WerewolfNumberText.parse(trimmed)`,
      `${indent(2)}if (parsed == null) {`,
      `${indent(3)}parseInvalid = true`,
      `${indent(3)}rangeInvalid = false`,
      `${indent(2)}} else {`,
      `${indent(3)}val outOfRange = ${minCheck} || ${maxCheck}`,
      ...(step.clampOnBlur
        ? [
            `${indent(3)}if (!${step.clampOnBlur} && outOfRange) {`,
            `${indent(4)}parseInvalid = false`,
            `${indent(4)}rangeInvalid = true`,
            `${indent(3)}} else {`,
          ]
        : [`${indent(3)}run {`]),
      `${indent(4)}parseInvalid = false`,
      `${indent(4)}rangeInvalid = false`,
      `${indent(4)}val origin = ${originExpr}`,
      `${indent(4)}${minOptional ? `val clampedLow = if (${step.min} != null) maxOf(${step.min}, parsed) else parsed` : `val clampedLow = maxOf(${step.min}, parsed)`}`,
      `${indent(4)}val clamped = if (${step.max} != null) minOf(${step.max}, clampedLow) else clampedLow`,
      `${indent(4)}val rounded = origin + Math.round((clamped - origin) / ${step.step}) * ${step.step}`,
      `${indent(4)}${minOptional ? `val finalLow = if (${step.min} != null) maxOf(${step.min}, rounded) else rounded` : `val finalLow = maxOf(${step.min}, rounded)`}`,
      `${indent(4)}val finalValue = if (${step.max} != null) minOf(${step.max}, finalLow) else finalLow`,
      `${indent(4)}draftText = formatNumber(finalValue)`,
      `${indent(4)}if (finalValue != ${step.prop}) ${step.event}(finalValue)`,
      `${indent(3)}}`,
      `${indent(2)}}`,
      `${indent(1)}}`,
      '}',
    );
  }
  return lines;
}

function stepButtonLines(model, node, use) {
  use('androidx.compose.ui.Modifier');
  use('androidx.compose.ui.semantics.contentDescription');
  use('androidx.compose.ui.semantics.semantics');
  if (model.field) use('androidx.compose.foundation.layout.fillMaxWidth');
  const decrement = node.part === model.step.decrement;
  const modifierExpr = model.field
    ? `Modifier.weight(1f).fillMaxWidth().semantics { contentDescription = ${decrement ? 'decrementLabel' : 'incrementLabel'} }`
    : `Modifier.semantics { contentDescription = ${decrement ? 'decrementLabel' : 'incrementLabel'} }`;
  return [
    `${model.typeName.replace(/Rendering$/, '')}${decrement ? 'Decrement' : 'Increment'}(`,
    `${indent(1)}onClick = { onStep(${decrement ? '-1f' : '1f'}) },`,
    `${indent(1)}enabled = enabled && !${decrement ? 'atMin' : 'atMax'},`,
    `${indent(1)}size = size,`,
    `${indent(1)}modifier = ${modifierExpr},`,
    ')',
  ];
}

function selectLocal(model) {
  return `Local${model.typeName}`;
}

// The selected item's mark slides from the item selected before (structure `slides`): the group owns one
// WerewolfMarkSlide that its items report their places to.
function slidesMark(model) {
  return model.ir.selectSlides === true || (model.ir.selectRole === 'item' && slideParts(model.ir.structure.root).size > 0);
}

function selectContextLines(model, use) {
  use('androidx.compose.runtime.staticCompositionLocalOf');
  const slides = slidesMark(model);
  if (slides) use('dev.werewolfui.runtime.WerewolfMarkSlide');
  if (model.baselineMarkOffset) {
    use('androidx.compose.ui.unit.Dp');
    use('androidx.compose.ui.unit.dp');
  }
  const name = `${model.typeName}Selection`;
  const inherited = model.ir.selectInherited ?? [];
  // An inherited prop is an enum axis such as size, or a boolean that both the group and its items fill by.
  const defaults = inherited.map((prop) => {
    const definition = model.ir.props[prop];
    if (definition.type === 'boolean') return String(definition.default === true);
    return `${enumTypeName(model, prop)}.${kotlinEnumCase(String(definition.default ?? definition.values[0]))}`;
  });
  return [
    `internal class ${name}(`,
    `${indent(1)}val value: String?,`,
    `${indent(1)}val onValueChange: (String) -> Unit,`,
    `${indent(1)}val enabled: Boolean,`,
    ...inherited.map((prop) => `${indent(1)}val ${prop}: ${model.ir.props[prop].type === 'boolean' ? 'Boolean' : enumTypeName(model, prop)},`),
    ...(slides ? [`${indent(1)}val markSlide: WerewolfMarkSlide?,`] : []),
    ...(model.baselineMarkOffset ? [`${indent(1)}val markOffsetY: Dp = 0.dp,`] : []),
    ')',
    '',
    `internal val ${selectLocal(model)} = staticCompositionLocalOf { ${name}(${['null', '{}', 'true', ...defaults, ...(slides ? ['null'] : [])].join(', ')}) }`,
  ];
}

function selectGroupLines(model, select, use, warnings) {
  use('androidx.compose.runtime.Composable');
  use('androidx.compose.ui.Modifier');
  use('dev.werewolfui.runtime.LocalWerewolf');
  const omit = new Set([select.prop, select.event, select.fallback].filter(Boolean));
  const rest = parameterLines(model, use, omit);
  const fallback = select.fallback ?? 'defaultValue';
  const controlled = [`${select.prop}: String?,`, `${select.event}: (String) -> Unit,`, ...rest];
  use('androidx.compose.runtime.getValue');
  use('androidx.compose.runtime.mutableStateOf');
  use('androidx.compose.runtime.remember');
  use('androidx.compose.runtime.setValue');
  const uncontrolledParams = [`${fallback}: String? = null,`, ...rest];
  const names = rest.map((line) => line.replace(/,$/, '').split(':')[0].trim());
  const uncontrolledBody = [
    `var ${select.prop} by remember { mutableStateOf(${fallback}) }`,
    `${model.typeName}(`,
    `${indent(1)}${select.prop} = ${select.prop},`,
    `${indent(1)}${select.event} = { ${select.prop} = ${select.clearable ? 'it.ifEmpty { null }' : 'it'} },`,
    ...names.map((name) => `${indent(1)}${name} = ${name},`),
    ')',
  ];
  return [
    ...composable(model, controlled, functionBody(model, use, warnings)),
    '',
    ...composable(model, uncontrolledParams, uncontrolledBody),
  ];
}

function selectItemLines(model, select, use, warnings) {
  use('androidx.compose.runtime.Composable');
  use('androidx.compose.ui.Modifier');
  use('dev.werewolfui.runtime.LocalWerewolf');
  const overridable = model.ir.selectBase === 'toggle-group' ? new Set(['size', 'variant']) : new Set();
  const omitted = new Set(['checked', ...(toggleAlias(model) ? [toggleAlias(model)] : []), ...(model.ir.selectInherited ?? []).filter((prop) => !overridable.has(prop))]);
  const params = parameterLines(model, use, omitted, overridable);
  return composable(model, params, functionBody(model, use, warnings));
}

function buildModel(ir, warnings) {
  for (const warning of behaviorWarnings(ir.behavior)) warnings.add(warning);
  const typeName = publicType(ir.name);
  const busy = ir.behavior?.busy?.when ?? null;
  if (busy && ir.props?.[busy]?.type !== 'boolean') warnings.add(`busy when ${busy} needs a boolean prop`);
  const states = new Set();
  for (const combination of ir.combinations) {
    if (combination.state === 'default') continue;
    for (const atom of combination.state.split('+')) states.add(atom);
  }
  const prepared = withStateBooleans(ir, states);
  ir = prepared.ir;
  const toggle = ir.selectRole === 'item' ? { prop: 'checked', event: null, fallback: null, on: 'press' } : toggleOf(ir);
  const toggleAtom = toggle ? (states.has('checked') ? 'checked' : states.has('selected') ? 'selected' : toggle.prop) : null;
  walkKinds(ir.structure?.root, 'root', warnings);
  const model = {
    ir,
    typeName,
    states,
    groups: buildGroups(ir, warnings),
    pressable: Boolean(ir.props?.onPress) && !(ir.staticRole === 'item' && ir.a11y?.native?.action?.event === 'onPress'),
    busy,
    clear: clearOf(ir),
    reveal: revealOf(ir),
    pulse: pulseOf(ir),
    field: hasKind(ir.structure?.root, 'field'),
    addons: hasAddon(ir.structure?.root),
    toggle,
    toggleAtom,
    progress: ir.behavior?.progress ?? null,
    present: presentOf(ir),
    step: stepOf(ir),
    stack: stackOf(ir),
    cluster: clusterOf(ir),
    cells: cellsOf(ir),
    enumType: ir.stepRole === 'button' ? publicType(ir.stepBase) : ir.pickerBase ? publicType(ir.pickerBase) : null,
    triState: Boolean(toggle) && ir.props?.indeterminate?.type === 'boolean',
    extraBooleans: prepared.added,
    iconOnlyInit: !toggle && ir.props?.iconOnly?.type === 'boolean' && ir.props?.accessibilityLabel?.type === 'string',
    circle: !toggle && ir.props?.iconOnly?.type === 'boolean' && ir.props?.accessibilityLabel?.type === 'string' && ir.props?.shape?.type === 'enum' && (ir.props.shape.values ?? []).includes('circle'),
    mark: markOf(ir),
    usedSlots: usedSlotNames(ir.structure?.root),
  };
  model.emitted = emittedParts(ir);
  model.tracked = trackedStates(model);
  for (const state of states) atomCondition(state, ir);
  return model;
}

const ENVIRONMENT = new Set(['hover', 'pressed', 'focus-visible']);

function emittedParts(ir) {
  const parts = new Set();
  const visit = (node, isRoot) => {
    if (!node) return;
    const name = whenName(node.when);
    if (name && !ir.props?.[name]) return;
    const part = node.part ?? (isRoot ? 'root' : null);
    if (part) parts.add(part);
    if (node.kind === 'meter' && node.indicator) parts.add(node.indicator);
    for (const child of node.children ?? []) visit(child, false);
  };
  visit(ir.structure?.root, true);
  return parts;
}

function atomsIn(tree, found) {
  if (!tree || typeof tree !== 'object') return;
  if (tree.kind === 'states') {
    for (const branch of tree.branches ?? []) {
      for (const atom of String(branch.state).split('+')) found.add(atom);
    }
  }
  if (tree.kind === 'switch') {
    for (const item of tree.cases ?? []) atomsIn(item.node, found);
  }
}

function trackedStates(model) {
  const changing = new Set();
  for (const group of model.groups) {
    if (!model.emitted.has(group.part)) continue;
    atomsIn(groupTree(model, group), changing);
  }
  const tracked = new Set(model.states);
  for (const atom of ENVIRONMENT) if (!changing.has(atom)) tracked.delete(atom);
  return tracked;
}

function whenIsDeferred(model, when) {
  const name = whenName(when);
  return Boolean(name) && !model.ir.props?.[name];
}

function buildGroups(ir, warnings) {
  const order = partOrder(ir.structure?.root);
  const groups = new Map();
  for (const combination of ir.combinations) {
    const selection = {};
    for (const key of Object.keys(combination)) {
      if (key !== 'state' && key !== 'bindings') selection[key] = combination[key];
    }
    for (const binding of combination.bindings) {
      if (binding.part === 'hitArea') continue;
      const row = roles[binding.role];
      if (!row) {
        warnings.add(`${binding.part} ${binding.property} has no Kotlin role`);
        continue;
      }
      if (row.native === 'skip') continue;
      if (row.native === 'deferred') {
        warnings.add(`${binding.part} ${binding.property} is deferred`);
        continue;
      }
      if (runtimeOwned(ir, binding, 'kotlin')) continue;
      if (binding.role === 'corner' && binding.property !== 'border-radius' && binding.property !== 'border-top-radius') {
        warnings.add(`${binding.part} ${binding.property} is not emitted yet`);
        continue;
      }
      if (!TYPES[binding.property]) {
        warnings.add(`${binding.part} ${binding.property} is not emitted yet`);
        continue;
      }
      const key = `${binding.part}\u0000${binding.property}`;
      if (!groups.has(key)) groups.set(key, { part: binding.part, property: binding.property, entries: new Map() });
      groups.get(key).entries.set(JSON.stringify([selection, combination.state]), codeFor(binding, selection, ir));
    }
  }
  return [...groups.values()].sort((left, right) => {
    const rank = (part) => {
      const index = order.indexOf(part);
      return index < 0 ? order.length : index;
    };
    return rank(left.part) - rank(right.part) || (left.part < right.part ? -1 : left.part > right.part ? 1 : 0)
      || (left.property < right.property ? -1 : 1);
  });
}

function codeFor(binding, selection, ir) {
  const code = tokenCodeFor(binding, selection, ir);
  const source = binding.expr ?? binding.token ?? '';
  if (TYPES[binding.property] === 'Dp' && /(^|[^a-z-])line-height-/.test(source)) return `with(LocalDensity.current) { (${code}).toDp() }`;
  return code;
}

function tokenCodeFor(binding, selection, ir) {
  if (binding.expr) {
    const props = {};
    for (const [key, value] of Object.entries(selection)) props[key] = String(value);
    try {
      return emitExpr(binding.expr, { platform: 'kotlin', tokens: ANY_TOKEN, props });
    } catch (cause) {
      throw new Error(`${ir.name}: expression "${binding.expr}" cannot be emitted: ${cause.message}`);
    }
  }
  const type = binding.token?.startsWith('duration-') ? 'duration' : undefined;
  return tokenReference(binding.token, { platform: 'kotlin', type });
}

function hasKind(node, kind) {
  if (!node) return false;
  if (node.kind === kind) return true;
  return (node.children ?? []).some((child) => hasKind(child, kind));
}

function hasAddon(node) {
  if (!node) return false;
  if (node.slot === 'leadingText' || node.slot === 'trailingText') return true;
  return (node.children ?? []).some(hasAddon);
}

function usedSlotNames(node, found = new Set()) {
  if (!node) return found;
  if (node.slot) found.add(node.slot);
  for (const child of node.children ?? []) usedSlotNames(child, found);
  return found;
}

function partOrder(root) {
  const order = [];
  const visit = (node, isRoot) => {
    if (!node) return;
    const part = node.part ?? (isRoot ? 'root' : undefined);
    if (part && !order.includes(part)) order.push(part);
    for (const child of node.children ?? []) visit(child, false);
  };
  visit(root, true);
  if (!order.includes('root')) order.unshift('root');
  return order;
}

function functionLines(model, use, warnings) {
  use('androidx.compose.runtime.Composable');
  use('androidx.compose.ui.Modifier');
  use('dev.werewolfui.runtime.LocalWerewolf');
  if (model.present) return presentLines(model, use, warnings);
  if (!model.toggle) {
    const omit = new Set(model.mark ? [model.mark.label, model.mark.ring].filter(Boolean) : []);
    const optionalButtonOverrides = joinsButtonGroup(model) ? new Set(['size', 'variant']) : new Set();
    const params = parameterLines(model, use, omit, optionalButtonOverrides);
    const lines = composable(model, params, functionBody(model, use, warnings));
    if (model.mark) return [...lines, '', ...markLines(model, use)];
    if (!model.iconOnlyInit) return lines;
    return [...iconOnlyWrapper(model, params), '', ...lines];
  }
  const omit = new Set([model.toggle.prop, model.toggle.event, model.toggle.fallback, toggleAlias(model)].filter(Boolean));
  const rest = parameterLines(model, use, omit);
  const controlled = [
    `${model.toggle.prop}: Boolean,`,
    `${model.toggle.event}: (Boolean) -> Unit,`,
    ...rest,
  ];
  return [
    ...composable(model, controlled, functionBody(model, use, warnings)),
    '',
    ...uncontrolledLines(model, use, rest),
  ];
}

function toggleAlias(model) {
  return model.toggle && model.toggleAtom !== model.toggle.prop ? model.toggleAtom : null;
}

function emitMenu(ir, version) {
  const typeName = publicType(ir.name);
  const prop = ir.behavior?.present?.prop ?? 'open';
  const event = ir.behavior?.present?.event ?? 'onOpenChange';
  const body = [
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}sections: List<WerewolfMenuSection>,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}${prop}: Boolean? = null,`,
    `${indent(1)}${event}: ((Boolean) -> Unit)? = null,`,
    `${indent(1)}side: WerewolfOverlaySide = WerewolfOverlaySide.Bottom,`,
    `${indent(1)}align: WerewolfOverlayAlign = WerewolfOverlayAlign.Start,`,
    `${indent(1)}trigger: @Composable () -> Unit,`,
    ') {',
    `${indent(1)}WerewolfMenuTrigger(`,
    `${indent(2)}sections = sections,`,
    `${indent(2)}modifier = modifier,`,
    `${indent(2)}open = ${prop},`,
    `${indent(2)}onOpenChange = ${event},`,
    `${indent(2)}side = side,`,
    `${indent(2)}align = align,`,
    `${indent(2)}trigger = trigger,`,
    `${indent(1)})`,
    '}',
  ];
  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [
        'androidx.compose.runtime.Composable',
        'androidx.compose.ui.Modifier',
        'dev.werewolfui.runtime.WerewolfMenuSection',
        'dev.werewolfui.runtime.WerewolfMenuTrigger',
        'dev.werewolfui.runtime.WerewolfOverlayAlign',
        'dev.werewolfui.runtime.WerewolfOverlaySide',
      ],
      body,
    }),
    warnings: [],
  };
}

function presentLines(model, use, warnings) {
  const { prop, event, fallback, layer, dismissOnScrim, swipe } = model.present;
  const isPopover = layer === 'popover';
  const omit = new Set([prop, event, fallback, 'title'].filter(Boolean));
  if (isPopover) {
    use('dev.werewolfui.runtime.WerewolfOverlayAlign');
    use('dev.werewolfui.runtime.WerewolfOverlaySide');
    use('dev.werewolfui.runtime.WerewolfPopoverAnchor');
    const rest = parameterLines(model, use, omit);
    const contentIndex = rest.findIndex((line) => line.startsWith('content:'));
    if (contentIndex >= 0) rest.splice(contentIndex, 0, 'trigger: @Composable () -> Unit,');
    else rest.push('trigger: @Composable () -> Unit,');
    const params = [`${prop}: Boolean,`, `${event}: (Boolean) -> Unit,`, ...rest];
    const rawBody = functionBody(model, use, warnings);
    const firstMod = rawBody.findIndex((line) => /^\s*modifier = modifier\b/.test(line));
    const surfaceBody = rawBody.map((line, index) => (index === firstMod ? line.replace('modifier = modifier', 'modifier = Modifier') : line));
    const call = [
      'WerewolfPopoverAnchor(',
      `${indent(1)}open = ${prop},`,
      `${indent(1)}onOpenChange = ${event},`,
      `${indent(1)}modifier = modifier,`,
      `${indent(1)}modal = modal,`,
      `${indent(1)}side = side,`,
      `${indent(1)}align = align,`,
      `${indent(1)}trigger = trigger,`,
      ') {',
      ...surfaceBody.map((line) => `${indent(1)}${line}`),
      '}',
    ];
    return composable(model, params, call);
  }
  use('dev.werewolfui.runtime.WerewolfLayer');
  use('dev.werewolfui.runtime.WerewolfPresent');
  const params = [`${prop}: Boolean,`, `${event}: (Boolean) -> Unit,`, 'title: String,', ...parameterLines(model, use, omit)];
  const detents = detentValues(model);
  if (detents) use('dev.werewolfui.runtime.WerewolfDetent');
  const sizeType = `${model.typeName}Size`;
  const call = [
    ...(detents
      ? [
        'val detent = when (size) {',
        ...detents.map((value) => `${indent(1)}${sizeType}.${kotlinEnumCase(value)} -> WerewolfDetent.${kotlinEnumCase(value)}`),
        '}',
      ]
      : []),
    'WerewolfPresent(',
    `${indent(1)}open = ${prop},`,
    `${indent(1)}layer = WerewolfLayer.${layer === 'dialog' ? 'Dialog' : 'Sheet'},`,
    `${indent(1)}title = title,`,
    `${indent(1)}onDismissRequest = { ${event}(false) },`,
    ...(detents ? [`${indent(1)}detent = detent,`] : []),
    `${indent(1)}dismissOnScrim = ${dismissOnScrim},`,
    ...(swipe ? [`${indent(1)}swipeToDismiss = ${swipe},`] : []),
    ') {',
    ...functionBody(model, use, warnings).map((line) => `${indent(1)}${line}`),
    '}',
  ];
  return composable(model, params, call);
}

const DETENT_SIZES = ['sm', 'md', 'lg', 'full'];

function detentValues(model) {
  if (model.present.layer !== 'sheet' || model.ir.props?.size?.type !== 'enum') return null;
  const values = model.ir.props.size.values.map(String);
  const unknown = values.filter((value) => !DETENT_SIZES.includes(value));
  if (unknown.length) throw Object.assign(new Error(`${model.ir.name}: size ${unknown.join(', ')} has no WerewolfDetent.`), { unsupported: true });
  return values;
}

function hasHandleLabel(model) {
  return model.present?.layer === 'sheet' && model.ir.props?.handleLabel?.type === 'string';
}

function hasShowCloseButton(model) {
  return model.present?.layer === 'sheet' && model.ir.props?.showCloseButton?.type === 'boolean';
}

function composable(model, params, body) {
  const lines = [];
  if (body.some((line) => /\bFlowRow\(/.test(line))) lines.push('@OptIn(ExperimentalLayoutApi::class)');
  lines.push('@Composable', `${model.ir.stepRole === 'button' || model.ir.pickerRole ? 'private fun' : 'fun'} ${model.typeName}(`);
  for (const param of params) lines.push(`${indent(1)}${param}`);
  lines.push(') {');
  for (const line of body) lines.push(`${indent(1)}${line}`);
  lines.push('}');
  return lines;
}

function uncontrolledLines(model, use, rest) {
  use('androidx.compose.runtime.getValue');
  use('androidx.compose.runtime.mutableStateOf');
  use('androidx.compose.runtime.remember');
  use('androidx.compose.runtime.setValue');
  const fallback = model.toggle.fallback ?? 'defaultChecked';
  const params = [`${fallback}: Boolean = false,`, ...rest];
  const names = params.map((line) => line.replace(/,$/, '').split(':')[0].trim());
  const mixed = model.triState;
  const body = [
    `var ${model.toggle.prop} by remember { mutableStateOf(${fallback}) }`,
    ...(mixed ? ['var mixed by remember { mutableStateOf(indeterminate) }'] : []),
    `${model.typeName}(`,
    `${indent(1)}${model.toggle.prop} = ${model.toggle.prop},`,
    `${indent(1)}${model.toggle.event} = { ${mixed ? 'mixed = false; ' : ''}${model.toggle.prop} = it },`,
    ...names.filter((name) => name !== fallback).map((name) => `${indent(1)}${name} = ${mixed && name === 'indeterminate' ? 'mixed' : name},`),
    ')',
  ];
  return composable(model, params, body);
}

// The labelled overload: no iconOnly, accessibilityLabel or circle shape, so a labelled circle does not compile.
function markOnly(model, part) {
  return Boolean(model.mark?.ringPart) && part === model.mark.ringPart;
}

// The dot-only overload: no label, a required accessibilityLabel, only the mark part (and its ring) drawn.
function markLines(model, use) {
  const { mark } = model;
  const parts = new Set([mark.part, mark.ringPart].filter(Boolean));
  for (const name of [
    'androidx.compose.foundation.background',
    'androidx.compose.foundation.layout.Box',
    'androidx.compose.foundation.layout.height',
    'androidx.compose.foundation.layout.width',
    'androidx.compose.ui.semantics.Role',
    'androidx.compose.ui.semantics.clearAndSetSemantics',
    'androidx.compose.ui.semantics.contentDescription',
    'androidx.compose.ui.semantics.hideFromAccessibility',
    'androidx.compose.ui.semantics.role',
  ]) use(name);
  const styling = new Set();
  for (const group of model.groups) {
    if (!parts.has(group.part)) continue;
    const visit = (tree) => {
      if (!tree || tree.kind === 'leaf' || tree.kind === 'states') return;
      styling.add(tree.axis);
      for (const item of tree.cases ?? []) visit(item.node);
    };
    visit(groupTree(model, group));
  }
  const params = [`${mark.label}: String,`, 'modifier: Modifier = Modifier,'];
  if (mark.ring) params.push(`${mark.ring}: Boolean = false,`);
  for (const [prop, definition] of Object.entries(model.ir.props ?? {}).sort(([left], [right]) => left.localeCompare(right))) {
    if (!styling.has(prop) || definition.type !== 'enum') continue;
    const type = enumTypeName(model, prop);
    params.push(`${prop}: ${type} = ${type}.${kotlinEnumCase(String(definition.default ?? definition.values[0]))},`);
  }
  const body = ['val t = LocalWerewolf.current'];
  for (const group of model.groups) if (parts.has(group.part)) body.push(...propertyLines(model, group, use));
  for (const line of shapeLines(model, use)) {
    if ([...parts].some((part) => line.startsWith(`val ${camel(part)}Shape `))) body.push(line);
  }
  const part = mark.part;
  const ring = mark.ringPart;
  const outer = [
    `${indent(2)}.clearAndSetSemantics {`,
    `${indent(3)}if (${mark.label}.isEmpty()) hideFromAccessibility() else {`,
    `${indent(4)}role = Role.Image`,
    `${indent(4)}contentDescription = ${mark.label}`,
    `${indent(3)}}`,
    `${indent(2)}}`,
  ];
  if (mark.ring) {
    use('androidx.compose.ui.graphics.Color');
    outer.push(`${indent(2)}.background(if (${mark.ring}) ${value(ring, 'background-color')} else Color.Transparent, ${camel(ring)}Shape)`);
    if (has(model, ring, 'padding')) {
      use('androidx.compose.foundation.layout.padding');
      use('androidx.compose.ui.unit.dp');
      outer.push(`${indent(2)}.padding(if (${mark.ring}) ${value(ring, 'padding')} else 0.dp)`);
    }
  }
  outer[outer.length - 1] += ',';
  const dotShadow = has(model, part, 'box-shadow')
    ? (() => {
      use('dev.werewolfui.runtime.werewolfShadow');
      return `.werewolfShadow(${value(part, 'box-shadow')}, ${camel(part)}Shape)`;
    })()
    : '';
  body.push(
    'Box(',
    `${indent(1)}modifier = modifier`,
    ...outer,
    ') {',
    `${indent(1)}Box(modifier = Modifier.width(${value(part, 'width')}).height(${value(part, 'height')})${dotShadow}.background(${value(part, 'background-color')}, ${camel(part)}Shape))`,
    '}',
  );
  return composable(model, params, body);
}

function iconOnlyWrapper(model, params) {
  const bare = params.map((line) => line.replace(/,$/, ''));
  const signature = bare.filter((line) => !line.startsWith('iconOnly:') && !line.startsWith('accessibilityLabel:') && !(model.circle && line.startsWith('shape:')));
  const args = bare.map((line) => {
    const name = line.slice(0, line.indexOf(':'));
    if (name === 'iconOnly') return 'iconOnly = false';
    if (name === 'accessibilityLabel') return 'accessibilityLabel = ""';
    if (model.circle && name === 'shape') return `shape = ${enumTypeName(model, 'shape')}.Default`;
    return `${name} = ${name}`;
  });
  return [
    '@Composable',
    `fun ${model.typeName}(`,
    ...signature.map((line) => `${indent(1)}${line},`),
    ') {',
    `${indent(1)}${model.typeName}(`,
    ...args.map((line) => `${indent(2)}${line},`),
    `${indent(1)})`,
    '}',
  ];
}

function functionBody(model, use, warnings) {
  const lines = ['val t = LocalWerewolf.current'];
  if (model.ir.name === 'avatar') {
    use('dev.werewolfui.runtime.LocalWerewolfAvatarOverride');
    lines.push('val avatarOverride = LocalWerewolfAvatarOverride.current');
  }
  if (model.present?.layer === 'sheet') {
    use('dev.werewolfui.runtime.LocalWerewolfSheetController');
    use('dev.werewolfui.runtime.LocalWerewolfSheetStyle');
    lines.push('val sheetController = LocalWerewolfSheetController.current');
  }
  if (joinsButtonGroup(model)) {
    use('dev.werewolfui.runtime.LocalWerewolfButtonGroup');
    use('dev.werewolfui.runtime.WerewolfGroupButtonSize');
    use('dev.werewolfui.runtime.WerewolfGroupButtonVariant');
    lines.push('val buttonGroup = LocalWerewolfButtonGroup.current');
    lines.push('val resolvedSize = size ?: buttonGroup?.size?.let { WerewolfButtonSize.fromGroup(it) } ?: WerewolfButtonSize.Md');
    lines.push('val resolvedVariant = variant ?: buttonGroup?.variant?.let { WerewolfButtonVariant.fromGroup(it) } ?: WerewolfButtonVariant.Solid');
    lines.push('@Suppress("NAME_SHADOWING") val size = resolvedSize');
    lines.push('@Suppress("NAME_SHADOWING") val variant = resolvedVariant');
  }
  if (model.ir.itemsRole === 'item') lines.push(...itemsEarlyLines(model, use));
  if (model.ir.itemsRole) {
    use('dev.werewolfui.runtime.LocalWerewolfInLayer');
    lines.push('val inLayer = LocalWerewolfInLayer.current');
  }
  if (model.ir.staticRole === 'item') lines.push(...staticItemEarlyLines(model, use));
  if (model.step) lines.push(...stepPreludeLines(model, model.step, use));
  if (model.progress) {
    const { value: valueName, max: maxName } = model.progress;
    lines.push(`val progressFraction: Float? = ${valueName}?.let { if (${maxName} > 0f) (it / ${maxName}).coerceIn(0f, 1f) else 0f }`);
  }
  if (model.ir.structure?.root?.aspectRatio) {
    const propName = model.ir.structure.root.aspectRatio;
    const typeName = enumTypeName(model, propName);
    const values = model.ir.props?.[propName]?.values ?? [];
    lines.push(`val rootAspectRatio: Float = when (${propName}) {`);
    for (const v of values) {
      const [w, h] = String(v).split(':');
      lines.push(`${indent(1)}${typeName}.${kotlinEnumCase(v)} -> ${w}f / ${h}f`);
    }
    lines.push('}');
  }
  if (toggleAlias(model) && model.ir.selectRole !== 'item') lines.push(`val ${toggleAlias(model)} = ${model.toggle.prop}`);
  if (model.ir.selectRole === 'item') {
    const select = model.ir.behavior.select;
    const overridable = model.ir.selectBase === 'toggle-group' ? new Set(['size', 'variant']) : new Set();
    lines.push(`val group = ${selectLocal({ typeName: publicType(model.ir.selectBase) })}.current`);
    lines.push(`val checked = group.value == ${select.prop}`);
    lines.push('val isEnabled = enabled && group.enabled');
    for (const prop of model.ir.selectInherited ?? []) {
      if (overridable.has(prop)) {
        lines.push(`val ${prop} = ${prop} ?: group.${prop}`);
      } else {
        lines.push(`val ${prop} = group.${prop}`);
      }
    }
    if (toggleAlias(model)) lines.push(`val ${toggleAlias(model)} = checked`);
  }
  const declared = {
    pressed: model.states.has('pressed'),
    hover: model.states.has('hover'),
    focus: model.states.has('focus-visible'),
  };
  const needs = {
    pressed: model.tracked.has('pressed'),
    hover: model.tracked.has('hover'),
    focus: model.tracked.has('focus-visible'),
  };
  const rootPart = model.ir.stepRole === 'button' || model.ir.pickerRole ? nodePart(model, model.ir.structure?.root) : model.ir.itemsRole === 'item' ? 'listItem' : 'root';
  const hasMotion = has(model, rootPart, 'transition-duration') && has(model, rootPart, 'transition-timing-function');
  const hasScale = model.groups.some((group) => group.property === 'scale' && model.emitted.has(group.part));
  if (hasMotion || hasScale || model.busy || (model.ir.selectRole === 'item' && slidesMark(model))) {
    use('dev.werewolfui.runtime.rememberReduceMotion');
    lines.push('val reduced = rememberReduceMotion()');
  }
  if (model.busy && model.ir.props?.loadingLabel?.type !== 'string') {
    use('dev.werewolfui.runtime.LocalWerewolfStrings');
    lines.push('val busyLabel = LocalWerewolfStrings.current.busy');
  }
  if (declared.pressed || declared.hover || declared.focus || model.pressable || model.toggle) {
    use('androidx.compose.runtime.remember');
    use('androidx.compose.foundation.interaction.MutableInteractionSource');
    lines.push('val interactionSource = remember { MutableInteractionSource() }');
  }
  if (model.ir.itemsRole === 'item') lines.push(...itemsInteractionLines(model, use));
  if (declared.pressed) {
    use('androidx.compose.runtime.getValue');
    use('androidx.compose.foundation.interaction.collectIsPressedAsState');
    lines.push(`val ${model.ir.props?.pressed ? 'pressedNow' : 'pressed'} by interactionSource.collectIsPressedAsState()`);
  }
  if (declared.hover) {
    use('androidx.compose.runtime.getValue');
    use('androidx.compose.foundation.interaction.collectIsHoveredAsState');
    lines.push('val hovered by interactionSource.collectIsHoveredAsState()');
  }
  if (declared.focus) {
    use('androidx.compose.runtime.getValue');
    use('androidx.compose.foundation.interaction.collectIsFocusedAsState');
    lines.push('val focusVisible by interactionSource.collectIsFocusedAsState()');
  }
  if (model.reveal) {
    use('androidx.compose.runtime.getValue');
    use('androidx.compose.runtime.mutableStateOf');
    use('androidx.compose.runtime.remember');
    use('androidx.compose.runtime.setValue');
    use('dev.werewolfui.runtime.LocalWerewolfStrings');
    lines.push('var passwordShown by remember { mutableStateOf(false) }');
    lines.push('val pressedLabel = LocalWerewolfStrings.current.pressed');
  }
  if (model.field) {
    use('androidx.compose.runtime.remember');
    use('androidx.compose.ui.focus.FocusRequester');
    lines.push('val fieldFocus = remember { FocusRequester() }');
  }
  if (hasInitialFocus(model.ir.structure?.root)) {
    use('androidx.compose.runtime.LaunchedEffect');
    use('androidx.compose.runtime.remember');
    use('androidx.compose.runtime.withFrameNanos');
    use('androidx.compose.ui.focus.FocusRequester');
    lines.push('val initialFocus = remember { FocusRequester() }');
    lines.push('LaunchedEffect(Unit) {');
    lines.push(`${indent(1)}withFrameNanos { }`);
    lines.push(`${indent(1)}initialFocus.requestFocus()`);
    lines.push('}');
  }
  for (const group of model.groups) {
    if (!markOnly(model, group.part)) lines.push(...propertyLines(model, group, use));
  }
  for (const line of shapeLines(model, use)) {
    if (!(model.mark?.ringPart && line.startsWith(`val ${camel(model.mark.ringPart)}Shape `))) lines.push(line);
  }
  if (model.ir.itemsRole === 'item' && model.ir.props?.variant) {
    const fallback = model.ir.props.variant.default ?? model.ir.props.variant.values[0];
    use('dev.werewolfui.runtime.LocalWerewolfRowClipped');
    use('dev.werewolfui.runtime.werewolfCornerShape');
    lines.push(`val focusInside = variant == ${enumTypeName(model, 'variant')}.${kotlinEnumCase(String(fallback))} || LocalWerewolfRowClipped.current`);
    lines.push('val listItemFocusShape = if (focusInside) werewolfCornerShape(t.radiusContainer - t.borderWidth - t.outlineWidthFocusRing / 2) else listItemShape');
  }
  const animated = new Map();
  if (hasMotion) {
    use('androidx.compose.runtime.getValue');
    use('androidx.compose.animation.core.tween');
    use('androidx.compose.animation.core.snap');
    use('dev.werewolfui.runtime.toCubicBezierEasing');
    const duration = value(rootPart, 'transition-duration');
    const easing = value(rootPart, 'transition-timing-function');
    for (const group of model.groups) {
      if (group.property !== 'background-color' && group.property !== 'color') continue;
      use('androidx.compose.animation.animateColorAsState');
      const raw = value(group.part, group.property);
      const source = paint(model, group.part, group.property);
      if (source.includes('Color.')) use('androidx.compose.ui.graphics.Color');
      const name = `animated${pascal(raw)}`;
      animated.set(`${group.part}\u0000${group.property}`, name);
      lines.push(`val ${name} by animateColorAsState(`);
      lines.push(`${indent(1)}targetValue = ${source},`);
      lines.push(`${indent(1)}animationSpec = if (reduced) snap() else tween(durationMillis = ${duration}, easing = ${easing}.toCubicBezierEasing()),`);
      lines.push(`${indent(1)}label = ${JSON.stringify(raw)},`);
      lines.push(')');
    }
    if (hasScale) lines.push(...scaleAnimationLines(model, use, duration, easing));
    for (const group of model.groups) {
      if (group.property !== 'offset-inline-start') continue;
      use('androidx.compose.animation.core.animateDpAsState');
      const raw = value(group.part, group.property);
      const nullable = treeHasNull(groupTree(model, group));
      if (nullable) use('androidx.compose.ui.unit.dp');
      const target = nullable ? `(${raw} ?: 0.dp)` : raw;
      const name = `animated${pascal(raw)}`;
      animated.set(`${group.part}\u0000${group.property}`, name);
      lines.push(`val ${name} by animateDpAsState(`);
      lines.push(`${indent(1)}targetValue = ${target},`);
      lines.push(`${indent(1)}animationSpec = if (reduced) snap() else tween(durationMillis = ${duration}, easing = ${easing}.toCubicBezierEasing()),`);
      lines.push(`${indent(1)}label = ${JSON.stringify(raw)},`);
      lines.push(')');
    }
  }
  // The scaled part can be a child (a radio item, a tab trigger) whose root carries no transition, and the
  // modifier chain reads `scale` whenever the part is bound, so the value is declared here from the part's own timing.
  if (hasScale && !hasMotion) {
    const part = model.groups.find((group) => group.property === 'scale' && model.emitted.has(group.part)).part;
    const timed = has(model, part, 'transition-duration') && has(model, part, 'transition-timing-function');
    if (timed) {
      use('androidx.compose.animation.core.tween');
      use('dev.werewolfui.runtime.toCubicBezierEasing');
    }
    lines.push(...scaleAnimationLines(model, use, timed ? value(part, 'transition-duration') : null, timed ? value(part, 'transition-timing-function') : null));
  }
  const provided = providedColor(model);
  const textStyle = rootTextStyleLines(model, use);
  lines.push(...textStyle);
  const tree = containerLines(model, use, warnings, animated, provided, needs);
  const provides = [];
  if (provided) {
    use('dev.werewolfui.runtime.LocalWerewolfContentColor');
    const color = animated.get(`${provided.part}\u0000color`) ?? value(provided.part, 'color');
    provides.push(`LocalWerewolfContentColor provides ${parenthesizeElvis(color)}`);
  }
  if (textStyle.length > 0) {
    use('dev.werewolfui.runtime.LocalWerewolfTextStyle');
    provides.push('LocalWerewolfTextStyle provides rootTextStyle');
  }
  if (model.ir.selectRole === 'group') {
    const select = model.ir.behavior.select;
    const pick = select.clearable ? `{ ${select.event}(if (it == ${select.prop}) "" else it) }` : select.event;
    if (slidesMark(model)) use('dev.werewolfui.runtime.rememberWerewolfMarkSlide');
    const offsetArg = model.baselineMarkOffset ? (() => {
      use('androidx.compose.ui.unit.dp');
      const pad = isNullable(model, 'list', 'padding-bottom') ? `(${value('list', 'padding-bottom')} ?: 0.dp)` : value('list', 'padding-bottom');
      return isNullable(model, 'list', 'border-bottom-width') ? `if (${value('list', 'border-bottom-width')} != null) ${pad} else 0.dp` : pad;
    })() : null;
    provides.push(`${selectLocal(model)} provides ${model.typeName}Selection(${[select.prop, pick, 'enabled', ...(model.ir.selectInherited ?? []), ...(slidesMark(model) ? ['rememberWerewolfMarkSlide()'] : []), ...(offsetArg ? [offsetArg] : [])].join(', ')})`);
  }
  if (model.ir.itemsRole === 'group') {
    provides.push(`${itemsLocal(model)} provides ${model.typeName}Inherited(variant)`);
  }
  if (model.ir.staticRole === 'group') {
    provides.push(`${itemsLocal(model)} provides ${model.typeName}Inherited(${(model.ir.itemsInherited ?? []).join(', ')})`);
  }
  if (model.ir.itemsRole === 'item') {
    use('dev.werewolfui.runtime.LocalWerewolfLineLimit');
    provides.push('LocalWerewolfLineLimit provides if (largeText) Int.MAX_VALUE else 1');
  }
  const wrapped = model.ir.itemsRole === 'item' ? itemsSwipeWrap(tree, use) : tree;
  const inner = [];
  if (provides.length === 0) inner.push(...wrapped);
  else {
    use('androidx.compose.runtime.CompositionLocalProvider');
    if (provides.length === 1) inner.push(`CompositionLocalProvider(${provides[0]}) {`);
    else {
      inner.push('CompositionLocalProvider(');
      for (const item of provides) inner.push(`${indent(1)}${item},`);
      inner.push(') {');
    }
    for (const line of wrapped) inner.push(`${indent(1)}${line}`);
    inner.push('}');
  }
  if (model.ir.itemsRole === 'group') {
    use('dev.werewolfui.runtime.WerewolfListScope');
    lines.push(`WerewolfListScope(cards = variant == ${enumTypeName(model, 'variant')}.Cards, selectionMode = selectionMode) {`);
    for (const line of inner) lines.push(`${indent(1)}${line}`);
    lines.push('}');
    return lines;
  }
  lines.push(...inner);
  return lines;
}

function itemsLocal(model) {
  return `Local${publicType(model.ir.itemsBase ?? model.ir.name)}Inherited`;
}

function staticItemEarlyLines(model, use) {
  const lines = [];
  for (const prop of model.ir.itemsInherited ?? []) lines.push(`val ${prop} = ${itemsLocal(model)}.current.${prop}`);
  const words = model.ir.a11y?.native?.value;
  if (words) {
    const type = enumTypeName(model, words.prop);
    lines.push(`val statusWord = ${words.override ? `if (${words.override}.isNotEmpty()) ${words.override} else ` : ''}when (${words.prop}) {`);
    for (const [value, word] of orderedWords(model, words)) lines.push(`${indent(1)}${type}.${kotlinEnumCase(value)} -> ${localizedString(word, use)}`);
    lines.push(`${indent(1)}else -> ""`, '}');
  }
  const action = model.ir.a11y?.native?.action;
  if (action) {
    const mapped = kotlinProp(action.event);
    const condition = whenTest(action.when, model);
    use('androidx.compose.foundation.interaction.MutableInteractionSource');
    use('androidx.compose.foundation.interaction.collectIsPressedAsState');
    use('androidx.compose.runtime.getValue');
    use('androidx.compose.runtime.remember');
    lines.push(`val clickable = ${mapped} != null && ${condition}`);
    lines.push('val interactionSource = remember { MutableInteractionSource() }');
    lines.push('val pressed by interactionSource.collectIsPressedAsState()');
    if (action.label) {
      if (words) {
        lines.push(`val accessibleStatus = if (clickable && ${action.label}.isNotEmpty()) {`);
        lines.push(`${indent(1)}if (statusWord.isNotEmpty()) "$statusWord, $${action.label}" else ${action.label}`);
        lines.push('} else statusWord');
      } else {
        lines.push(`val accessibleStatus = if (clickable) ${action.label} else ""`);
      }
    }
  }
  return lines;
}

function itemsEarlyLines(model, use) {
  use('dev.werewolfui.runtime.LocalWerewolfList');
  use('dev.werewolfui.runtime.rememberLargeText');
  return [
    `val inherited = ${itemsLocal(model)}.current`,
    'val variant = inherited.variant',
    'val list = LocalWerewolfList.current',
    'val selectionMode = list.selectionMode',
    'val largeText = rememberLargeText()',
  ];
}

function itemsInteractionLines(model, use) {
  use('androidx.compose.foundation.clickable');
  use('androidx.compose.foundation.selection.toggleable');
  use('androidx.compose.foundation.layout.Arrangement');
  use('androidx.compose.foundation.layout.Row');
  use('androidx.compose.ui.Alignment');
  use('androidx.compose.ui.Modifier');
  use('androidx.compose.ui.semantics.Role');
  use('androidx.compose.ui.semantics.clearAndSetSemantics');
  use('androidx.compose.ui.semantics.selected');
  use('androidx.compose.ui.semantics.semantics');
  return [
    'val pressable = enabled && (selectionMode || onClick != null)',
    'val markedLeading: (@Composable () -> Unit)? = if (selectionMode) {',
    `${indent(1)}{`,
    `${indent(2)}Row(horizontalArrangement = Arrangement.spacedBy(t.spacingMd), verticalAlignment = Alignment.CenterVertically) {`,
    `${indent(3)}WerewolfCheckbox(checked = selected, onCheckedChange = { }, enabled = enabled, modifier = Modifier.clearAndSetSemantics { })`,
    `${indent(3)}leading?.invoke()`,
    `${indent(2)}}`,
    `${indent(1)}}`,
    '} else {',
    `${indent(1)}leading`,
    '}',
  ];
}

// The swipe row provides the press, so it is read inside the content of that row.
function itemsRowPressLines(use) {
  use('dev.werewolfui.runtime.LocalWerewolfRowPress');
  return [
    'val rowPress = LocalWerewolfRowPress.current',
    'val rowInteraction: Modifier = if (selectionMode) {',
    `${indent(1)}Modifier.toggleable(`,
    `${indent(2)}value = selected,`,
    `${indent(2)}interactionSource = interactionSource,`,
    `${indent(2)}indication = null,`,
    `${indent(2)}enabled = enabled,`,
    `${indent(2)}role = Role.Checkbox,`,
    `${indent(2)}onValueChange = { rowPress { onSelectedChange?.invoke(!selected) } },`,
    `${indent(1)})`,
    '} else if (onClick != null) {',
    `${indent(1)}Modifier`,
    `${indent(2)}.clickable(`,
    `${indent(3)}interactionSource = interactionSource,`,
    `${indent(3)}indication = null,`,
    `${indent(3)}enabled = enabled,`,
    `${indent(3)}role = Role.Button,`,
    `${indent(3)}onClick = { rowPress(onClick) },`,
    `${indent(2)})`,
    `${indent(2)}.semantics { if (selected) this.selected = true }`,
    '} else {',
    `${indent(1)}Modifier.semantics(mergeDescendants = true) { if (selected) this.selected = true }`,
    '}',
  ];
}

function itemsSwipeWrap(tree, use) {
  use('dev.werewolfui.runtime.WerewolfSwipeRow');
  const first = tree.findIndex((line) => /^\s*modifier = modifier/.test(line));
  const next = tree.map((line, index) => (index === first ? line.replace('modifier = modifier', 'modifier = modifier.then(swipe)') : line));
  return [
    'WerewolfSwipeRow(',
    `${indent(1)}leading = if (selectionMode) emptyList() else leadingActions,`,
    `${indent(1)}trailing = if (selectionMode) emptyList() else trailingActions,`,
    `${indent(1)}enabled = enabled,`,
    ') { swipe ->',
    ...itemsRowPressLines(use).map((line) => `${indent(1)}${line}`),
    ...next.map((line) => `${indent(1)}${line}`),
    '}',
  ];
}

function rootTextStyleLines(model, use) {
  const rootPart = model.present ? (model.ir.structure?.root?.part ?? 'root') : 'root';
  const hasFamily = has(model, rootPart, 'font-family');
  const hasSize = has(model, rootPart, 'font-size');
  const hasWeight = has(model, rootPart, 'font-weight');
  if (!hasSize || !hasWeight) {
    if (!hasFamily && !(model.present && hasSize)) return [];
    use('dev.werewolfui.runtime.LocalWerewolfFonts');
    use('dev.werewolfui.runtime.LocalWerewolfTextStyle');
    if (hasFamily) use('dev.werewolfui.runtime.WerewolfFontRole');
    const fields = [];
    if (hasFamily) {
      const roleLines = fontRoleLines(model, rootPart);
      const roleExpr = roleLines.join(' ').replace(/,$/, '');
      fields.push(`${indent(1)}fontFamily = LocalWerewolfFonts.current.resolve(${roleExpr}),`);
    }
    if (model.present && hasSize) fields.push(`${indent(1)}fontSize = ${value(rootPart, 'font-size')},`);
    return [
      'val rootTextStyle = LocalWerewolfTextStyle.current.copy(',
      ...fields,
      ')',
    ];
  }
  use('dev.werewolfui.runtime.LocalWerewolfFonts');
  use('dev.werewolfui.runtime.WerewolfFontRole');
  use('androidx.compose.ui.unit.TextUnit');
  const fontSizeExpr = model.ir.name === 'avatar' ? `avatarOverride?.fontSize ?: ${value(rootPart, 'font-size')}` : value(rootPart, 'font-size');
  const lineHeight = has(model, rootPart, 'line-height') ? value(rootPart, 'line-height') : model.ir.name === 'avatar' ? `(${fontSizeExpr})` : 'TextUnit.Unspecified';
  const base = [
    'val rootTextStyle = LocalWerewolfFonts.current.textStyle(',
    ...fontRoleLines(model, rootPart).map((line) => `${indent(1)}${line}`),
    `${indent(1)}${fontSizeExpr},`,
    `${indent(1)}${value(rootPart, 'font-weight')},`,
    `${indent(1)}${lineHeight},`,
    ')',
  ];
  if (model.ir.name === 'avatar') {
    use('androidx.compose.ui.text.style.LineHeightStyle');
    base[base.length - 1] = ').copy(lineHeightStyle = LineHeightStyle(alignment = LineHeightStyle.Alignment.Center, trim = LineHeightStyle.Trim.Both))';
  }
  if (model.ir.name === 'button') {
    use('androidx.compose.ui.text.style.TextDecoration');
    base[base.length - 1] = ').let { if (variant == WerewolfButtonVariant.Link) it.copy(textDecoration = TextDecoration.Underline) else it }';
  }
  return base;
}

function fontRoleLines(model, part) {
  if (!has(model, part, 'font-family')) return ['WerewolfFontRole.Sans,'];
  const family = value(part, 'font-family');
  const token = codesFor(model, part, 'font-family').find((code) => code.startsWith('t.')) ?? 't.fontFamilySans';
  const role = token === 't.fontFamilyMono' ? 'Mono' : 'Sans';
  const other = role === 'Sans' ? 'Mono' : 'Sans';
  return [
    `when (${family}) {`,
    `${indent(1)}${token} -> WerewolfFontRole.${role}`,
    `${indent(1)}else -> WerewolfFontRole.${other}`,
    '},',
  ];
}

function propertyLines(model, group, use) {
  const name = value(group.part, group.property);
  const tree = groupTree(model, group);
  const nullable = treeHasNull(tree);
  const type = `${TYPES[group.property]}${nullable ? '?' : ''}`;
  const lines = [marker('property', `${group.part}.${group.property}`)];
  if (tree.kind === 'leaf') {
    noteExpr(tree.code, use);
    lines.push(`val ${name} = ${tree.code ?? 'null'}`);
    return lines;
  }
  lines.push(`val ${name}: ${type} = ${tree.kind === 'states' ? 'run {' : `when (${tree.axis}) {`}`);
  lines.push(...treeBody(model, tree, 1, use));
  lines.push('}');
  return lines;
}

function treeBody(model, tree, level, use) {
  if (tree.kind === 'leaf') {
    noteExpr(tree.code, use);
    return [`${indent(level)}${tree.code ?? 'null'}`];
  }
  if (tree.kind === 'states') {
    const lines = [];
    for (const branch of tree.branches) {
      const condition = branch.state.split('+').map((atom) => atomCondition(atom, model.ir)).join(' && ');
      lines.push(`${indent(level)}${marker('state', branch.state)}`);
      lines.push(`${indent(level)}if (${condition}) {`);
      noteExpr(branch.code, use);
      lines.push(`${indent(level + 1)}return@run ${branch.code ?? 'null'}`);
      lines.push(`${indent(level)}}`);
    }
    lines.push(`${indent(level)}${marker('state', 'default')}`);
    noteExpr(tree.base, use);
    lines.push(`${indent(level)}${tree.base ?? 'null'}`);
    return lines;
  }
  const lines = [];
  for (const branch of tree.cases) {
    lines.push(`${indent(level)}${marker(tree.axis, String(branch.value))}`);
    const label = caseLabel(model, tree.axis, branch.value);
    if (branch.node.kind === 'leaf') {
      noteExpr(branch.node.code, use);
      lines.push(`${indent(level)}${label} -> ${branch.node.code ?? 'null'}`);
    } else if (branch.node.kind === 'states') {
      lines.push(`${indent(level)}${label} -> run {`);
      lines.push(...treeBody(model, branch.node, level + 1, use));
      lines.push(`${indent(level)}}`);
    } else {
      lines.push(`${indent(level)}${label} -> when (${branch.node.axis}) {`);
      lines.push(...treeBody(model, branch.node, level + 1, use));
      lines.push(`${indent(level)}}`);
    }
  }
  return lines;
}

function groupTree(model, group) {
  const present = [...group.entries.entries()].map(([key, code]) => {
    const [selection, state] = JSON.parse(key);
    return { selection, state, code };
  });
  const seen = new Set(present.map((entry) => JSON.stringify([entry.selection, entry.state])));
  const entries = [...present];
  for (const combination of model.ir.combinations) {
    const selection = {};
    for (const key of Object.keys(combination)) {
      if (key !== 'state' && key !== 'bindings') selection[key] = combination[key];
    }
    if (!seen.has(JSON.stringify([selection, combination.state]))) entries.push({ selection, state: combination.state, code: null });
  }
  const axes = axisNames(model).filter((axis) => {
    const values = new Set(entries.map((entry) => entry.selection[axis]));
    return values.size > 1 || model.ir.props?.[axis]?.type === 'enum';
  });
  return buildTree(entries, axes, model);
}

function buildTree(entries, axes, model) {
  if (axes.length === 0) return stateNode(entries);
  const [axis, ...rest] = axes;
  const values = [];
  for (const entry of entries) {
    if (!values.includes(entry.selection[axis])) values.push(entry.selection[axis]);
  }
  const order = (model.ir.props?.[axis]?.values ?? []).map(String);
  values.sort((left, right) => {
    const leftRank = order.indexOf(String(left));
    const rightRank = order.indexOf(String(right));
    const leftScore = leftRank < 0 ? Number.MAX_SAFE_INTEGER : leftRank;
    const rightScore = rightRank < 0 ? Number.MAX_SAFE_INTEGER : rightRank;
    return leftScore - rightScore || String(left).localeCompare(String(right));
  });
  const cases = values.map((value) => ({ value, node: buildTree(entries.filter((entry) => entry.selection[axis] === value), rest, model) }));
  if (cases.length < 2) return { kind: 'switch', axis, cases };
  const same = cases.every((item) => JSON.stringify(item.node) === JSON.stringify(cases[0].node));
  return same ? cases[0].node : { kind: 'switch', axis, cases };
}

function stateCovers(state, byState) {
  if (state === 'default') return false;
  const code = byState.get(state);
  const atoms = state.split('+');
  if (atoms.length < 2) return false;
  for (const [other, otherCode] of byState) {
    if (other === 'default' || other === state) continue;
    const otherAtoms = other.split('+');
    if (otherAtoms.length >= atoms.length) continue;
    if (otherAtoms.every((atom) => atoms.includes(atom)) && otherCode !== code) return true;
  }
  return false;
}

function stateNode(entries) {
  const byState = new Map(entries.map((entry) => [entry.state, entry.code]));
  const base = byState.has('default') ? byState.get('default') : entries[0]?.code;
  const branches = [...byState.keys()]
    .filter((state) => state !== 'default' && (byState.get(state) !== base || stateCovers(state, byState)))
    .sort(compareStates)
    .map((state) => ({ state, code: byState.get(state) }));
  if (branches.length === 0) return { kind: 'leaf', code: base ?? null };
  return { kind: 'states', branches, base: base ?? null };
}

// The gradient surface a part can take: surface-seat (a key or segment) or surface-picked (a row of a panel).
function seatOf(model, part) {
  const group = model.groups.find((candidate) => candidate.part === part && candidate.property === 'background-color');
  const codes = group ? [...group.entries.values()] : [];
  if (codes.includes('t.colorBackgroundSeatTop')) return { top: 't.colorBackgroundSeatTop', flag: '' };
  if (codes.includes('t.colorBackgroundPickedTop')) return { top: 't.colorBackgroundPickedTop', flag: ', picked = true' };
  return null;
}

function paintsSeat(model, part) {
  return Boolean(seatOf(model, part));
}

function paintsGlass(model, part) {
  const group = model.groups.find((candidate) => candidate.part === part && candidate.property === 'background-color');
  return Boolean(group) && [...group.entries.values()].includes('t.colorBackgroundMaterialChrome');
}

function treeHasNull(tree) {
  if (tree.kind === 'leaf') return tree.code == null;
  if (tree.kind === 'states') return tree.base == null || tree.branches.some((branch) => branch.code == null);
  return tree.cases.some((item) => treeHasNull(item.node));
}

function shapeLines(model, use) {
  const parts = [];
  const circles = circleParts(model);
  const dividers = dividerParts(model);
  for (const group of model.groups) {
    if (model.field && !model.step && group.part === 'root') continue;
    if (dividers.has(group.part) && !has(model, group.part, 'border-radius')) continue;
    if (['background-color', 'border-color', 'border-width', 'box-shadow', 'overlay', 'outline-color', 'ring-color'].includes(group.property) && !parts.includes(group.part)) {
      parts.push(group.part);
    }
  }
  for (const part of circles) {
    if (!parts.includes(part)) parts.push(part);
  }
  const lines = [];
  for (const part of parts) {
    const codes = codesFor(model, part, 'border-radius');
    const name = `${camel(part)}Shape`;
    if (codes.length === 0 && has(model, part, 'border-top-radius')) {
      use('dev.werewolfui.runtime.werewolfCornerShape');
      use('androidx.compose.ui.unit.dp');
      const radius = isNullable(model, part, 'border-top-radius') ? `(${value(part, 'border-top-radius')} ?: 0.dp)` : value(part, 'border-top-radius');
      lines.push(`val ${name} = werewolfCornerShape(topStart = ${radius}, topEnd = ${radius}, bottomEnd = 0.dp, bottomStart = 0.dp)`);
    } else if (circles.has(part) || (codes.length > 0 && codes.every((code) => code === 't.radiusFull'))) {
      use('androidx.compose.foundation.shape.CircleShape');
      lines.push(`val ${name} = CircleShape`);
    } else if (codes.length > 0) {
      use('dev.werewolfui.runtime.werewolfCornerShape');
      const radius = value(part, 'border-radius');
      const corner = model.circle && part === 'root' ? `${camel(part)}CornerShape` : name;
      if (isNullable(model, part, 'border-radius')) {
        use('androidx.compose.ui.unit.dp');
        lines.push(`val ${corner} = werewolfCornerShape(${radius} ?: 0.dp)`);
      } else lines.push(`val ${corner} = werewolfCornerShape(${radius})`);
      // A circle is CircleShape, never the smoothed corner of the theme.
      if (corner !== name) {
        use('androidx.compose.foundation.shape.CircleShape');
        lines.push(`val ${name} = if (iconOnly && shape == ${enumTypeName(model, 'shape')}.Circle) CircleShape else ${corner}`);
        if (joinsButtonGroup(model) && part === 'root') {
          use('androidx.compose.ui.graphics.RectangleShape');
          lines.push('val buttonShape = if (buttonGroup?.attached == true) RectangleShape else rootShape');
        }
      }
    } else {
      use('androidx.compose.ui.graphics.RectangleShape');
      lines.push(`val ${name} = RectangleShape`);
    }
  }
  return lines;
}

function isNullable(model, part, property) {
  const group = model.groups.find((candidate) => candidate.part === part && candidate.property === property);
  return Boolean(group) && treeHasNull(groupTree(model, group));
}

function isFilledBlock(model, part) {
  const visit = (node, isRoot) => {
    if ((node.part ?? (isRoot ? 'root' : undefined)) === part) return node.kind === 'box' && (node.fillWidth === true || (node.children ?? []).every((child) => child.when));
    for (const child of node.children ?? []) {
      const found = visit(child, false);
      if (found !== undefined) return found;
    }
    return undefined;
  };
  return visit(model.ir.structure.root, true) === true;
}

function containerLines(model, use, warnings, animated, provided, needs) {
  const root = model.ir.structure?.root;
  if (!root) {
    use('androidx.compose.foundation.layout.Box');
    return ['Box(modifier = modifier)'];
  }
  const kind = model.ir.name === 'button' ? 'Box' : containerKind(root);
  use(`androidx.compose.foundation.layout.${kind}`);
  if (model.ir.name === 'button') {
    use(`androidx.compose.foundation.layout.${containerKind(root)}`);
    use('androidx.compose.ui.Alignment');
    use('dev.werewolfui.runtime.WerewolfSpinnerArc');
  }
  const chain = modifierLines(model, use, animated, needs, nodePart(model, root), true);
  const spinnerRoot = root.kind === 'spinner';
  if (spinnerRoot && model.ir.props?.label?.type === 'string') {
    use('androidx.compose.ui.semantics.LiveRegionMode');
    use('androidx.compose.ui.semantics.contentDescription');
    use('androidx.compose.ui.semantics.liveRegion');
    use('androidx.compose.ui.semantics.semantics');
    chain.push('.semantics { contentDescription = label; liveRegion = LiveRegionMode.Polite }');
  }
  const lines = [`${kind}(`];
  if (chain.length === 0) lines.push(`${indent(1)}modifier = modifier,`);
  else {
    lines.push(`${indent(1)}modifier = modifier`);
    chain.forEach((line, index) => {
      lines.push(`${indent(2)}${line}${index === chain.length - 1 ? ',' : ''}`);
    });
  }
  if (model.ir.name === 'button') {
    lines.push(`${indent(1)}contentAlignment = Alignment.Center,`);
    lines.push(') {');
    const rowKind = containerKind(root);
    const rowLines = [`${rowKind}(`];
    for (const line of arrangementArgs(model, root, use)) rowLines.push(`${indent(1)}${line}`);
    rowLines.push(') {');
    const children = root.children ?? [];
    const firstText = children.findIndex((child) => child.kind === 'text');
    children.forEach((child, index) => {
      const leading = firstText > -1 && index < firstText;
      for (const line of flushLines(children, index, () => childLines(child, model, use, warnings, animated, provided, leading, false, null, stretchesChildren(root)), use)) rowLines.push(`${indent(1)}${line}`);
    });
    rowLines.push('}');
    for (const line of rowLines) lines.push(`${indent(1)}${line}`);
    const overlayCond = 'loading && (iconOnly || (leadingIcon == null && loadingText.isEmpty()))';
    const spinnerOverlayColor = paint(model, 'icon', 'color', animated);
    use('androidx.compose.runtime.CompositionLocalProvider');
    use('dev.werewolfui.runtime.LocalWerewolfContentColor');
    lines.push(`${indent(1)}if (${overlayCond}) {`);
    lines.push(`${indent(2)}CompositionLocalProvider(LocalWerewolfContentColor provides ${spinnerOverlayColor}) {`);
    lines.push(`${indent(3)}WerewolfSpinnerArc(size = iconWidth)`);
    lines.push(`${indent(2)}}`);
    lines.push(`${indent(1)}}`);
    lines.push('}');
    return lines;
  }
  const split = partitionAddons(root.children);
  if (split && kind === 'Row') return addonRowLines(model, use, warnings, animated, provided, root, chain, split);
  for (const line of arrangementArgs(model, root, use)) lines.push(`${indent(1)}${line}`);
  lines.push(') {');
  const children = spinnerRoot ? [{ kind: 'spinner', part: nodePart(model, root) }] : root.children ?? [];
  const firstText = children.findIndex((child) => child.kind === 'text');
  const rootCentered = model.ir.name === 'empty-state';
  children.forEach((child, index) => {
    const leading = firstText > -1 && index < firstText;
    for (const line of flushLines(children, index, () => childLines(child, model, use, warnings, animated, provided, leading, rootCentered, null, stretchesChildren(root)), use)) lines.push(`${indent(1)}${line}`);
  });
  lines.push('}');
  return lines;
}

// A flush spacer gives its width to the node before it, so that node ends where the next visible child starts,
// or at the row's end when nothing follows: the row's gap is drawn only between the node and a later child.
function flushLines(children, index, emit, use) {
  if (isFlushSpacer(children[index])) return [];
  const inner = emit();
  if (!isFlushSpacer(children[index + 1]) || inner.length === 0) return inner;
  use('androidx.compose.foundation.layout.Box');
  use('androidx.compose.ui.Modifier');
  return ['Box(Modifier.weight(1f)) {', ...inner.map((line) => `${indent(1)}${line}`), '}'];
}

function isFlushSpacer(node) {
  return node?.kind === 'spacer' && node.flush === true;
}

function partitionAddons(children) {
  const leading = [];
  const middle = [];
  const trailing = [];
  for (const child of children ?? []) {
    if (child.slot === 'leadingText') leading.push(child);
    else if (child.slot === 'trailingText') trailing.push(child);
    else middle.push(child);
  }
  if (leading.length === 0 && trailing.length === 0) return null;
  return { leading, middle, trailing };
}

function addonRowLines(model, use, warnings, animated, provided, root, chain, split) {
  use('androidx.compose.foundation.layout.Row');
  use('androidx.compose.foundation.layout.Arrangement');
  use('androidx.compose.foundation.layout.padding');
  use('androidx.compose.ui.Alignment');
  use('androidx.compose.ui.Modifier');
  const padding = chain.filter((line) => line.includes('.padding(start =') || line.includes('.werewolfVerticalControlPadding()'));
  const rest = chain.filter((line) => !line.includes('.padding(start =') && !line.includes('.werewolfVerticalControlPadding()'));
  const lines = ['Row(', `${indent(1)}modifier = modifier`];
  if (rest.length === 0) lines[lines.length - 1] += ',';
  rest.forEach((line, index) => lines.push(`${indent(2)}${line}${index === rest.length - 1 ? ',' : ''}`));
  lines.push(`${indent(1)}horizontalArrangement = Arrangement.Start,`);
  lines.push(`${indent(1)}verticalAlignment = Alignment.CenterVertically,`);
  lines.push(') {');
  const place = (children, level) => {
    const firstText = children.findIndex((child) => child.kind === 'text');
    children.forEach((child, index) => {
      const leading = firstText > -1 && index < firstText;
      for (const line of childLines(child, model, use, warnings, animated, provided, leading)) lines.push(`${indent(level)}${line}`);
    });
  };
  place(split.leading, 1);
  const part = nodePart(model, root);
  const gap = part && has(model, part, 'gap') ? value(part, 'gap') : null;
  lines.push(`${indent(1)}Row(`);
  lines.push(`${indent(2)}modifier = Modifier`);
  lines.push(`${indent(3)}.weight(1f)${padding.length === 0 ? ',' : ''}`);
  padding.forEach((line, index) => lines.push(`${indent(3)}${line}${index === padding.length - 1 ? ',' : ''}`));
  lines.push(`${indent(2)}horizontalArrangement = ${gap ? `Arrangement.spacedBy(${gap})` : 'Arrangement.Start'},`);
  lines.push(`${indent(2)}verticalAlignment = Alignment.CenterVertically,`);
  lines.push(`${indent(1)}) {`);
  place(split.middle, 2);
  lines.push(`${indent(1)}}`);
  place(split.trailing, 1);
  lines.push('}');
  return lines;
}

function hasVerticalDivider(node, model) {
  if (!node) return false;
  if (node.kind === 'divider') {
    if (!model || !node.part) return true;
    return has(model, node.part, 'border-inline-start-width') || has(model, node.part, 'width');
  }
  return (node.children ?? []).some((child) => hasVerticalDivider(child, model));
}

function staticRootModifiers(model, use, add, lines) {
  use('androidx.compose.foundation.layout.fillMaxWidth');
  use('androidx.compose.ui.semantics.semantics');
  add('fillMaxWidth()');
  if (model.ir.staticRole === 'group') {
    use('androidx.compose.ui.semantics.CollectionInfo');
    use('androidx.compose.ui.semantics.collectionInfo');
    use('androidx.compose.ui.semantics.contentDescription');
    add('semantics {');
    if (model.ir.props?.orientation) {
      const type = enumTypeName(model, 'orientation');
      lines.push(`${indent(1)}collectionInfo = if (orientation == ${type}.Horizontal) CollectionInfo(rowCount = 1, columnCount = -1) else CollectionInfo(rowCount = -1, columnCount = 1)`);
    } else {
      lines.push(`${indent(1)}collectionInfo = CollectionInfo(rowCount = -1, columnCount = 1)`);
    }
    lines.push(`${indent(1)}if (label.isNotEmpty()) contentDescription = label`);
    lines.push('}');
    return;
  }
  if (!model.ir.props?.orientation && hasVerticalDivider(model.ir.structure.root, model)) {
    use('androidx.compose.foundation.layout.IntrinsicSize');
    use('androidx.compose.foundation.layout.height');
    add('height(IntrinsicSize.Min)');
  }
  const action = model.ir.a11y?.native?.action;
  if (action) {
    const mapped = kotlinProp(action.event);
    use('androidx.compose.foundation.clickable');
    use('androidx.compose.ui.Modifier');
    use('androidx.compose.ui.semantics.Role');
    use('dev.werewolfui.runtime.werewolfHitArea');
    use('dev.werewolfui.runtime.werewolfPressScale');
    add('then(');
    lines.push(`${indent(1)}if (clickable) {`);
    lines.push(`${indent(2)}Modifier`);
    lines.push(`${indent(3)}.werewolfHitArea()`);
    lines.push(`${indent(3)}.clickable(interactionSource = interactionSource, indication = null, role = Role.Button, onClick = { ${mapped}?.invoke() })`);
    lines.push(`${indent(3)}.werewolfPressScale(pressed)`);
    lines.push(`${indent(1)}} else {`);
    lines.push(`${indent(2)}Modifier`);
    lines.push(`${indent(1)}}`);
    lines.push(')');
  }
  const words = model.ir.a11y?.native?.value;
  add('semantics(mergeDescendants = true) {');
  const descVar = action?.label ? 'accessibleStatus' : words ? 'statusWord' : null;
  if (descVar) {
    use('androidx.compose.ui.semantics.stateDescription');
    lines.push(`${indent(1)}if (${descVar}.isNotEmpty()) stateDescription = ${descVar}`);
  }
  lines.push('}');
}

function modifierLines(model, use, animated, needs, part = 'root', interactive = true, edges = null) {
  const lines = [];
  const add = (text) => lines.push(text.startsWith('.') ? text : `.${text}`);
  if (has(model, part, 'margin-bottom')) {
    use('androidx.compose.foundation.layout.padding');
    add(paddingCall('margin-bottom', dpOrZero(model, part, 'margin-bottom', use)));
  }
  const a11y = model.ir.a11y ?? {};
  const mappedRole = ariaRoles[a11y.role]?.android;
  const role = a11y.native?.android?.role ?? (mappedRole?.parts && !mappedRole.parts.includes(part) ? null : mappedRole?.role) ?? null;
  if (interactive) {
    const imgWithAlt = a11y.role === 'img' && model.ir.props?.alt?.type === 'string';
    if (imgWithAlt) {
      use('androidx.compose.ui.semantics.Role');
      use('androidx.compose.ui.semantics.clearAndSetSemantics');
      use('androidx.compose.ui.semantics.contentDescription');
      use('androidx.compose.ui.semantics.hideFromAccessibility');
      use('androidx.compose.ui.semantics.role');
      add('clearAndSetSemantics {');
      lines.push(`${indent(1)}if (alt.isEmpty()) hideFromAccessibility() else {`);
      lines.push(`${indent(2)}role = Role.Image`);
      lines.push(`${indent(2)}contentDescription = alt`);
      lines.push(`${indent(1)}}`);
      lines.push('}');
    }
    const semantics = [];
    if (role && !imgWithAlt && !model.toggle && model.ir.selectRole !== 'group') {
      use('androidx.compose.ui.semantics.Role');
      use('androidx.compose.ui.semantics.role');
      semantics.push(`role = Role.${role}`);
    }
    if (model.ir.props?.accessibilityLabel?.type === 'string' && model.mark?.label !== 'accessibilityLabel') {
      use('androidx.compose.ui.semantics.contentDescription');
      semantics.push('if (accessibilityLabel.isNotEmpty()) contentDescription = accessibilityLabel');
    }
    if (model.progress && part === 'wrapper') {
      use('androidx.compose.foundation.progressSemantics');
      use('androidx.compose.ui.Modifier');
      use('androidx.compose.ui.semantics.semantics');
      add('semantics(mergeDescendants = true) {}');
      add('then(if (progressFraction != null) Modifier.progressSemantics(progressFraction) else Modifier.progressSemantics())');
    }
    if (model.busy) {
      use('androidx.compose.ui.semantics.stateDescription');
      const busyValue = model.ir.props?.loadingLabel?.type === 'string' ? 'loadingLabel' : 'busyLabel';
      semantics.push(`if (${model.busy}) stateDescription = ${busyValue}`);
    }
    if (semantics.length === 1) add(`semantics { ${semantics[0]} }`);
    else if (semantics.length > 0) {
      use('androidx.compose.ui.semantics.semantics');
      add('semantics {');
      for (const line of semantics) lines.push(`${indent(1)}${line}`);
      lines.push('}');
    }
    if (semantics.length === 1) use('androidx.compose.ui.semantics.semantics');
    if (model.ir.itemsRole === 'group' && part === (nodePart(model, model.ir.structure?.root) ?? 'root')) {
      use('androidx.compose.foundation.layout.fillMaxWidth');
      use('dev.werewolfui.runtime.werewolfListClosesOnScroll');
      use('androidx.compose.ui.semantics.CollectionInfo');
      use('androidx.compose.ui.semantics.collectionInfo');
      use('androidx.compose.ui.semantics.contentDescription');
      use('androidx.compose.ui.semantics.semantics');
      add('fillMaxWidth()');
      add('werewolfListClosesOnScroll()');
      add('semantics {');
      lines.push(`${indent(1)}collectionInfo = CollectionInfo(rowCount = -1, columnCount = 1)`);
      lines.push(`${indent(1)}contentDescription = label`);
      lines.push('}');
    }
    if (model.ir.staticRole && part === (nodePart(model, model.ir.structure?.root) ?? 'root')) staticRootModifiers(model, use, add, lines);
    if (interactive && model.field) {
      use('androidx.compose.foundation.layout.fillMaxWidth');
      add('fillMaxWidth()');
    }
    let hasInteractiveFocus = false;
    if (model.ir.itemsRole === 'item') {
      use('dev.werewolfui.runtime.werewolfHitArea');
      add('then(rowInteraction)');
      hasInteractiveFocus = true;
    } else if (model.ir.selectRole === 'group') {
      use('androidx.compose.foundation.selection.selectableGroup');
      add('selectableGroup()');
    }
    if (model.ir.selectRole === 'item') {
      use('androidx.compose.foundation.selection.selectable');
      use('androidx.compose.ui.semantics.Role');
      const select = model.ir.behavior.select;
      if (slidesMark(model)) {
        // The other items stay above the moving mark, so it passes behind their labels.
        use('androidx.compose.ui.zIndex');
        use('dev.werewolfui.runtime.werewolfMarkBounds');
        add('zIndex(if (checked) 0f else 1f)');
        add(`werewolfMarkBounds(group.markSlide, ${select.prop})`);
      }
      add('selectable(');
      lines.push(`${indent(1)}selected = checked,`);
      lines.push(`${indent(1)}interactionSource = interactionSource,`);
      lines.push(`${indent(1)}indication = null,`);
      lines.push(`${indent(1)}enabled = isEnabled,`);
      lines.push(`${indent(1)}role = Role.${role ?? 'RadioButton'},`);
      lines.push(`${indent(1)}onClick = { group.onValueChange(${select.prop}) },`);
      lines.push(')');
      hasInteractiveFocus = true;
    } else if (model.toggle && model.triState) {
      use('androidx.compose.foundation.selection.triStateToggleable');
      use('androidx.compose.ui.semantics.Role');
      use('androidx.compose.ui.state.ToggleableState');
      const { prop, event } = model.toggle;
      add('triStateToggleable(');
      lines.push(`${indent(1)}state = if (indeterminate) ToggleableState.Indeterminate else if (${prop}) ToggleableState.On else ToggleableState.Off,`);
      lines.push(`${indent(1)}interactionSource = interactionSource,`);
      lines.push(`${indent(1)}indication = null,`);
      lines.push(`${indent(1)}enabled = enabled,`);
      lines.push(`${indent(1)}role = Role.${role ?? 'Checkbox'},`);
      lines.push(`${indent(1)}onClick = { ${event}(indeterminate || !${prop}) },`);
      lines.push(')');
      hasInteractiveFocus = true;
    } else if (model.toggle) {
      use('androidx.compose.foundation.selection.toggleable');
      use('androidx.compose.ui.semantics.Role');
      add('toggleable(');
      lines.push(`${indent(1)}value = ${model.toggle.prop},`);
      lines.push(`${indent(1)}interactionSource = interactionSource,`);
      lines.push(`${indent(1)}indication = null,`);
      lines.push(`${indent(1)}enabled = enabled,`);
      lines.push(`${indent(1)}role = Role.${role ?? 'Switch'},`);
      lines.push(`${indent(1)}onValueChange = ${model.toggle.event},`);
      lines.push(')');
      hasInteractiveFocus = true;
    } else if (model.pressable && model.ir.itemsRole !== 'item') {
      use('androidx.compose.foundation.clickable');
      const action = model.busy ? `{ if (!${model.busy}) onClick() }` : 'onClick';
      add('clickable(');
      lines.push(`${indent(1)}interactionSource = interactionSource,`);
      lines.push(`${indent(1)}indication = null,`);
      if (model.states.has('disabled') || model.ir.props?.disabled) lines.push(`${indent(1)}enabled = enabled,`);
      lines.push(`${indent(1)}onClick = ${action},`);
      lines.push(')');
      hasInteractiveFocus = true;
    }
    const row = model.ir.itemsRole === 'item';
    if (needs.hover) {
      use('androidx.compose.foundation.hoverable');
      add(row ? 'then(if (pressable) Modifier.hoverable(interactionSource = interactionSource) else Modifier)' : 'hoverable(interactionSource = interactionSource)');
    }
    if (needs.focus && !model.field && !hasInteractiveFocus) {
      use('androidx.compose.foundation.focusable');
      add(row ? 'then(if (pressable) Modifier.focusable(interactionSource = interactionSource) else Modifier)' : 'focusable(interactionSource = interactionSource)');
    }
    if (model.ir.itemsRole === 'item') {
      use('dev.werewolfui.runtime.werewolfHitArea');
      use('androidx.compose.ui.Modifier');
      add('then(if (pressable) Modifier.werewolfHitArea() else Modifier)');
    } else if (model.ir.selectRole === 'item' && slidesMark(model)) {
      // No werewolfHitArea: its 44dp minimum would make the item taller than the list draws it, push the trigger to
      // the item's bottom and stretch the mark past the trigger. Compose still widens the touch bounds of a smaller
      // selectable to the platform's 48dp minimum touch target, so the hit area holds without growing the layout.
    } else if (model.ir.stepInField) {
      // No werewolfHitArea: the stacked step buttons split the field's height, and the field meets the hit area.
    } else if (joinsButtonGroup(model)) {
      use('dev.werewolfui.runtime.werewolfHitArea');
      use('androidx.compose.ui.Modifier');
      add('then(if (buttonGroup?.attached == true) Modifier.werewolfHitArea(horizontal = buttonGroup.isVertical, vertical = !buttonGroup.isVertical) else Modifier.werewolfHitArea())');
    } else if (model.pressable || model.toggle || model.field || needs.pressed || needs.hover || needs.focus || a11y.role === 'button' || a11y.role === 'switch') {
      use('dev.werewolfui.runtime.werewolfHitArea');
      add('werewolfHitArea()');
    }
  }
  const scale = model.groups.find((group) => group.part === part && group.property === 'scale');
  if (scale) {
    use('androidx.compose.ui.graphics.graphicsLayer');
    add('graphicsLayer {');
    lines.push(`${indent(1)}scaleX = scale`);
    lines.push(`${indent(1)}scaleY = scale`);
    lines.push('}');
  }
  if (model.ir.name === 'avatar' && part === 'root') {
    use('androidx.compose.foundation.layout.size');
    use('androidx.compose.ui.Modifier');
    add('then(if (avatarOverride != null) Modifier.size(avatarOverride.size) else Modifier)');
  }
  let usedMinHeight = false;
  for (const property of ['width', 'height', 'min-width', 'min-height']) {
    if (!has(model, part, property)) continue;
    const flexibleHeight = property === 'height' && !has(model, part, 'width') && !model.pulse && part !== 'mark';
    const call = sizeCall(flexibleHeight ? 'min-height' : property, value(part, property), use);
    if (!call) continue;
    if (flexibleHeight) usedMinHeight = true;
    if (model.ir.name === 'button' && part === 'root' && property === 'height') {
      use('androidx.compose.ui.Modifier');
      add(`then(if (variant == WerewolfButtonVariant.Link && !iconOnly) Modifier else Modifier.${call})`);
    } else if (isNullable(model, part, property)) {
      use('androidx.compose.ui.Modifier');
      add(`then(if (${value(part, property)} != null) Modifier.${call} else Modifier)`);
    } else add(call);
  }
  if (usedMinHeight && ((model.addons && part === 'group') || (model.step && model.field && part === 'root'))) {
    use('androidx.compose.foundation.layout.IntrinsicSize');
    use('androidx.compose.foundation.layout.height');
    add('height(IntrinsicSize.Min)');
  }
  if (isFilledBlock(model, part) && has(model, part, 'background-color')) {
    use('androidx.compose.foundation.layout.fillMaxWidth');
    if (has(model, part, 'width')) {
      use('androidx.compose.ui.Modifier');
      add(`then(if (${value(part, 'width')} == null) Modifier.fillMaxWidth() else Modifier)`);
    } else add('fillMaxWidth()');
  }
  if ((interactive || (model.ir.selectRole === 'item' && part === 'root')) && model.ir.props?.iconOnly?.type === 'boolean' && has(model, part, 'height')) {
    use('androidx.compose.foundation.layout.width');
    const cond = model.ir.name === 'button' ? 'iconOnly && variant != WerewolfButtonVariant.Link' : 'iconOnly';
    add(`then(if (${cond}) Modifier.width(${value(part, 'height')}) else Modifier)`);
  }
  if (interactive && model.ir.props?.fullWidth?.type === 'boolean' && !fillProps(model.ir.structure.root).has('fullWidth')) {
    use('androidx.compose.foundation.layout.fillMaxWidth');
    const cond = joinsButtonGroup(model) ? 'fullWidth || buttonGroup?.fillsWidth == true || buttonGroup?.isVertical == true' : 'fullWidth';
    add(`then(if (${cond}) Modifier.fillMaxWidth() else Modifier)`);
  }
  if (model.ir.name === 'empty-state' && part === (model.ir.structure.root.part ?? 'root')) {
    use('androidx.compose.foundation.layout.fillMaxWidth');
    add('fillMaxWidth()');
  }
  if (model.present && part === (model.ir.structure.root.part ?? 'root') && !(isFilledBlock(model, part) && has(model, part, 'background-color'))) {
    use('androidx.compose.foundation.layout.fillMaxWidth');
    add('fillMaxWidth()');
  }
  const shape = joinsButtonGroup(model) && part === 'root' ? 'buttonShape' : `${camel(part)}Shape`;
  if (part === 'addon') {
    use('androidx.compose.foundation.layout.fillMaxHeight');
    add('fillMaxHeight()');
  }
  const aspectRatioProp = model.ir.structure?.root?.aspectRatio;
  if (aspectRatioProp && part === (model.ir.structure.root.part ?? 'root')) {
    use('androidx.compose.foundation.layout.aspectRatio');
    add('aspectRatio(rootAspectRatio)');
  }
  if (has(model, part, 'offset-inline-start')) {
    use('androidx.compose.foundation.layout.offset');
    add(`offset(x = ${animated.get(`${part}\u0000offset-inline-start`) ?? value(part, 'offset-inline-start')})`);
  }
  if (has(model, part, 'box-shadow')) {
    use('dev.werewolfui.runtime.werewolfShadow');
    if (joinsButtonGroup(model) && part === 'root') {
      add(`werewolfShadow(if (buttonGroup?.attached == true || ${value(part, 'background-color')} == t.colorBackgroundMaterialChrome) null else ${value(part, 'box-shadow')}, ${shape})`);
    } else {
      add(`werewolfShadow(${value(part, 'box-shadow')}, ${shape})`);
    }
  }
  // A part that clips its content draws its focus ring first: Compose draws every later modifier inside the clip, and
  // the ring sits outside the box, as the web's outline and box-shadow halo sit outside overflow-hidden.
  const ringBeforeClip = has(model, part, 'background-color')
    && ((part === 'root' && clipsContent(model, part)) || (model.addons && part !== 'root' && part !== 'addon' && has(model, part, 'border-radius')));
  const emitRing = () => {
    if (has(model, part, 'ring-color') && has(model, part, 'ring-width')) {
      // A spec that gives the ring its width draws it flush, as the web's ring-N; without one it is a focus ring.
      use('dev.werewolfui.runtime.werewolfRing');
      add('werewolfRing(');
      lines.push(`${indent(1)}${value(part, 'ring-color')},`);
      lines.push(`${indent(1)}${value(part, 'ring-width')},`);
      lines.push(`${indent(1)}${shape},`);
      lines.push(')');
    } else if (has(model, part, 'ring-color')) {
      use('dev.werewolfui.runtime.werewolfFocusRing');
      add('werewolfFocusRing(');
      lines.push(`${indent(1)}${value(part, 'ring-color')},`);
      lines.push(`${indent(1)}${shape},`);
      lines.push(')');
    } else if (has(model, part, 'outline-color')) {
      use('dev.werewolfui.runtime.werewolfFocusRing');
      add('werewolfFocusRing(');
      const grouped = joinsButtonGroup(model) && part === 'root';
      lines.push(`${indent(1)}${value(part, 'outline-color')} != null${grouped ? ' && buttonGroup?.attached != true' : ''},`);
      if (model.ir.itemsRole === 'item' && model.ir.props?.variant) {
        lines.push(`${indent(1)}${camel(part)}FocusShape,`, `${indent(1)}inside = focusInside,`, `${indent(1)}inset = t.borderWidth,`);
      } else lines.push(`${indent(1)}${shape},`);
      lines.push(')');
      if (grouped) {
        use('dev.werewolfui.runtime.werewolfButtonGroupFocusBounds');
        add(`werewolfButtonGroupFocusBounds(buttonGroup?.attached == true && ${value(part, 'outline-color')} != null)`);
      }
    }
  };
  if (ringBeforeClip) emitRing();
  const usesGlass = paintsGlass(model, part);
  if (has(model, part, 'background-color')) {
    use('androidx.compose.foundation.background');
    const color = paint(model, part, 'background-color', animated);
    if (color.includes('Color.')) use('androidx.compose.ui.graphics.Color');
    if (model.ir.name === 'switch' && part === 'root') {
      use('dev.werewolfui.runtime.werewolfTrackBackground');
      add(`werewolfTrackBackground(${color}, checked && enabled, t, ${shape})`);
    } else if (usesGlass) {
      use('dev.werewolfui.runtime.werewolfGlass');
      use('androidx.compose.ui.Modifier');
      // A control painting glass on its own fill keeps the dark drop, as Button glass does on web; BottomNav, Card
      // and the Carousel pill call werewolfGlass without it.
      const bgExpr = value(part, 'background-color');
      const glassControl = model.ir.name === 'button' ? ', control = true' : '';
      if (paintsSeat(model, part)) {
        use('dev.werewolfui.runtime.werewolfSeatBackground');
        add(`then(if (${bgExpr} == t.colorBackgroundMaterialChrome) Modifier.werewolfGlass(${shape}, ${color}${glassControl}) else Modifier.werewolfSeatBackground(${color}, ${bgExpr} == ${seatOf(model, part).top}, t, ${shape}${seatOf(model, part).flag}))`);
      } else {
        add(`then(if (${bgExpr} == t.colorBackgroundMaterialChrome) Modifier.werewolfGlass(${shape}, ${color}${glassControl}) else Modifier.background(${color}, ${shape}))`);
      }
    } else if (paintsSeat(model, part)) {
      use('dev.werewolfui.runtime.werewolfSeatBackground');
      add(`werewolfSeatBackground(${color}, ${value(part, 'background-color')} == ${seatOf(model, part).top}, t, ${shape}${seatOf(model, part).flag})`);
    } else add(`background(${color}, ${shape})`);
    for (const property of ['box-shadow', 'inset-shadow']) {
      if (!has(model, part, property)) continue;
      const layers = value(part, property);
      use('dev.werewolfui.runtime.werewolfInsetShadow');
      const edge = has(model, part, 'border-width') ? `, ${guarded(model, part, 'border-width', '0.dp', use)}` : '';
      const groupedInset = joinsButtonGroup(model) && part === 'root' ? `if (buttonGroup?.attached == true) null else ${layers}` : layers;
      add(`werewolfInsetShadow(${groupedInset}, ${shape}${edge})`);
    }
    if (part === 'root' && clipsContent(model, part)) {
      use('androidx.compose.ui.draw.clip');
      if (model.ir.itemsRole === 'group') {
        use('androidx.compose.ui.Modifier');
        add(`then(if (${value(part, 'border-radius')} != null) Modifier.clip(${shape}) else Modifier)`);
      } else add(`clip(${shape})`);
    }
    if (model.ir.itemsRole && has(model, part, 'border-width') && !has(model, part, 'border-color')) {
      use('androidx.compose.foundation.border');
      use('androidx.compose.ui.Modifier');
      const width = value(part, 'border-width');
      add(`then(if (inLayer && ${width} != null) Modifier.border(${width}, t.colorBorder, ${shape}) else Modifier)`);
    }
    if (model.ir.itemsLeadingDivider && part === 'root') {
      use('androidx.compose.ui.unit.dp');
      use('dev.werewolfui.runtime.werewolfCropTop');
      add(`werewolfCropTop(${guarded(model, model.ir.itemsLeadingDivider, 'border-top-width', '0.dp', use)})`);
    }
    if (model.addons && part !== 'root' && part !== 'addon' && has(model, part, 'border-radius')) {
      use('androidx.compose.ui.draw.clip');
      add(`clip(${shape})`);
    }
  }
  if (has(model, part, 'border-bottom-width') && has(model, part, 'border-color')) {
    use('androidx.compose.ui.draw.drawBehind');
    use('androidx.compose.ui.geometry.Offset');
    use('androidx.compose.ui.geometry.Size');
    use('androidx.compose.ui.graphics.Color');
    use('androidx.compose.ui.unit.dp');
    const edge = guarded(model, part, 'border-bottom-width', '0.dp', use);
    add('drawBehind {');
    lines.push(`${indent(1)}val edge = ${edge}.toPx()`);
    lines.push(`${indent(1)}if (edge > 0f) drawRect(color = ${paint(model, part, 'border-color', animated)}, topLeft = Offset(0f, this.size.height - edge), size = Size(this.size.width, edge))`);
    lines.push('}');
  }
  if (has(model, part, 'border-top-width') && has(model, part, 'border-color')) {
    use('androidx.compose.ui.graphics.Color');
    use('androidx.compose.ui.unit.dp');
    const edge = guarded(model, part, 'border-top-width', '0.dp', use);
    if (has(model, part, 'border-top-radius')) {
      use('dev.werewolfui.runtime.werewolfTopBorder');
      const radius = isNullable(model, part, 'border-top-radius') ? `(${value(part, 'border-top-radius')} ?: 0.dp)` : value(part, 'border-top-radius');
      add(`werewolfTopBorder(${edge}, ${paint(model, part, 'border-color', animated)}, ${shape}, ${radius})`);
    } else {
      use('androidx.compose.ui.draw.drawBehind');
      use('androidx.compose.ui.geometry.Offset');
      use('androidx.compose.ui.geometry.Size');
      add('drawBehind {');
      lines.push(`${indent(1)}val edge = ${edge}.toPx()`);
      lines.push(`${indent(1)}drawRect(color = ${paint(model, part, 'border-color', animated)}, topLeft = Offset(0f, 0f), size = Size(this.size.width, edge))`);
      lines.push('}');
    }
  }
  if (has(model, part, 'border-width') && has(model, part, 'border-color')) {
    const width = paint(model, part, 'border-width', animated).replace('?: Color.Transparent', '?: 0.dp');
    const rawColor = paint(model, part, 'border-color', animated);
    const glassColor = usesGlass && has(model, part, 'background-color')
      ? `(if (${value(part, 'background-color')} == t.colorBackgroundMaterialChrome) Color.Transparent else ${rawColor})`
      : rawColor;
    const color = joinsButtonGroup(model) && part === 'root'
      ? `(if (buttonGroup?.attached == true) Color.Transparent else ${glassColor})`
      : glassColor;
    if (width.includes('0.dp')) use('androidx.compose.ui.unit.dp');
    if (width.includes('Color.') || color.includes('Color.')) use('androidx.compose.ui.graphics.Color');
    if (model.ir.disabledDashed?.includes(part)) {
      use('dev.werewolfui.runtime.werewolfBorder');
      add(`werewolfBorder(${width}, ${color}, ${shape}, dashed = !enabled)`);
    } else if (isNullable(model, part, 'border-width')) {
      use('androidx.compose.foundation.border');
      use('androidx.compose.ui.Modifier');
      add(`then(if (${value(part, 'border-width')} != null) Modifier.border(${value(part, 'border-width')}, ${color}, ${shape}) else Modifier)`);
    } else {
      use('androidx.compose.foundation.border');
      add(`border(${width}, ${color}, ${shape})`);
    }
  }
  if (has(model, part, 'overlay')) {
    use('dev.werewolfui.runtime.werewolfOverlay');
    use('androidx.compose.ui.graphics.Color');
    const overlay = value(part, 'overlay');
    add(`werewolfOverlay(${overlay} ?: Color.Transparent, ${shape}, ${overlay} != null)`);
  }
  const drawStart = (edges === null || edges === 'start') && has(model, part, 'border-inline-start-width');
  const drawEnd = (edges === null || edges === 'end') && has(model, part, 'border-inline-end-width');
  if (drawStart || drawEnd) {
    use('androidx.compose.ui.draw.drawBehind');
    use('androidx.compose.ui.geometry.Offset');
    use('androidx.compose.ui.geometry.Size');
    use('androidx.compose.ui.unit.LayoutDirection');
    use('androidx.compose.ui.graphics.Color');
    const color = has(model, part, 'border-color') ? paint(model, part, 'border-color', animated) : 'Color.Transparent';
    add('drawBehind {');
    if (drawStart) {
      lines.push(`${indent(1)}val leading = ${value(part, 'border-inline-start-width')}.toPx()`);
      lines.push(`${indent(1)}val leadingAtStart = layoutDirection != LayoutDirection.Rtl`);
      lines.push(`${indent(1)}if (leading > 0f) drawRect(${color}, topLeft = Offset(if (leadingAtStart) 0f else this.size.width - leading, 0f), size = Size(leading, this.size.height))`);
    }
    if (drawEnd) {
      lines.push(`${indent(1)}val trailing = ${value(part, 'border-inline-end-width')}.toPx()`);
      lines.push(`${indent(1)}val trailingAtEnd = layoutDirection != LayoutDirection.Rtl`);
      lines.push(`${indent(1)}if (trailing > 0f) drawRect(${color}, topLeft = Offset(if (trailingAtEnd) this.size.width - trailing else 0f, 0f), size = Size(trailing, this.size.height))`);
    }
    lines.push('}');
  }
  if (!ringBeforeClip) emitRing();
  if (has(model, part, 'filter-blur')) {
    use('androidx.compose.ui.draw.blur');
    if (isNullable(model, part, 'filter-blur')) {
      use('androidx.compose.ui.Modifier');
      add(`then(if (${value(part, 'filter-blur')} != null) Modifier.blur(${value(part, 'filter-blur')}) else Modifier)`);
    } else {
      add(`blur(${value(part, 'filter-blur')})`);
    }
  }
  if (has(model, part, 'opacity')) {
    use('androidx.compose.ui.draw.alpha');
    add(`alpha(${value(part, 'opacity')})`);
  }
  const hasBlockPadding = has(model, part, 'padding') || has(model, part, 'padding-block') || has(model, part, 'padding-top') || has(model, part, 'padding-bottom');
  const needsAutoVerticalPadding = usedMinHeight && !hasBlockPadding && !(model.step && model.field && part === 'root');
  for (const property of ['padding', 'padding-inline', 'padding-block', 'padding-top', 'padding-bottom']) {
    if (!has(model, part, property)) continue;
    use('androidx.compose.foundation.layout.padding');
    if (property === 'padding-inline' && model.ir.props?.iconOnly?.type === 'boolean') {
      use('androidx.compose.ui.unit.dp');
      const padding = dpOrZero(model, part, property, use);
      const zeroPad = model.ir.name === 'button' ? 'iconOnly || variant == WerewolfButtonVariant.Link' : 'iconOnly';
      add(`padding(start = if (${zeroPad}) 0.dp else ${padding}, end = if (${zeroPad}) 0.dp else ${padding})`);
      if (needsAutoVerticalPadding) {
        use('dev.werewolfui.runtime.werewolfVerticalControlPadding');
        use('androidx.compose.ui.Modifier');
        const skipVert = model.ir.name === 'button' ? 'iconOnly || variant == WerewolfButtonVariant.Link' : 'iconOnly';
        add(`then(if (${skipVert}) Modifier else Modifier.werewolfVerticalControlPadding())`);
      }
      continue;
    }
    if (property === 'padding-bottom' && model.ir.staticRole === 'item' && model.ir.props?.last && (part === 'body' || part === 'rail')) {
      use('androidx.compose.ui.unit.dp');
      add(`padding(bottom = if (last) 0.dp else ${dpOrZero(model, part, property, use)})`);
      continue;
    }
    if (property === 'padding' && model.present?.layer === 'sheet' && part === (model.ir.structure.root.part ?? 'root') && model.ir.structure.root.part === 'content') {
      const all = dpOrZero(model, part, property, use);
      add(`padding(start = ${all}, end = ${all}, bottom = ${all}, top = if (swipeToDismiss || sheetController?.canExpand == true) t.spacingXs + t.spacing2xs else ${all})`);
      continue;
    }
    if (property === 'padding-block' && model.ir.name === 'list-item' && part === 'listItem' && model.ir.slots?.supporting) {
      const block = dpOrZero(model, part, property, use);
      add(`padding(top = if (supporting != null) t.spacingMd else ${block}, bottom = if (supporting != null) t.spacingMd else ${block})`);
      continue;
    }
    if (property === 'padding-inline' && model.step && model.field && part === 'root') {
      const inline = dpOrZero(model, part, property, use);
      use('androidx.compose.ui.unit.dp');
      add(`padding(start = ${inline}, end = if (showStepButtons && !readOnly) 0.dp else ${inline})`);
      continue;
    }
    add(paddingCall(property, dpOrZero(model, part, property, use)));
    if (property === 'padding-inline' && needsAutoVerticalPadding) {
      use('dev.werewolfui.runtime.werewolfVerticalControlPadding');
      add('werewolfVerticalControlPadding()');
    }
  }
  if (model.present && (model.present.layer === 'popover' || model.ir.name === 'alert-dialog') && part === (model.ir.structure.root.part ?? 'root')) {
    use('androidx.compose.foundation.rememberScrollState');
    use('androidx.compose.foundation.verticalScroll');
    add('verticalScroll(rememberScrollState())');
  }
  if (model.pulse?.part === part) {
    use('dev.werewolfui.runtime.werewolfPulse');
    add(`werewolfPulse(t.${camel(model.pulse.duration)}Ms)`);
  }
  if (part === (model.ir.structure.root.part ?? 'root') && model.ir.structure.root.accessibilityHidden === true) {
    use('androidx.compose.ui.semantics.clearAndSetSemantics');
    add('clearAndSetSemantics {}');
  }
  return lines;
}

function behaviorButton(model, node) {
  if (model.clear && node.when === model.clear.when && node.part === model.clear.part) return 'clear';
  if (model.reveal && node.when === model.reveal.when) return 'reveal';
  return null;
}

function fontFamilyExpression(model, part) {
  const family = value(part, 'font-family');
  const token = codesFor(model, part, 'font-family').find((code) => code.startsWith('t.')) ?? 't.fontFamilySans';
  const role = token === 't.fontFamilyMono' ? 'Mono' : 'Sans';
  const other = role === 'Sans' ? 'Mono' : 'Sans';
  return `LocalWerewolfFonts.current.resolve(when (${family}) { ${token} -> WerewolfFontRole.${role}; else -> WerewolfFontRole.${other} })`;
}

function fieldLines(node, model, use, animated) {
  use('androidx.compose.foundation.layout.Box');
  use('androidx.compose.foundation.text.BasicText');
  use('androidx.compose.foundation.text.BasicTextField');
  use('androidx.compose.foundation.text.KeyboardOptions');
  use('androidx.compose.ui.Modifier');
  use('androidx.compose.ui.focus.focusRequester');
  use('androidx.compose.ui.text.TextStyle');
  use('androidx.compose.ui.text.input.KeyboardType');
  use('androidx.compose.ui.text.input.PasswordVisualTransformation');
  use('androidx.compose.ui.text.input.VisualTransformation');
  use('dev.werewolfui.runtime.LocalWerewolfFonts');
  use('dev.werewolfui.runtime.WerewolfFontRole');
  const stepField = Boolean(model.step);
  const hasReturnKey = !stepField && !node.multiline && model.ir.props?.returnKey?.type === 'enum';
  const hasOnSubmit = !stepField && !node.multiline && model.ir.props?.onSubmit?.type === 'function';
  const hasContentType = !stepField && !node.multiline && model.ir.props?.contentType?.type === 'enum';
  if (stepField || hasReturnKey || hasOnSubmit) {
    use('androidx.compose.foundation.text.KeyboardActions');
    use('androidx.compose.ui.text.input.ImeAction');
  }
  if (stepField) {
    use('androidx.compose.ui.focus.onFocusChanged');
  }
  const color = paint(model, node.part ?? 'root', 'color', animated);
  const placeholderColor = has(model, 'placeholder', 'color') ? paint(model, 'placeholder', 'color', animated) : 'Color.Unspecified';
  if (`${color} ${placeholderColor}`.includes('Color.')) use('androidx.compose.ui.graphics.Color');
  const family = has(model, node.part ?? 'root', 'font-family') ? fontFamilyExpression(model, node.part ?? 'root') : 'LocalWerewolfFonts.current.resolve(WerewolfFontRole.Sans)';
  const multiline = node.multiline === true;
  const obscured = model.reveal ? 'secure && !passwordShown' : 'secure';
  const keyboardType = enumTypeName(model, 'keyboard');
  const keyboards = { default: 'KeyboardType.Text', email: 'KeyboardType.Email', number: 'KeyboardType.Decimal', phone: 'KeyboardType.Phone', url: 'KeyboardType.Uri' };
  const lines = multiline || stepField ? [] : [`val obscured = ${obscured}`];
  if (!multiline && !stepField) {
    lines.push('val keyboardType = when (keyboard) {');
    for (const name of model.ir.props.keyboard?.values ?? []) {
      lines.push(`${indent(1)}${keyboardType}.${kotlinEnumCase(name)} -> ${keyboards[name]}`);
    }
    lines.push('}');
    // A secure field takes the password keyboard, so the keyboard neither suggests nor learns what is typed.
    lines.push('val fieldKeyboardType = if (!secure) keyboardType else if (keyboardType == KeyboardType.Decimal) KeyboardType.NumberPassword else KeyboardType.Password');
    if (hasReturnKey) {
      const returnKeyType = enumTypeName(model, 'returnKey');
      const imeActions = { default: 'ImeAction.Default', next: 'ImeAction.Next', go: 'ImeAction.Go', done: 'ImeAction.Done', search: 'ImeAction.Search', send: 'ImeAction.Send' };
      lines.push('val imeAction = when (returnKey) {');
      for (const name of model.ir.props.returnKey.values) {
        lines.push(`${indent(1)}${returnKeyType}.${kotlinEnumCase(name)} -> ${imeActions[name]}`);
      }
      lines.push('}');
    }
    if (hasContentType) {
      const contentTypeType = enumTypeName(model, 'contentType');
      lines.push(`val autoCorrect = contentType != ${contentTypeType}.Password && contentType != ${contentTypeType}.NewPassword && contentType != ${contentTypeType}.Email && contentType != ${contentTypeType}.Username && contentType != ${contentTypeType}.OneTimeCode && contentType != ${contentTypeType}.Url && !secure`);
      // Autofill and password managers read the content type from semantics, as OtpInput does. The semantics call
      // names it through this, because the contentType parameter would shadow it.
      use('androidx.compose.ui.autofill.ContentType');
      use('androidx.compose.ui.semantics.contentType');
      use('androidx.compose.ui.semantics.semantics');
      const autofill = { name: 'ContentType.PersonFullName', email: 'ContentType.EmailAddress', username: 'ContentType.Username', password: 'ContentType.Password', newPassword: 'ContentType.NewPassword', oneTimeCode: 'ContentType.SmsOtpCode', phone: 'ContentType.PhoneNumber' };
      lines.push('val autofillType: ContentType? = when (contentType) {');
      for (const name of model.ir.props.contentType.values) {
        lines.push(`${indent(1)}${contentTypeType}.${kotlinEnumCase(name)} -> ${autofill[name] ?? 'null'}`);
      }
      lines.push('}');
    }
  }
  lines.push('val fieldStyle = TextStyle(');
  lines.push(`${indent(1)}color = ${color},`);
  if (has(model, node.part ?? 'root', 'font-size')) lines.push(`${indent(1)}fontSize = ${value(node.part ?? 'root', 'font-size')},`);
  lines.push(`${indent(1)}fontFamily = ${family},`);
  lines.push(')');
  lines.push('BasicTextField(');
  if (stepField) {
    lines.push(`${indent(1)}value = if (readOnly) formatNumber(${model.step.prop}) else draftText,`);
    lines.push(`${indent(1)}onValueChange = { next -> if (!readOnly) { draftText = next; if (next.isBlank()) { parseInvalid = false; rangeInvalid = false; if (${model.step.prop} != null) ${model.step.event}(null) } } },`);
  } else {
    lines.push(`${indent(1)}value = value,`);
    lines.push(`${indent(1)}onValueChange = { next -> if (!readOnly) onValueChange(next) },`);
  }
  lines.push(`${indent(1)}modifier = Modifier`);
  if (multiline) {
    use('androidx.compose.foundation.layout.fillMaxWidth');
    lines.push(`${indent(2)}.fillMaxWidth()`);
    if (has(model, node.part ?? 'root', 'min-height')) {
      use('androidx.compose.foundation.layout.heightIn');
      lines.push(`${indent(2)}.heightIn(min = ${value(node.part ?? 'root', 'min-height')})`);
    }
  } else {
    lines.push(`${indent(2)}.weight(1f)`);
  }
  if (stepField) {
    use('dev.werewolfui.runtime.werewolfVerticalControlPadding');
    if (has(model, node.part ?? 'root', 'padding-inline')) {
      use('androidx.compose.foundation.layout.padding');
      lines.push(`${indent(2)}.padding(start = ${value(node.part ?? 'root', 'padding-inline')}, end = ${value(node.part ?? 'root', 'padding-inline')})`);
    }
    lines.push(`${indent(2)}.werewolfVerticalControlPadding()`);
    lines.push(`${indent(2)}.focusRequester(fieldFocus)`);
    lines.push(`${indent(2)}.onFocusChanged { state -> if (wasFocused && !state.isFocused && !readOnly) commitDraft(); wasFocused = state.isFocused },`);
  } else if (hasContentType) {
    lines.push(`${indent(2)}.then(if (autofillType != null) Modifier.semantics { this.contentType = autofillType } else Modifier)`);
    lines.push(`${indent(2)}.focusRequester(fieldFocus),`);
  } else {
    lines.push(`${indent(2)}.focusRequester(fieldFocus),`);
  }
  lines.push(`${indent(1)}enabled = enabled,`);
  lines.push(`${indent(1)}readOnly = readOnly,`);
  lines.push(`${indent(1)}textStyle = fieldStyle,`);
  if (multiline) {
    lines.push(`${indent(1)}singleLine = false,`);
    lines.push(`${indent(1)}minLines = rows.toInt().coerceAtLeast(1),`);
    lines.push(`${indent(1)}maxLines = rows.toInt().coerceAtLeast(1),`);
    lines.push(`${indent(1)}visualTransformation = VisualTransformation.None,`);
  } else if (stepField) {
    lines.push(`${indent(1)}keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal, imeAction = ImeAction.Done),`);
    lines.push(`${indent(1)}keyboardActions = KeyboardActions(onDone = { if (!readOnly) commitDraft() }),`);
    lines.push(`${indent(1)}singleLine = true,`);
    lines.push(`${indent(1)}visualTransformation = VisualTransformation.None,`);
  } else {
    const kbArgs = ['keyboardType = fieldKeyboardType'];
    if (hasReturnKey) kbArgs.push('imeAction = imeAction');
    kbArgs.push(hasContentType ? 'autoCorrectEnabled = autoCorrect' : 'autoCorrectEnabled = !secure');
    lines.push(`${indent(1)}keyboardOptions = KeyboardOptions(${kbArgs.join(', ')}),`);
    if (hasOnSubmit) {
      lines.push(`${indent(1)}keyboardActions = KeyboardActions(onDone = { if (!readOnly) onSubmit() }, onGo = { if (!readOnly) onSubmit() }, onNext = { if (!readOnly) onSubmit() }, onSearch = { if (!readOnly) onSubmit() }, onSend = { if (!readOnly) onSubmit() }),`);
    }
    lines.push(`${indent(1)}singleLine = true,`);
    lines.push(`${indent(1)}visualTransformation = if (obscured) PasswordVisualTransformation() else VisualTransformation.None,`);
  }
  lines.push(`${indent(1)}interactionSource = interactionSource,`);
  lines.push(`${indent(1)}decorationBox = { inner ->`);
  lines.push(`${indent(2)}Box {`);
  lines.push(`${indent(3)}if (${stepField ? `(if (readOnly) formatNumber(${model.step.prop}) else draftText)` : 'value'}.isEmpty() && placeholder.isNotEmpty()) {`);
  lines.push(`${indent(4)}BasicText(`);
  lines.push(`${indent(5)}text = placeholder,`);
  lines.push(`${indent(5)}style = TextStyle(`);
  lines.push(`${indent(6)}color = ${placeholderColor},`);
  if (has(model, node.part ?? 'root', 'font-size')) lines.push(`${indent(6)}fontSize = ${value(node.part ?? 'root', 'font-size')},`);
  lines.push(`${indent(6)}fontFamily = ${family},`);
  lines.push(`${indent(5)}),`);
  lines.push(`${indent(4)})`);
  lines.push(`${indent(3)}}`);
  lines.push(`${indent(3)}inner()`);
  lines.push(`${indent(2)}}`);
  lines.push(`${indent(1)}},`);
  lines.push(')');
  return lines;
}

function behaviorButtonLines(behavior, node, model, use, animated) {
  use('androidx.compose.foundation.Image');
  use('androidx.compose.foundation.clickable');
  use('androidx.compose.foundation.interaction.MutableInteractionSource');
  use('androidx.compose.foundation.layout.Box');
  use('androidx.compose.foundation.layout.height');
  use('androidx.compose.foundation.layout.size');
  use('androidx.compose.foundation.layout.widthIn');
  use('androidx.compose.runtime.remember');
  use('androidx.compose.ui.Alignment');
  use('androidx.compose.ui.Modifier');
  use('androidx.compose.ui.graphics.ColorFilter');
  use('dev.werewolfui.runtime.LocalWerewolfIcons');
  use('dev.werewolfui.runtime.werewolfHitArea');
  use('androidx.compose.ui.semantics.Role');
  const part = node.part;
  const iconColor = paint(model, 'groupIcon', 'color', animated);
  if (String(iconColor).includes('Color.')) use('androidx.compose.ui.graphics.Color');
  const icon = behavior === 'clear'
    ? 'LocalWerewolfIcons.current.clear'
    : 'if (passwordShown) LocalWerewolfIcons.current.eyeOff else LocalWerewolfIcons.current.eye';
  const description = behavior === 'clear' ? 'clearLabel' : 'showPasswordLabel';
  const onClick = behavior === 'clear'
    ? '{ onValueChange(""); onClear(); fieldFocus.requestFocus() }'
    : '{ passwordShown = !passwordShown }';
  const chain = [
    `.height(${value(part, 'height')})`,
    `.widthIn(min = ${value(part, 'min-width')})`,
    '.werewolfHitArea()',
  ];
  if (behavior === 'reveal') {
    use('androidx.compose.ui.semantics.semantics');
    use('androidx.compose.ui.semantics.stateDescription');
    chain.push('.semantics { if (passwordShown) stateDescription = pressedLabel }');
  }
  chain.push('.clickable(');
  const body = [
    'Box(',
    `${indent(1)}modifier = Modifier`,
    ...chain.slice(0, -1).map((line) => `${indent(2)}${line}`),
    `${indent(2)}.clickable(`,
    `${indent(3)}interactionSource = remember { MutableInteractionSource() },`,
    `${indent(3)}indication = null,`,
    `${indent(3)}role = Role.Button,`,
    `${indent(3)}onClick = ${onClick},`,
    `${indent(2)}),`,
    `${indent(1)}contentAlignment = Alignment.Center,`,
    ') {',
    `${indent(1)}Image(`,
    `${indent(2)}imageVector = ${icon},`,
    `${indent(2)}contentDescription = ${description},`,
    `${indent(2)}colorFilter = ColorFilter.tint(${iconColor}),`,
    `${indent(2)}modifier = Modifier.size(width = ${value('groupIcon', 'width')}, height = ${value('groupIcon', 'height')}),`,
    `${indent(1)})`,
    '}',
  ];
  if (behavior !== 'clear') return body;
  return ['if (value.isNotEmpty() && enabled && !readOnly) {', ...body.map((line) => `${indent(1)}${line}`), '}'];
}

function pressLines(node, model, use, warnings, animated) {
  const icon = (node.children ?? []).find((child) => child.kind === 'icon');
  if (!icon || (node.children ?? []).length !== 1) {
    warnings.add(`${node.part ?? 'press'} a pressed box holds exactly one icon`);
    return [];
  }
  use('androidx.compose.foundation.clickable');
  use('androidx.compose.foundation.layout.Box');
  use('androidx.compose.ui.Alignment');
  use('androidx.compose.ui.Modifier');
  use('androidx.compose.ui.semantics.Role');
  use('androidx.compose.ui.semantics.contentDescription');
  use('androidx.compose.ui.semantics.semantics');
  use('dev.werewolfui.runtime.werewolfHitArea');
  return [
    'Box(',
    `${indent(1)}modifier = Modifier`,
    `${indent(2)}.semantics { contentDescription = ${node.label} }`,
    `${indent(2)}.clickable(role = Role.Button, onClick = ${node.press})`,
    `${indent(2)}.werewolfHitArea(),`,
    `${indent(1)}contentAlignment = Alignment.Center,`,
    ') {',
    ...iconLines(icon, model, use, warnings, animated).map((line) => `${indent(1)}${line}`),
    '}',
  ];
}

function wrapChrome(part, model, use, animated, inner, node) {
  if (!part || part === 'root') return inner;
  const edges = node?.slot === 'leadingText' ? 'end' : node?.slot === 'trailingText' ? 'start' : null;
  const chrome = modifierLines(model, use, animated, { pressed: false, hover: false, focus: false }, part, false, edges);
  if (chrome.length === 0) return inner;
  use('androidx.compose.foundation.layout.Box');
  use('androidx.compose.ui.Modifier');
  const lines = ['Box(', `${indent(1)}modifier = Modifier`];
  chrome.forEach((item, index) => lines.push(`${indent(2)}${item}${index === chrome.length - 1 ? ',' : ''}`));
  lines.push(') {');
  for (const line of inner) lines.push(`${indent(1)}${line}`);
  lines.push('}');
  return lines;
}

function stretchesChildren(node) {
  return node.kind === 'box' && node.axis === 'vertical' && node.align === 'stretch';
}

function childLines(node, model, use, warnings, animated, provided, leading, centered = false, parentPart = null, stretched = false) {
  if (whenIsDeferred(model, node.when)) return [];
  if (node.kind === 'spacer') {
    use('androidx.compose.foundation.layout.Spacer');
    use('androidx.compose.ui.Modifier');
    const inner = ['Spacer(Modifier.weight(1f))'];
    const condition = node.when ? whenTest(node.when, model) : null;
    return condition ? [`if (${condition}) {`, ...inner.map((line) => `${indent(1)}${line}`), '}'] : inner;
  }
  const part = node.part ?? node.slot ?? 'child';
  if (model.step && (part === model.step.decrement || part === model.step.increment)) {
    const call = stepButtonLines(model, node, use);
    return model.field ? call : ['if (!readOnly) {', ...call.map((line) => `${indent(1)}${line}`), '}'];
  }
  if (node.press) {
    const pressed = pressLines(node, model, use, warnings, animated);
    const test = node.when ? whenTest(node.when, model) : null;
    return test ? [`if (${test}) {`, ...pressed.map((line) => `${indent(1)}${line}`), '}'] : pressed;
  }
  const action = behaviorButton(model, node);
  if (!action && !SUPPORTED_KINDS.has(node.kind)) {
    warnings.add(`${part} kind ${node.kind} is not emitted yet`);
    return [];
  }
  let inner = action
    ? behaviorButtonLines(action, node, model, use, animated)
    : node.kind === 'meter'
      ? meterLines(node, model, use, warnings)
      : node.kind === 'icon'
      ? iconLines(node, model, use, warnings, animated)
      : node.kind === 'field'
      ? fieldLines(node, model, use, animated)
      : node.kind === 'divider'
        ? dividerLines(node, model, use, warnings)
        : node.kind === 'spinner'
          ? spinnerLines(node, model, use, warnings)
          : node.kind === 'slot'
            ? slotLines(node, model, use, parentPart, animated)
            : node.kind === 'text' && model.busy && model.ir.props?.loadingText?.type === 'string'
              ? crossFadeLines(model, use, node.slot, animated)
              : node.kind === 'text'
                ? textLines(node, model, use, animated, provided, centered)
                : node.kind === 'shape'
                  ? shapeNodeLines(node, model, use, animated)
                  : node.kind === 'box'
                    ? nestedBoxLines(node, model, use, warnings, animated, provided, centered, stretched)
                    : nestedBox(part, warnings);
  if (!action && node.kind === 'text') inner = wrapChrome(node.part, model, use, animated, inner, node);
  if (!action && node.kind === 'text' && node.heading === true) {
    use('androidx.compose.foundation.layout.Box');
    use('androidx.compose.ui.Modifier');
    use('androidx.compose.ui.semantics.heading');
    use('androidx.compose.ui.semantics.semantics');
    inner = ['Box(modifier = Modifier.semantics { heading() }) {', ...inner.map((line) => `${indent(1)}${line}`), '}'];
  }
  let condition = node.when ? whenTest(node.when, model) : null;
  if (model.ir.name === 'progress' && node.part === 'header') {
    condition = 'label != null || (variant == WerewolfProgressVariant.Bar && showValue && progressFraction != null)';
  }
  if (node.kind === 'spinner' && model.ir.name === 'button') {
    condition = `${model.busy} && !(iconOnly || (leadingIcon == null && loadingText.isEmpty()))`;
  }
  if (model.busy && leading && node.kind === 'slot') condition = condition ? `(${condition}) && !${model.busy}` : `!${model.busy}`;
  if (model.busy && node.kind === 'text' && model.ir.props?.iconOnly?.type === 'boolean' && model.ir.name !== 'button') {
    const hidden = `!(iconOnly && ${model.busy})`;
    condition = condition ? `(${condition}) && ${hidden}` : hidden;
  }
  if (model.step && model.field && (part === 'stepButtons' || part === 'stepDivider')) {
    condition = condition ? `${condition} && !readOnly` : '!readOnly';
  }
  if (model.present?.layer === 'sheet' && part === 'handleRow') {
    condition = 'swipeToDismiss || sheetController?.canExpand == true';
  }
  if (model.ir.name === 'separator' && node.when === 'label') {
    const horizontal = `orientation == ${enumTypeName(model, 'orientation')}.Horizontal`;
    condition = condition ? `${horizontal} && ${condition}` : horizontal;
  }
  if (model.ir.name === 'avatar' && node.slot === 'fallback') {
    condition = condition ? `(${condition}) && avatarOverride?.hideText != true` : 'avatarOverride?.hideText != true';
  }
  if (!condition) return inner;
  return [`if (${condition}) {`, ...inner.map((line) => `${indent(1)}${line}`), '}'];
}

function guarded(model, part, property, fallback, use) {
  const raw = value(part, property);
  if (!isNullable(model, part, property)) return raw;
  if (fallback.includes('dp')) use('androidx.compose.ui.unit.dp');
  return `(${raw} ?: ${fallback})`;
}

function meterLines(node, model, use, warnings) {
  const part = node.part;
  const indicator = node.indicator;
  if (!part || !has(model, part, 'height')) {
    warnings.add(`${part ?? 'meter'} kind meter needs a height binding`);
    return [];
  }
  use('dev.werewolfui.runtime.WerewolfMeter');
  use('dev.werewolfui.runtime.WerewolfMeterForm');
  const form = { bar: 'Bar', ring: 'Ring', 'half-ring': 'HalfRing' }[node.form];
  use('androidx.compose.ui.graphics.Color');
  const fills = ['stroke', 'background-color'].filter((property) => has(model, indicator, property)).map((property) => value(indicator, property));
  const fill = [...fills, 'Color.Transparent'].join(' ?: ');
  const trackFills = ['stroke', 'background-color'].filter((property) => has(model, part, property)).map((property) => value(part, property));
  const track = [...trackFills, 'Color.Transparent'].join(' ?: ');
  const animated = has(model, indicator, 'transition-duration') && has(model, indicator, 'transition-timing-function');
  use('androidx.compose.ui.unit.dp');
  return [
    'WerewolfMeter(',
    `${indent(1)}form = WerewolfMeterForm.${form},`,
    `${indent(1)}fraction = progressFraction,`,
    `${indent(1)}trackColor = ${track},`,
    `${indent(1)}indicatorColor = ${fill},`,
    `${indent(1)}thickness = ${guarded(model, part, 'height', '0.dp', use)},`,
    `${indent(1)}gap = ${has(model, part, 'gap') ? guarded(model, part, 'gap', '0.dp', use) : '0.dp'},`,
    `${indent(1)}diameter = ${has(model, part, 'width') ? guarded(model, part, 'width', '0.dp', use) : '0.dp'},`,
    `${indent(1)}durationMs = ${animated ? guarded(model, indicator, 'transition-duration', '0', use) : '0'},`,
    `${indent(1)}easing = ${animated ? guarded(model, indicator, 'transition-timing-function', 't.easeStandard', use) : 't.easeStandard'},`,
    ...(node.form === 'bar' && has(model, part, 'inset-shadow') ? [
      `${indent(1)}trackShadow = trackInsetShadow,`,
      `${indent(1)}glow = indicatorBoxShadow,`,
      `${indent(1)}inset = (trackBorderWidth ?: 0.dp) + (trackPadding ?: 0.dp),`,
    ] : []),
    `${indent(1)}pulseMs = ${model.pulse ? `t.${camel(model.pulse.duration)}Ms` : '0'},`,
    ')',
  ];
}

function iconLines(node, model, use, warnings, animated) {
  const part = node.part;
  if (!part || !has(model, part, 'width') || !has(model, part, 'height') || !has(model, part, 'color')) {
    warnings.add(`${part ?? 'icon'} kind icon needs width, height and color bindings`);
    return [];
  }
  use('androidx.compose.foundation.Image');
  use('androidx.compose.foundation.layout.size');
  use('androidx.compose.ui.Modifier');
  use('androidx.compose.ui.graphics.ColorFilter');
  use('dev.werewolfui.runtime.LocalWerewolfIcons');
  const color = paint(model, part, 'color', animated);
  if (String(color).includes('Color.')) use('androidx.compose.ui.graphics.Color');
  return [
    'Image(',
    `${indent(1)}imageVector = LocalWerewolfIcons.current.${camel(node.glyph)},`,
    `${indent(1)}contentDescription = null,`,
    `${indent(1)}colorFilter = ColorFilter.tint(${color}),`,
    `${indent(1)}modifier = Modifier.size(width = ${value(part, 'width')}, height = ${value(part, 'height')}),`,
    ')',
  ];
}

function spinnerLines(node, model, use, warnings) {
  const part = node.part;
  if (!part || !has(model, part, 'width')) {
    warnings.add(`${part ?? 'spinner'} kind spinner needs a width binding`);
    return [];
  }
  use('dev.werewolfui.runtime.WerewolfSpinnerArc');
  const call = `WerewolfSpinnerArc(size = ${value(part, 'width')})`;
  if (!has(model, part, 'color')) return [call];
  use('androidx.compose.runtime.CompositionLocalProvider');
  use('dev.werewolfui.runtime.LocalWerewolfContentColor');
  const group = model.groups.find((candidate) => candidate.part === part && candidate.property === 'color');
  const inherits = treeHasNull(groupTree(model, group));
  if (inherits) use('androidx.compose.ui.graphics.Color');
  const color = inherits ? `(${value(part, 'color')} ?: LocalWerewolfContentColor.current)` : value(part, 'color');
  return [
    `CompositionLocalProvider(LocalWerewolfContentColor provides ${color}) {`,
    `${indent(1)}${call}`,
    '}',
  ];
}

function crossFadeLines(model, use, slot, animated = new Map()) {
  const busy = model.busy;
  const duration = value('root', 'transition-duration');
  const easing = value('root', 'transition-timing-function');
  const spec = `if (reduced) snap() else tween(durationMillis = ${duration}, easing = ${easing}.toCubicBezierEasing())`;
  use('androidx.compose.animation.core.animateFloatAsState');
  use('androidx.compose.animation.core.tween');
  use('androidx.compose.animation.core.snap');
  use('androidx.compose.runtime.getValue');
  use('androidx.compose.foundation.layout.Box');
  use('androidx.compose.ui.Modifier');
  use('androidx.compose.ui.graphics.graphicsLayer');
  use('androidx.compose.ui.semantics.hideFromAccessibility');
  use('androidx.compose.ui.semantics.semantics');
  use('dev.werewolfui.runtime.toCubicBezierEasing');
  use('dev.werewolfui.runtime.WerewolfText');
  const hideIdle = model.ir.name === 'button' ? `(${busy} && (loadingText.isNotEmpty() || iconOnly || leadingIcon == null))` : `${busy} && loadingText.isNotEmpty()`;
  const iconWrapped = model.ir.props?.iconOnly?.type === 'boolean' && has(model, 'icon', 'color') && has(model, 'icon', 'width');
  let labelBody = [`${indent(2)}${slot}()`];
  if (iconWrapped) {
    use('androidx.compose.foundation.layout.size');
    use('androidx.compose.runtime.CompositionLocalProvider');
    use('androidx.compose.ui.Alignment');
    use('dev.werewolfui.runtime.LocalWerewolfContentColor');
    const iconTint = parenthesizeElvis(paint(model, 'icon', 'color', animated));
    labelBody = [
      `${indent(2)}if (iconOnly) {`,
      `${indent(3)}CompositionLocalProvider(LocalWerewolfContentColor provides ${iconTint}) {`,
      `${indent(4)}Box(modifier = Modifier.size(width = ${value('icon', 'width')}, height = ${value('icon', 'height')}), contentAlignment = Alignment.Center) {`,
      `${indent(5)}${slot}()`,
      `${indent(4)}}`,
      `${indent(3)}}`,
      `${indent(2)}} else {`,
      `${indent(3)}${slot}()`,
      `${indent(2)}}`,
    ];
  }
  return [
    'Box {',
    `${indent(1)}val labelAlpha by animateFloatAsState(`,
    `${indent(2)}targetValue = if ${hideIdle.startsWith('(') ? hideIdle : `(${hideIdle})`} 0f else 1f,`,
    `${indent(2)}animationSpec = ${spec},`,
    `${indent(2)}label = "labelAlpha",`,
    `${indent(1)})`,
    `${indent(1)}Box(`,
    `${indent(2)}modifier = Modifier`,
    `${indent(3)}.graphicsLayer { alpha = labelAlpha }`,
    `${indent(3)}.semantics { if (${busy} && loadingText.isNotEmpty()) hideFromAccessibility() },`,
    `${indent(1)}) {`,
    ...labelBody,
    `${indent(1)}}`,
    `${indent(1)}if (loadingText.isNotEmpty()) {`,
    `${indent(2)}val loadingAlpha by animateFloatAsState(`,
    `${indent(3)}targetValue = if (${busy}) 1f else 0f,`,
    `${indent(3)}animationSpec = ${spec},`,
    `${indent(3)}label = "loadingAlpha",`,
    `${indent(2)})`,
    `${indent(2)}WerewolfText(`,
    `${indent(3)}text = loadingText,`,
    `${indent(3)}modifier = Modifier`,
    `${indent(4)}.graphicsLayer { alpha = loadingAlpha }`,
    `${indent(4)}.semantics { if (!${busy}) hideFromAccessibility() },`,
    `${indent(2)})`,
    `${indent(1)}}`,
    '}',
  ];
}

function fontWeightExpr(model, part) {
  const name = value(part, 'font-weight');
  return isNullable(model, part, 'font-weight') ? `${name}?.let { werewolfFontWeight(it) }` : `werewolfFontWeight(${name})`;
}

function textStyleProvider(part, model, use, animated, invoke, underline = false, centered = false) {
  use('androidx.compose.runtime.CompositionLocalProvider');
  use('dev.werewolfui.runtime.LocalWerewolfTextStyle');
  use('androidx.compose.ui.text.TextStyle');
  const fields = [];
  let contentColor = null;
  if (has(model, part, 'color')) {
    use('androidx.compose.ui.graphics.Color');
    contentColor = animated.get(`${part}\u0000color`) ?? value(part, 'color');
    fields.push(`color = ${contentColor}`);
  }
  if (has(model, part, 'font-family')) {
    use('dev.werewolfui.runtime.LocalWerewolfFonts');
    use('dev.werewolfui.runtime.WerewolfFontRole');
    const family = value(part, 'font-family');
    const token = codesFor(model, part, 'font-family').find((code) => code.startsWith('t.')) ?? 't.fontFamilySans';
    const role = token === 't.fontFamilyMono' ? 'Mono' : 'Sans';
    const other = role === 'Sans' ? 'Mono' : 'Sans';
    fields.push(`fontFamily = LocalWerewolfFonts.current.resolve(when (${family}) { ${token} -> WerewolfFontRole.${role}; else -> WerewolfFontRole.${other} })`);
  }
  if (has(model, part, 'font-size')) fields.push(`fontSize = ${value(part, 'font-size')}`);
  if (part === 'label' && ['radio-group', 'switch', 'checkbox'].includes(model.ir.name) && has(model, part, 'font-size')) {
    use('dev.werewolfui.runtime.werewolfLineHeightSp');
    use('androidx.compose.ui.text.style.LineHeightStyle');
    fields.push(`lineHeight = werewolfLineHeightSp(${value(part, 'font-size')}, t)`);
    fields.push('lineHeightStyle = LineHeightStyle(alignment = LineHeightStyle.Alignment.Center, trim = LineHeightStyle.Trim.None)');
  }
  if (has(model, part, 'font-weight')) {
    use('dev.werewolfui.runtime.werewolfFontWeight');
    fields.push(`fontWeight = ${fontWeightExpr(model, part)}`);
  }
  if (underline) {
    use('androidx.compose.ui.text.style.TextDecoration');
    fields.push('textDecoration = TextDecoration.Underline');
  }
  if (centered) {
    use('androidx.compose.ui.text.style.TextAlign');
    fields.push('textAlign = TextAlign.Center');
  }
  use('dev.werewolfui.runtime.LocalWerewolfTextStyle');
  // WerewolfText paints LocalWerewolfContentColor over the style color, and the theme always provides one.
  if (contentColor) use('dev.werewolfui.runtime.LocalWerewolfContentColor');
  return [
    'CompositionLocalProvider(',
    `${indent(1)}LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(${fields.join(', ')}),`,
    ...(contentColor ? [`${indent(1)}LocalWerewolfContentColor provides ${contentColor},`] : []),
    ') {',
    `${indent(1)}${invoke}`,
    '}',
  ];
}

function textLines(node, model, use, animated, provided, centered = false) {
  const part = node.part ?? node.slot ?? 'label';
  const slot = node.slot;
  const prop = slot && model.ir.props?.[slot];
  const contentSlot = slot ? model.ir.slots?.[slot] : undefined;
  if (prop?.type === 'node' || (contentSlot && prop?.type !== 'string')) {
    if (prop?.type === 'node' && typeof prop.default === 'string') {
      return nodeDefaultLines(node, model, use, animated, slot, prop.default, centered);
    }
    const invoke = contentSlot?.required === true || prop?.required === true ? `${slot}()` : `${slot}?.invoke()`;
    const base = centered || node.underline || has(model, part, 'font-size') || has(model, part, 'color') || has(model, part, 'font-family') || has(model, part, 'font-weight')
      ? textStyleProvider(part, model, use, animated, invoke, node.underline === true, centered)
      : [invoke];
    if (model.ir.props?.iconOnly?.type === 'boolean' && has(model, 'icon', 'color') && has(model, 'icon', 'width')) {
      use('androidx.compose.foundation.layout.Box');
      use('androidx.compose.foundation.layout.size');
      use('androidx.compose.runtime.CompositionLocalProvider');
      use('androidx.compose.ui.Alignment');
      use('androidx.compose.ui.Modifier');
      use('dev.werewolfui.runtime.LocalWerewolfContentColor');
      const iconTint = parenthesizeElvis(paint(model, 'icon', 'color', animated));
      return [
        'if (iconOnly) {',
        `${indent(1)}CompositionLocalProvider(LocalWerewolfContentColor provides ${iconTint}) {`,
        `${indent(2)}Box(modifier = Modifier.size(width = ${value('icon', 'width')}, height = ${value('icon', 'height')}), contentAlignment = Alignment.Center) {`,
        `${indent(3)}${invoke}`,
        `${indent(2)}}`,
        `${indent(1)}}`,
        '} else {',
        ...base.map((line) => `${indent(1)}${line}`),
        '}',
      ];
    }
    if (model.ir.name === 'empty-state' && part === 'description' && has(model, part, 'max-width')) {
      use('androidx.compose.foundation.layout.Box');
      use('androidx.compose.foundation.layout.widthIn');
      use('androidx.compose.ui.Modifier');
      return [`Box(modifier = Modifier.widthIn(max = ${value(part, 'max-width')})) {`, ...base.map((line) => `${indent(1)}${line}`), '}'];
    }
    return base;
  }
  use('androidx.compose.foundation.text.BasicText');
  use('dev.werewolfui.runtime.LocalWerewolfTextStyle');
  const stepDisplay = model.step && part === model.step.display;
  const stackMore = model.stack && part === model.stack.more;
  const clusterMore = model.cluster && part === model.cluster.more;
  const text = node.percent ? 'WerewolfMeterText.percent(progressFraction)' : stepDisplay ? 'formattedValue' : stackMore ? '"+$overflow"' : clusterMore ? `werewolfClusterMoreText(rest, showText = ${node.showText ?? 'true'}, showPlus = ${node.showPlus ?? 'true'})` : prop?.type === 'string' ? slot : part;
  const lines = ['BasicText(', `${indent(1)}text = ${text},`];
  if (stackMore || clusterMore) lines.push(`${indent(1)}maxLines = 1,`);
  if (node.percent) {
    use('androidx.compose.ui.Modifier');
    use('androidx.compose.ui.semantics.hideFromAccessibility');
    use('androidx.compose.ui.semantics.semantics');
    use('dev.werewolfui.runtime.WerewolfMeterText');
    lines.push(`${indent(1)}modifier = Modifier.semantics { hideFromAccessibility() },`);
  }
  if (stepDisplay && !hasKind(model.ir.structure?.root, 'field')) {
    // The value is the adjustable element, as a slider is: TalkBack reads it once, through stateDescription, and its
    // adjust gestures step it. The range only carries the direction; the step buttons stay for a tap.
    const { prop: current, min, max } = model.step;
    use('androidx.compose.ui.Modifier');
    use('androidx.compose.ui.semantics.ProgressBarRangeInfo');
    use('androidx.compose.ui.semantics.clearAndSetSemantics');
    use('androidx.compose.ui.semantics.progressBarRangeInfo');
    use('androidx.compose.ui.semantics.setProgress');
    use('androidx.compose.ui.semantics.stateDescription');
    const minWidth = has(model, part, 'min-width') ? `.widthIn(min = ${value(part, 'min-width')})` : '';
    if (minWidth) use('androidx.compose.foundation.layout.widthIn');
    lines.push(`${indent(1)}modifier = Modifier${minWidth}.clearAndSetSemantics {`);
    lines.push(`${indent(2)}stateDescription = formattedValue`);
    lines.push(`${indent(2)}if (enabled && !readOnly) {`);
    lines.push(`${indent(3)}progressBarRangeInfo = ProgressBarRangeInfo(${current}, ${min}..maxOf(${min}, ${max} ?: Float.MAX_VALUE))`);
    lines.push(`${indent(3)}setProgress { target -> if (target > ${current} && !atMax) onStep(1f) else if (target < ${current} && !atMin) onStep(-1f); true }`);
    lines.push(`${indent(2)}}`);
    lines.push(`${indent(1)}},`);
  }
  lines.push(`${indent(1)}style = LocalWerewolfTextStyle.current.copy(`);
  if (node.percent || stepDisplay || stackMore || clusterMore || node.tabular) lines.push(`${indent(2)}fontFeatureSettings = "tnum",`);
  if (stepDisplay && has(model, part, 'min-width')) {
    use('androidx.compose.ui.text.style.TextAlign');
    lines.push(`${indent(2)}textAlign = TextAlign.Center,`);
  }
  // The picker's value text takes its type from the trigger it sits in, as the text of a field takes it from the field.
  const rootPart = nodePart(model, model.ir.structure?.root) ?? 'trigger';
  const fontPart = model.ir.pickerRole === 'trigger' && !has(model, part, 'font-size') ? rootPart : part;
  const ownColor = has(model, part, 'color');
  if (ownColor && !(provided && provided.part === part)) {
    const color = animated.get(`${part}\u0000color`) ?? value(part, 'color');
    lines.push(`${indent(2)}color = ${color},`);
  } else if (provided || ownColor) {
    use('dev.werewolfui.runtime.LocalWerewolfContentColor');
    lines.push(`${indent(2)}color = LocalWerewolfContentColor.current,`);
  }
  if (has(model, fontPart, 'font-family') || has(model, fontPart, 'font-size') || has(model, fontPart, 'font-weight')) {
    use('dev.werewolfui.runtime.LocalWerewolfFonts');
    use('dev.werewolfui.runtime.WerewolfFontRole');
  }
  if (has(model, fontPart, 'font-family')) {
    const family = value(fontPart, 'font-family');
    const token = codesFor(model, fontPart, 'font-family').find((code) => code.startsWith('t.')) ?? 't.fontFamilySans';
    const role = token === 't.fontFamilyMono' ? 'Mono' : 'Sans';
    const other = role === 'Sans' ? 'Mono' : 'Sans';
    lines.push(`${indent(2)}fontFamily = LocalWerewolfFonts.current.resolve(`);
    lines.push(`${indent(3)}when (${family}) {`);
    lines.push(`${indent(4)}${token} -> WerewolfFontRole.${role}`);
    lines.push(`${indent(4)}else -> WerewolfFontRole.${other}`);
    lines.push(`${indent(3)}},`);
    lines.push(`${indent(2)}),`);
  }
  if (has(model, fontPart, 'font-size')) lines.push(`${indent(2)}fontSize = ${value(fontPart, 'font-size')},`);
  if (has(model, fontPart, 'font-weight')) {
    use('dev.werewolfui.runtime.werewolfFontWeight');
    lines.push(`${indent(2)}fontWeight = ${fontWeightExpr(model, fontPart)},`);
  }
  if (has(model, part, 'line-height')) lines.push(`${indent(2)}lineHeight = ${value(part, 'line-height')},`);
  if (node.underline) {
    use('androidx.compose.ui.text.style.TextDecoration');
    lines.push(`${indent(2)}textDecoration = TextDecoration.Underline,`);
  }
  if (centered) {
    use('androidx.compose.ui.text.style.TextAlign');
    lines.push(`${indent(2)}textAlign = TextAlign.Center,`);
  }
  lines.push(`${indent(1)}),`);
  lines.push(')');
  if (node.percent) return ['if (progressFraction != null) {', ...lines.map((line) => `${indent(1)}${line}`), '}'];
  return lines;
}

function nodeDefaultLines(node, model, use, animated, slot, fallback, centered = false) {
  const part = node.part ?? slot;
  const hidden = node.accessibilityHidden === true;
  const styled = centered || has(model, part, 'font-size') || has(model, part, 'color') || has(model, part, 'font-family') || has(model, part, 'font-weight');
  let present = styled || node.underline ? textStyleProvider(part, model, use, animated, `${slot}()`, node.underline === true, centered) : [`${slot}()`];
  if (hidden) {
    use('androidx.compose.foundation.layout.Box');
    use('androidx.compose.ui.Modifier');
    use('androidx.compose.ui.semantics.clearAndSetSemantics');
    present = [
      'Box(modifier = Modifier.clearAndSetSemantics {}) {',
      ...present.map((line) => `${indent(1)}${line}`),
      '}',
    ];
  }
  const absent = fallbackText(part, model, use, animated, fallback, hidden);
  return [
    `if (${slot} != null) {`,
    ...present.map((line) => `${indent(1)}${line}`),
    '} else {',
    ...absent.map((line) => `${indent(1)}${line}`),
    '}',
  ];
}

function fallbackText(part, model, use, animated, fallback, hidden) {
  use('androidx.compose.foundation.text.BasicText');
  use('androidx.compose.ui.text.TextStyle');
  if (hidden) {
    use('androidx.compose.ui.Modifier');
    use('androidx.compose.ui.semantics.clearAndSetSemantics');
  }
  const lines = ['BasicText(', `${indent(1)}text = ${localizedString(fallback, use)},`];
  if (hidden) lines.push(`${indent(1)}modifier = Modifier.clearAndSetSemantics {},`);
  lines.push(`${indent(1)}style = TextStyle(`);
  if (has(model, part, 'color')) {
    const color = animated.get(`${part}\u0000color`) ?? value(part, 'color');
    if (String(color).includes('Color.')) use('androidx.compose.ui.graphics.Color');
    lines.push(`${indent(2)}color = ${color},`);
  }
  if (has(model, part, 'font-family') || has(model, part, 'font-size') || has(model, part, 'font-weight')) {
    use('dev.werewolfui.runtime.LocalWerewolfFonts');
    use('dev.werewolfui.runtime.WerewolfFontRole');
  }
  if (has(model, part, 'font-family')) {
    const family = value(part, 'font-family');
    const token = codesFor(model, part, 'font-family').find((code) => code.startsWith('t.')) ?? 't.fontFamilySans';
    const role = token === 't.fontFamilyMono' ? 'Mono' : 'Sans';
    const other = role === 'Sans' ? 'Mono' : 'Sans';
    lines.push(`${indent(2)}fontFamily = LocalWerewolfFonts.current.resolve(`);
    lines.push(`${indent(3)}when (${family}) {`);
    lines.push(`${indent(4)}${token} -> WerewolfFontRole.${role}`);
    lines.push(`${indent(4)}else -> WerewolfFontRole.${other}`);
    lines.push(`${indent(3)}},`);
    lines.push(`${indent(2)}),`);
  }
  if (has(model, part, 'font-size')) lines.push(`${indent(2)}fontSize = ${value(part, 'font-size')},`);
  if (has(model, part, 'font-weight')) {
    use('dev.werewolfui.runtime.werewolfFontWeight');
    lines.push(`${indent(2)}fontWeight = ${fontWeightExpr(model, part)},`);
  }
  if (has(model, part, 'line-height')) lines.push(`${indent(2)}lineHeight = ${value(part, 'line-height')},`);
  lines.push(`${indent(1)}),`);
  lines.push(')');
  return lines;
}

function hasInitialFocus(node) {
  if (!node) return false;
  if (node.initialFocus === true) return true;
  return (node.children ?? []).some(hasInitialFocus);
}

function slotLines(node, model, use, parentPart = null, animated = new Map()) {
  const slot = model.ir.itemsRole === 'item' && node.slot === 'leading' ? 'markedLeading' : node.slot;
  const part = node.part ?? slot;
  const inherited = Boolean(parentPart && part === parentPart);
  const width = !inherited && has(model, part, 'width');
  const height = !inherited && has(model, part, 'height');
  const colored = !inherited && has(model, part, 'color');
  const blurred = !inherited && has(model, part, 'filter-blur');
  const paddedBlock = !inherited && part !== (model.ir.structure.root.part ?? 'root') && has(model, part, 'padding-block');
  const tokenAvatar = model.ir.name === 'token' && slot === 'avatar';
  const timelineIcon = model.ir.staticRole === 'item' && model.ir.itemsBase === 'timeline' && slot === 'icon';
  const hidden = node.accessibilityHidden === true;
  const focused = node.initialFocus === true;
  const invoke = model.ir.slots?.[slot]?.required === true || model.ir.props?.[slot]?.required === true ? `${slot}()` : `${slot}?.invoke()`;
  if (tokenAvatar) {
    use('dev.werewolfui.runtime.WerewolfTokenAvatarSlot');
    const wrapped = [
      'WerewolfTokenAvatarSlot {',
      `${indent(1)}${slot}()`,
      '}',
    ];
    return contentIsOptional(model, slot) && !node.when
      ? [`if (${slot} != null) {`, ...wrapped.map((line) => `${indent(1)}${line}`), '}']
      : wrapped;
  }
  if (model.present?.layer === 'sheet' && slot === 'content') {
    use('androidx.compose.foundation.layout.Box');
    use('androidx.compose.foundation.rememberScrollState');
    use('androidx.compose.foundation.verticalScroll');
    use('androidx.compose.runtime.LaunchedEffect');
    use('androidx.compose.ui.Modifier');
    use('androidx.compose.foundation.layout.padding');
    use('dev.werewolfui.runtime.werewolfBleed');
    return [
      'val sheetBodyScroll = rememberScrollState()',
      'LaunchedEffect(sheetBodyScroll.maxValue) { sheetController?.reportBodyOverflow(sheetBodyScroll.maxValue) }',
      'Box(',
      `${indent(1)}modifier = Modifier`,
      `${indent(2)}.weight(1f, fill = false)`,
      `${indent(2)}.werewolfBleed(t.spacingSm)`,
      `${indent(2)}.then(LocalWerewolfSheetStyle.current?.viewport(sheetBodyScroll) ?: Modifier)`,
      `${indent(2)}.verticalScroll(sheetBodyScroll),`,
      ') {',
      `${indent(1)}Box(modifier = Modifier.padding(t.spacingSm)) {`,
      `${indent(2)}${invoke}`,
      `${indent(1)}}`,
      '}',
    ];
  }
  if (model.present?.layer === 'dialog' && slot === 'footer') {
    use('androidx.compose.foundation.layout.Box');
    use('androidx.compose.foundation.layout.fillMaxWidth');
    use('androidx.compose.runtime.CompositionLocalProvider');
    use('androidx.compose.ui.Modifier');
    use('dev.werewolfui.runtime.LocalWerewolfFooter');
    const wrapped = [
      'Box(modifier = Modifier.fillMaxWidth()) {',
      `${indent(1)}CompositionLocalProvider(LocalWerewolfFooter provides true) {`,
      `${indent(2)}${invoke}`,
      `${indent(1)}}`,
      '}',
    ];
    return contentIsOptional(model, slot) && !node.when
      ? [`if (${slot} != null) {`, ...wrapped.map((line) => `${indent(1)}${line}`), '}']
      : wrapped;
  }
  if (model.present?.layer === 'dialog' && slot === 'content') {
    use('androidx.compose.foundation.layout.Box');
    use('androidx.compose.foundation.layout.fillMaxWidth');
    use('androidx.compose.ui.Modifier');
    const wrapped = [
      'Box(modifier = Modifier.fillMaxWidth().weight(1f, fill = false)) {',
      `${indent(1)}${invoke}`,
      '}',
    ];
    return contentIsOptional(model, slot) && !node.when
      ? [`if (${slot} != null) {`, ...wrapped.map((line) => `${indent(1)}${line}`), '}']
      : wrapped;
  }
  let body = [invoke];
  const fillsFrame = model.ir.name === 'image' && (slot === 'image' || slot === 'placeholder');
  if (fillsFrame && !blurred) {
    use('androidx.compose.foundation.layout.Box');
    use('androidx.compose.foundation.layout.fillMaxSize');
    use('androidx.compose.ui.Modifier');
    body = ['Box(modifier = Modifier.fillMaxSize()) {', `${indent(1)}${invoke}`, '}'];
    return contentIsOptional(model, slot) && !node.when ? [`if (${slot} != null) {`, ...body.map((line) => `${indent(1)}${line}`), '}'] : body;
  }
  if (width || height || colored || blurred || paddedBlock || timelineIcon || hidden || focused) {
    use('androidx.compose.foundation.layout.Box');
    use('androidx.compose.ui.Modifier');
    const chain = [];
    if (paddedBlock) {
      use('androidx.compose.foundation.layout.padding');
      chain.push(`.padding(vertical = ${dpOrZero(model, part, 'padding-block', use)})`);
    }
    if (focused) {
      use('androidx.compose.foundation.focusGroup');
      use('androidx.compose.ui.focus.focusRequester');
      chain.push('.focusRequester(initialFocus)', '.focusGroup()');
    }
    if (timelineIcon) {
      use('dev.werewolfui.runtime.werewolfIconMdSize');
      chain.push('.werewolfIconMdSize()');
    }
    if (width) chain.push(sizeLink(model, part, 'width', use));
    if (height) chain.push(sizeLink(model, part, 'height', use, { minHeight: !width }));
    if (blurred) {
      use('androidx.compose.ui.draw.blur');
      if (model.ir.name === 'image') {
        use('androidx.compose.foundation.layout.fillMaxSize');
        chain.unshift('.fillMaxSize()');
      }
      if (isNullable(model, part, 'filter-blur')) {
        chain.push(`.then(if (${value(part, 'filter-blur')} != null) Modifier.blur(${value(part, 'filter-blur')}) else Modifier)`);
      } else {
        chain.push(`.blur(${value(part, 'filter-blur')})`);
      }
    }
    if (hidden) {
      use('androidx.compose.ui.semantics.clearAndSetSemantics');
      chain.push('.clearAndSetSemantics {}');
    }
    const centerIcon = (part === 'icon' && (width || height)) || timelineIcon;
    if (centerIcon) use('androidx.compose.ui.Alignment');
    body = ['Box('];
    if (chain.length > 0) {
      body.push(`${indent(1)}modifier = Modifier`);
      chain.forEach((item, index) => body.push(`${indent(2)}${item}${index === chain.length - 1 ? ',' : ''}`));
    }
    if (centerIcon) body.push(`${indent(1)}contentAlignment = Alignment.Center,`);
    body.push(') {');
    if (colored) {
      use('androidx.compose.runtime.CompositionLocalProvider');
      use('dev.werewolfui.runtime.LocalWerewolfContentColor');
      const rawPaint = paint(model, part, 'color', animated);
      const safePaint = rawPaint.endsWith('?: Color.Transparent')
        ? rawPaint.replace(/\?: Color\.Transparent$/, '?: LocalWerewolfContentColor.current')
        : rawPaint;
      body.push(`${indent(1)}CompositionLocalProvider(LocalWerewolfContentColor provides ${parenthesizeElvis(safePaint)}) {`);
      body.push(`${indent(2)}${slot}()`);
      body.push(`${indent(1)}}`);
    } else {
      body.push(`${indent(1)}${invoke}`);
    }
    body.push('}');
  }
  if (contentIsOptional(model, slot) && !node.when) {
    return [`if (${slot} != null) {`, ...body.map((line) => `${indent(1)}${line}`), '}'];
  }
  return body;
}

function dividerLines(node, model, use, warnings) {
  const part = node.part;
  const fillProperty = part && has(model, part, 'border-color') ? 'border-color' : part && has(model, part, 'background-color') ? 'background-color' : null;
  const horizontalProperty = part && has(model, part, 'border-top-width') ? 'border-top-width' : part && has(model, part, 'height') ? 'height' : null;
  const verticalProperty = part && has(model, part, 'border-inline-start-width') ? 'border-inline-start-width' : part && has(model, part, 'width') ? 'width' : null;
  const thickness = [
    horizontalProperty ? [horizontalProperty, 'horizontal'] : null,
    verticalProperty ? [verticalProperty, 'vertical'] : null,
  ].filter(Boolean);
  if (!part || !fillProperty || thickness.length === 0) {
    warnings.add(`${part ?? 'divider'} kind divider needs border-color or background-color and a line width binding`);
    return [];
  }
  use('androidx.compose.foundation.background');
  use('androidx.compose.foundation.layout.Box');
  use('androidx.compose.ui.Modifier');
  const chain = [];
  for (const [property, direction] of thickness) {
    const name = value(part, property);
    const group = model.groups.find((candidate) => candidate.part === part && candidate.property === property);
    const nullable = treeHasNull(groupTree(model, group));
    if (direction === 'horizontal') {
      use('androidx.compose.foundation.layout.height');
      const across = model.ir.itemsRole || (model.step && model.field) ? 'fillMaxWidth()' : 'weight(1f)';
      if (model.ir.itemsRole || (model.step && model.field)) use('androidx.compose.foundation.layout.fillMaxWidth');
      chain.push(nullable ? `.then(if (${name} != null) Modifier.${across}.height(${name}) else Modifier)` : `.${across}.height(${name})`);
    } else {
      if (!model.ir.staticRole) use('androidx.compose.foundation.layout.fillMaxHeight');
      use('androidx.compose.foundation.layout.width');
      const stretch = model.ir.staticRole ? 'weight(1f)' : 'fillMaxHeight()';
      chain.push(nullable ? `.then(if (${name} != null) Modifier.${stretch}.width(${name}) else Modifier)` : `.${stretch}.width(${name})`);
    }
  }
  const fill = paint(model, part, fillProperty);
  if (fill.includes('Color.')) use('androidx.compose.ui.graphics.Color');
  const shape = has(model, part, 'border-radius') ? `, ${camel(part)}Shape` : '';
  chain.push(`.background(${fill}${shape})`);
  const lines = ['Box(', `${indent(1)}modifier = Modifier`];
  chain.forEach((item, index) => lines.push(`${indent(2)}${item}${index === chain.length - 1 ? ',' : ''}`));
  lines.push(')');
  return lines;
}

function dividerParts(model) {
  const names = new Set();
  const visit = (node, isRoot) => {
    if (!node) return;
    const part = node.part ?? (isRoot ? 'root' : undefined);
    if (node.kind === 'divider' && part) names.add(part);
    for (const child of node.children ?? []) visit(child, false);
  };
  visit(model.ir.structure?.root, true);
  return names;
}

function shapeNodeLines(node, model, use, animated = new Map()) {
  const part = node.part ?? 'shape';
  use('androidx.compose.foundation.layout.Box');
  use('androidx.compose.ui.Modifier');
  use('androidx.compose.foundation.background');
  const chain = [];
  if (node.slides) chain.push(...slidingMarkLinks(node, model, use));
  else {
    if (has(model, part, 'width')) chain.push(sizeLink(model, part, 'width', use));
    if (has(model, part, 'height')) chain.push(sizeLink(model, part, 'height', use));
  }
  // Offset comes before the paint: a layout offset moves only the modifiers after it, and Modifier.offset already
  // mirrors in RTL, so the inline-start value goes in as is.
  if (has(model, part, 'offset-inline-start')) {
    use('androidx.compose.foundation.layout.offset');
    chain.push(`.offset(x = ${animated.get(`${part}\u0000offset-inline-start`) ?? value(part, 'offset-inline-start')})`);
  }
  const fillProperty = has(model, part, 'background-color') ? 'background-color' : has(model, part, 'color') ? 'color' : null;
  const color = fillProperty ? paint(model, part, fillProperty, model.ir.name === 'switch' ? animated : undefined) : 'Color.Transparent';
  if (color.includes('Color.')) use('androidx.compose.ui.graphics.Color');
  const shadow = value(part, 'box-shadow');
  if (has(model, part, 'box-shadow')) {
    use('dev.werewolfui.runtime.werewolfShadow');
    chain.push(`.werewolfShadow(${shadow}, ${camel(part)}Shape)`);
  }
  if (paintsSeat(model, part)) {
    use('dev.werewolfui.runtime.werewolfSeatBackground');
    chain.push(`.werewolfSeatBackground(${color}, ${value(part, 'background-color')} == ${seatOf(model, part).top}, t, ${camel(part)}Shape${seatOf(model, part).flag})`);
  } else {
    chain.push(`.background(${color}, ${camel(part)}Shape)`);
  }
  if (has(model, part, 'box-shadow') && hasInsetLayer(model, part, 'box-shadow')) {
    use('dev.werewolfui.runtime.werewolfInsetShadow');
    const edge = has(model, part, 'border-width') ? `, ${value(part, 'border-width')}` : '';
    chain.push(`.werewolfInsetShadow(${shadow}, ${camel(part)}Shape${edge})`);
  }
  if (part === 'handle' && hasHandleLabel(model)) {
    use('dev.werewolfui.runtime.werewolfSheetHandleSemantics');
    chain.push('.werewolfSheetHandleSemantics(label = handleLabel, swipeToDismiss = swipeToDismiss)');
  }
  const lines = ['Box(', `${indent(1)}modifier = Modifier`];
  chain.forEach((item, index) => lines.push(`${indent(2)}${item}${index === chain.length - 1 ? ',' : ''}`));
  lines.push(')');
  return lines;
}

// The mark takes the item's size (matchParentSize), so it never widens the item; a height binding keeps it a bar at
// the item's aligned edge. werewolfSlidingMark moves it in from the item selected before.
function slidingMarkLinks(node, model, use) {
  const part = node.part;
  const select = model.ir.behavior.select;
  use('dev.werewolfui.runtime.werewolfSlidingMark');
  use('dev.werewolfui.runtime.toCubicBezierEasing');
  const links = [
    '.matchParentSize()',
    `.werewolfSlidingMark(group.markSlide, ${select.prop}, if (reduced) null else ${value(node.slides, 'transition-duration')}, ${value(node.slides, 'transition-timing-function')}.toCubicBezierEasing())`,
  ];
  if (has(model, part, 'height')) {
    use('androidx.compose.foundation.layout.height');
    use('androidx.compose.foundation.layout.wrapContentHeight');
    use('androidx.compose.ui.Alignment');
    const edge = model.ir.structure.root.align === 'end' ? 'Alignment.Bottom' : 'Alignment.CenterVertically';
    const call = `wrapContentHeight(${edge}).height(${value(part, 'height')})`;
    links.push(isNullable(model, part, 'height') ? `.then(if (${value(part, 'height')} != null) Modifier.${call} else Modifier)` : `.${call}`);
    if (model.baselineMarkOffset) {
      use('androidx.compose.foundation.layout.offset');
      use('androidx.compose.ui.unit.dp');
      const shift = 'offset(y = group.markOffsetY)';
      links.push(isNullable(model, part, 'height') ? `.then(if (${value(part, 'height')} != null) Modifier.${shift} else Modifier)` : `.${shift}`);
    }
  }
  return links;
}

function nestedBoxLines(node, model, use, warnings, animated, provided, centered = false, stretched = false) {
  const equalRow = model.ir.staticRole === 'group' && node.axis === 'horizontal';
  const flowRow = !equalRow && node.wrap === true && node.axis === 'horizontal';
  const kind = equalRow ? 'WerewolfEqualRow' : flowRow ? 'FlowRow' : containerKind(node);
  if (flowRow) {
    use('androidx.compose.foundation.layout.Arrangement');
    use('androidx.compose.foundation.layout.ExperimentalLayoutApi');
    use('androidx.compose.foundation.layout.FlowRow');
    use('androidx.compose.ui.Alignment');
  } else {
    use(equalRow ? 'dev.werewolfui.runtime.WerewolfEqualRow' : `androidx.compose.foundation.layout.${kind}`);
  }
  const part = node.part;
  const chain = part ? modifierLines(model, use, animated, { pressed: false, hover: false, focus: false }, part, false) : [];
  if ((model.ir.staticRole === 'item' && model.ir.itemsBase === 'timeline' && part === 'body') || (model.ir.name === 'alert' && part === 'content')) {
    chain.push('.weight(1f)');
  }
  if (stretched && kind === 'Column' && node.align === 'start') {
    use('androidx.compose.foundation.layout.fillMaxWidth');
    if (!chain.includes('.fillMaxWidth()')) chain.push('.fillMaxWidth()');
  }
  if (model.step && model.field && part === 'stepButtons') {
    use('androidx.compose.foundation.layout.fillMaxHeight');
    if (!chain.includes('.fillMaxHeight()')) chain.push('.fillMaxHeight()');
  }
  if (equalRow || (kind === 'Row' && ((node.children ?? []).some((child) => child.kind === 'spacer') || (model.present && node.justify)))) {
    use('androidx.compose.foundation.layout.fillMaxWidth');
    if (!chain.includes('.fillMaxWidth()')) chain.push('.fillMaxWidth()');
  }
  if (model.ir.staticRole === 'item' && model.ir.props?.orientation && (node.when === 'orientation=horizontal' || node.when === 'orientation=vertical')) {
    use('androidx.compose.foundation.layout.fillMaxWidth');
    if (!chain.includes('.fillMaxWidth()')) chain.push('.fillMaxWidth()');
    if (node.when === 'orientation=vertical' && hasVerticalDivider(node, model)) {
      use('androidx.compose.foundation.layout.IntrinsicSize');
      use('androidx.compose.foundation.layout.height');
      chain.push('.height(IntrinsicSize.Min)');
    }
  }
  const fills = node.fills && model.ir.props?.[node.fills]?.type === 'boolean' ? node.fills : null;
  if (fills) {
    use('androidx.compose.foundation.layout.fillMaxWidth');
    if (!chain.includes('.fillMaxWidth()')) chain.push(`.then(if (${fills}) Modifier.fillMaxWidth() else Modifier)`);
  }
  if (node.accessibilityHidden === true) {
    use('androidx.compose.ui.semantics.clearAndSetSemantics');
    chain.push('.clearAndSetSemantics {}');
  }
  if (node.speak) {
    use('androidx.compose.ui.semantics.clearAndSetSemantics');
    use('androidx.compose.ui.semantics.contentDescription');
    chain.push(`.clearAndSetSemantics { contentDescription = listOf(${node.speak.join(', ')}).joinToString(" ") }`);
  }
  const lines = [`${kind}(`];
  if (chain.length > 0) {
    use('androidx.compose.ui.Modifier');
    lines.push(`${indent(1)}modifier = Modifier`);
    chain.forEach((item, index) => lines.push(`${indent(2)}${item}${index === chain.length - 1 ? ',' : ''}`));
  }
  if (flowRow) {
    const gapProperty = part && has(model, part, 'column-gap') ? 'column-gap' : 'gap';
    const gap = part && has(model, part, gapProperty) ? dpOrZero(model, part, gapProperty, use) : 't.spacingSm';
    const rowGap = part && gapProperty === 'gap' && has(model, part, 'gap') ? gap : 't.spacingXs';
    lines.push(`${indent(1)}horizontalArrangement = Arrangement.spacedBy(${gap}${node.justify === 'center' ? ', Alignment.CenterHorizontally' : ''}),`);
    lines.push(`${indent(1)}verticalArrangement = Arrangement.spacedBy(${rowGap}),`);
    lines.push(`${indent(1)}itemVerticalAlignment = ${crossAlignment(node.align, true)},`);
  } else if (!equalRow) {
    for (const line of arrangementArgs(model, node, use)) lines.push(`${indent(1)}${line}`);
  }
  lines.push(') {');
  const children = node.children ?? [];
  const firstText = children.findIndex((child) => child.kind === 'text');
  const colorPart = part && has(model, part, 'color') && provided?.part !== part;
  const textStylePart = part
    && (has(model, part, 'font-family') || has(model, part, 'font-size') || has(model, part, 'font-weight'))
    && !children.some((child) => child.kind === 'text' && child.part && has(model, child.part, 'font-size'))
    ? part
    : null;
  const styleFields = [];
  if (textStylePart) {
    use('androidx.compose.runtime.CompositionLocalProvider');
    use('dev.werewolfui.runtime.LocalWerewolfTextStyle');
    if (has(model, textStylePart, 'font-family')) {
      use('dev.werewolfui.runtime.LocalWerewolfFonts');
      use('dev.werewolfui.runtime.WerewolfFontRole');
      styleFields.push(`fontFamily = ${fontFamilyExpression(model, textStylePart)}`);
    }
    if (has(model, textStylePart, 'font-size')) styleFields.push(`fontSize = ${value(textStylePart, 'font-size')}`);
    if (has(model, textStylePart, 'font-weight')) {
      use('dev.werewolfui.runtime.werewolfFontWeight');
      styleFields.push(`fontWeight = ${fontWeightExpr(model, textStylePart)}`);
    }
  }
  const hasProvider = colorPart || styleFields.length > 0;
  if (hasProvider) {
    use('androidx.compose.runtime.CompositionLocalProvider');
    const entries = [];
    if (colorPart) {
      use('dev.werewolfui.runtime.LocalWerewolfContentColor');
      use('androidx.compose.ui.graphics.Color');
      entries.push(`LocalWerewolfContentColor provides ${parenthesizeElvis(paint(model, part, 'color'))}`);
    }
    if (styleFields.length > 0) {
      entries.push(`LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(${styleFields.join(', ')})`);
    }
    if (entries.length === 1) {
      lines.push(`${indent(1)}CompositionLocalProvider(${entries[0]}) {`);
    } else {
      lines.push(`${indent(1)}CompositionLocalProvider(`);
      for (const entry of entries) lines.push(`${indent(2)}${entry},`);
      lines.push(`${indent(1)}) {`);
    }
  }
  const boxCentered = centered || (Boolean(model.ir.staticRole === 'item' && model.ir.props?.orientation) && node.axis === 'vertical' && node.align === 'center');
  children.forEach((child, index) => {
    const leading = firstText > -1 && index < firstText;
    let inner = flushLines(children, index, () => childLines(child, model, use, warnings, animated, provided, leading, boxCentered, part, stretchesChildren(node)), use);
    const choiceControl = index === 0 && part === 'row' && children.length === 2 && children[1].part === 'text' && children[1].when === 'label' && has(model, 'label', 'font-size');
    if (choiceControl) {
      use('androidx.compose.foundation.layout.Box');
      use('dev.werewolfui.runtime.werewolfFirstLineSlot');
      use('dev.werewolfui.runtime.werewolfLineHeightFor');
      use('androidx.compose.ui.Modifier');
      inner = [
        `Box(modifier = Modifier.then(if (label != null) Modifier.werewolfFirstLineSlot(werewolfLineHeightFor(${value('label', 'font-size')}, t)) else Modifier)) {`,
        ...inner.map((line) => `${indent(1)}${line}`),
        '}',
      ];
    }
    const pad = hasProvider ? 2 : 1;
    for (const line of inner) lines.push(`${indent(pad)}${line}`);
  });
  if (hasProvider) lines.push(`${indent(1)}}`);
  lines.push('}');
  if (model.present?.layer === 'sheet' && part === 'header' && hasShowCloseButton(model)) {
    use('androidx.compose.foundation.layout.Arrangement');
    use('androidx.compose.foundation.layout.Row');
    use('androidx.compose.foundation.layout.fillMaxWidth');
    use('androidx.compose.ui.Alignment');
    use('androidx.compose.ui.Modifier');
    use('dev.werewolfui.runtime.WerewolfSheetCloseButton');
    const column = [...lines];
    column.splice(1, 0, `${indent(1)}modifier = Modifier.weight(1f),`);
    return [
      'Row(',
      `${indent(1)}modifier = Modifier.fillMaxWidth(),`,
      `${indent(1)}horizontalArrangement = Arrangement.spacedBy(${value('header', 'gap')}),`,
      `${indent(1)}verticalAlignment = Alignment.Top,`,
      ') {',
      ...column.map((line) => `${indent(1)}${line}`),
      `${indent(1)}if (showCloseButton) {`,
      `${indent(2)}WerewolfSheetCloseButton(onClick = { ${model.present.event}(false) })`,
      `${indent(1)}}`,
      '}',
    ];
  }
  if (fills && kind === 'Row' && model.ir.selectRole === 'group') return fillRowLines(model, node, use, chain, lines, fills);
  return lines;
}

// A group row that fills gives its items equal shares, with the row's own gap between them, so it is drawn by
// WerewolfEqualRow when the prop is on and stays a plain Row otherwise.
function fillRowLines(model, node, use, chain, rowLines, fills) {
  use('dev.werewolfui.runtime.WerewolfEqualRow');
  use('androidx.compose.ui.Alignment');
  const part = nodePart(model, node);
  const gapProperty = part && has(model, part, 'column-gap') ? 'column-gap' : 'gap';
  let gap = part && has(model, part, gapProperty) ? value(part, gapProperty) : null;
  if (gap && isNullable(model, part, gapProperty)) {
    use('androidx.compose.ui.unit.dp');
    gap = `(${gap} ?: 0.dp)`;
  }
  const filled = chain.map(item => item === `.then(if (${fills}) Modifier.fillMaxWidth() else Modifier)` ? '.fillMaxWidth()' : item);
  const plain = chain.filter(item => item !== `.then(if (${fills}) Modifier.fillMaxWidth() else Modifier)`);
  const open = rowLines.indexOf(') {');
  const body = rowLines.slice(open + 1, -1);
  const equal = ['WerewolfEqualRow('];
  use('androidx.compose.ui.Modifier');
  equal.push(`${indent(1)}modifier = Modifier`);
  filled.forEach((item, index) => equal.push(`${indent(2)}${item}${index === filled.length - 1 ? ',' : ''}`));
  if (gap) equal.push(`${indent(1)}spacing = ${gap},`);
  equal.push(`${indent(1)}verticalAlignment = ${crossAlignment(node.align, true)},`);
  equal.push(') {', ...body, '}');
  const row = [rowLines[0]];
  if (plain.length > 0) {
    row.push(`${indent(1)}modifier = Modifier`);
    plain.forEach((item, index) => row.push(`${indent(2)}${item}${index === plain.length - 1 ? ',' : ''}`));
  }
  const afterChain = rowLines.findIndex((line, index) => index > 0 && !line.startsWith(indent(2)) && line !== `${indent(1)}modifier = Modifier`);
  row.push(...rowLines.slice(afterChain));
  return [
    `if (${fills}) {`,
    ...equal.map(line => `${indent(1)}${line}`),
    '} else {',
    ...row.map(line => `${indent(1)}${line}`),
    '}',
  ];
}

function nestedBox(part, warnings) {
  warnings.add(`${part} nested box is not emitted yet`);
  return [];
}

function parameterLines(model, use, omit = new Set(), nullableOverrides = new Set()) {
  const required = [];
  const optional = [];
  const slots = [];
  let trailing = null;
  const props = model.ir.props ?? {};
  if (!props.disabled && model.states.has('disabled')) optional.push({ name: 'enabled', line: 'enabled: Boolean = true' });
  for (const [prop, definition] of Object.entries(props)) {
    if (omit.has(prop)) continue;
    const mapped = kotlinProp(prop);
    if (model.iconOnlyInit && (prop === 'iconOnly' || prop === 'accessibilityLabel')) {
      const line = prop === 'iconOnly' ? 'iconOnly: Boolean' : 'accessibilityLabel: String';
      required.push({ name: prop, function: false, line });
      continue;
    }
    if (definition.type === 'function') {
      const params = (definition.params ?? []).map((param) => kotlinParamType(param.type));
      const signature = params.length === 0 ? '() -> Unit' : `(${params.join(', ')}) -> Unit`;
      const conditionalAction = model.ir.staticRole === 'item' && model.ir.a11y?.native?.action?.event === prop;
      if (conditionalAction) {
        optional.push({ name: mapped, line: `${mapped}: (${signature})? = null` });
        continue;
      }
      const primary = prop === 'onPress' || prop === 'onValueChange' || mapped === 'onClick';
      const line = `${mapped}: ${signature}${primary ? '' : ' = {}'}`;
      if (primary) required.push({ name: mapped, function: true, line });
      else optional.push({ name: mapped, line });
      continue;
    }
    // The group's selection can be a string or a list (multiple), so the spec types it `node`; one item always
    // carries one string, which is what the group compares it with (the Swift emitter does the same).
    if (model.ir.selectRole === 'item' && prop === selectOf(model.ir)?.itemProp && definition.type !== 'string') {
      required.push({ name: prop, function: false, line: `${prop}: String` });
      continue;
    }
    if (definition.type === 'node') {
      use('androidx.compose.runtime.Composable');
      if (definition.required) trailing = { name: prop, line: `${prop}: @Composable () -> Unit`, fromProp: true };
      else slots.push({ name: prop, line: `${prop}: (@Composable () -> Unit)? = null` });
      continue;
    }
    if (prop === 'disabled' || mapped?.parameter === 'enabled') {
      optional.push({ name: 'enabled', line: `enabled: Boolean = ${definition.default === true ? 'false' : 'true'}` });
      continue;
    }
    if (definition.type === 'enum') {
      const type = enumTypeName(model, prop);
      if (nullableOverrides.has(prop)) {
        optional.push({ name: prop, line: `${prop}: ${type}? = null` });
      } else {
        const fallback = definition.default ?? definition.values[0];
        optional.push({ name: prop, line: `${prop}: ${type} = ${type}.${kotlinEnumCase(String(fallback))}` });
      }
      continue;
    }
    if (definition.type === 'boolean') {
      optional.push({ name: prop, line: `${prop}: Boolean = ${definition.default === true ? 'true' : 'false'}` });
      continue;
    }
    if (definition.type === 'number') {
      if (model.progress?.value === prop || model.step?.max === prop || (model.step?.min === prop && definition.default === undefined)) optional.push({ name: prop, line: `${prop}: Float? = null` });
      else optional.push({ name: prop, line: `${prop}: Float = ${Number(definition.default ?? 0)}f` });
      continue;
    }
    if (definition.type === 'string') {
      if (definition.default === undefined && prop !== 'loadingText') required.push({ name: prop, function: false, line: `${prop}: String` });
      else {
        const defaultValue = definition.default ? localizedString(String(definition.default), use) : '""';
        optional.push({ name: prop, line: `${prop}: String = ${defaultValue}` });
      }
    }
  }
  for (const [slot, definition] of Object.entries(model.ir.slots ?? {}).sort(([left], [right]) => (left < right ? -1 : 1))) {
    if (props[slot] || !model.usedSlots.has(slot)) continue;
    use('androidx.compose.runtime.Composable');
    if (definition?.required === true) {
      if (trailing?.fromProp) {
        slots.push({ name: trailing.name, line: trailing.line });
        trailing = { name: slot, line: `${slot}: @Composable () -> Unit` };
      } else if (!trailing) trailing = { name: slot, line: `${slot}: @Composable () -> Unit` };
      else slots.push({ name: slot, line: `${slot}: @Composable () -> Unit` });
    } else {
      slots.push({ name: slot, line: `${slot}: (@Composable () -> Unit)? = null` });
    }
  }
  const byName = (left, right) => left.name.localeCompare(right.name);
  const requiredRank = (item) => {
    if (item.function) return 0;
    if (item.name === 'iconOnly') return 1;
    if (item.name === 'accessibilityLabel') return 2;
    return 3;
  };
  required.sort((left, right) => requiredRank(left) - requiredRank(right) || byName(left, right));
  optional.sort(byName);
  slots.sort(byName);
  const lines = [
    ...required.map((item) => item.line),
    'modifier: Modifier = Modifier',
    ...optional.map((item) => item.line),
    ...slots.map((item) => item.line),
    ...(trailing ? [trailing.line] : []),
  ];
  return lines.map((line) => `${line},`);
}

function enumLines(model) {
  const lines = [];
  const enums = Object.entries(model.ir.props ?? {}).filter(([, definition]) => definition.type === 'enum');
  enums.sort(([left], [right]) => left.localeCompare(right));
  for (const [prop, definition] of enums) {
    if (enumTypeName(model, prop).startsWith('WerewolfOverlay')) continue;
    if (model.ir.staticRole === 'item' && (model.ir.itemsInherited ?? []).includes(prop)) continue;
    if (lines.length > 0) lines.push('');
    lines.push(`enum class ${enumTypeName(model, prop)} {`);
    const hasCompanion = joinsButtonGroup(model) && (prop === 'size' || prop === 'variant');
    definition.values.forEach((enumValue, index) => {
      const terminator = hasCompanion && index === definition.values.length - 1 ? ';' : ',';
      lines.push(`${indent(1)}${kotlinEnumCase(enumValue)}${terminator}`);
    });
    if (hasCompanion) {
      const groupType = prop === 'size' ? 'WerewolfGroupButtonSize' : 'WerewolfGroupButtonVariant';
      const cases = prop === 'size' ? ['Sm', 'Md', 'Lg', 'Xl'] : ['Secondary', 'Solid', 'Soft', 'Ghost', 'Destructive', 'DestructiveSoft'];
      lines.push('');
      lines.push(`${indent(1)}companion object {`);
      lines.push(`${indent(2)}internal fun fromGroup(value: ${groupType}): ${enumTypeName(model, prop)} = when (value) {`);
      for (const c of cases) {
        lines.push(`${indent(3)}${groupType}.${c} -> ${c}`);
      }
      lines.push(`${indent(2)}}`);
      lines.push(`${indent(1)}}`);
    }
    lines.push('}');
  }
  return lines;
}

function nodePart(model, node) {
  if (node?.part) return node.part;
  if (node && node === model.ir.structure?.root) {
    if (node.axis === 'overlay' && node.children?.[0]?.slides) return null;
    return 'root';
  }
  return null;
}

function arrangementArgs(model, root, use) {
  const kind = containerKind(root);
  const part = nodePart(model, root);
  const gapProperty = kind === 'Row' && part && has(model, part, 'column-gap') ? 'column-gap' : 'gap';
  let gap = part && has(model, part, gapProperty) ? value(part, gapProperty) : null;
  if (gap && isNullable(model, part, gapProperty)) {
    use('androidx.compose.ui.unit.dp');
    gap = `(${gap} ?: 0.dp)`;
  }
  if (kind === 'Box') {
    use('androidx.compose.ui.Alignment');
    return [`contentAlignment = ${boxAlignment(root, model)},`];
  }
  use('androidx.compose.foundation.layout.Arrangement');
  use('androidx.compose.ui.Alignment');
  const horizontal = kind === 'Row';
  const startAligned = model.ir.name === 'card' || model.ir.name === 'data-trend' || model.ir.name === 'metadata' || Boolean(model.ir.itemsRole) || Boolean(model.ir.staticRole);
  const mainAlign = model.present?.layer === 'sheet' && !horizontal && root.justify === undefined
    ? 'Alignment.Top'
    : startAligned && root.justify === undefined
      ? (horizontal ? 'Alignment.Start' : 'Alignment.Top')
      : groupAlignment(root.justify, horizontal);
  if (gap && model.step && model.field && horizontal && root === model.ir.structure?.root) gap = `(if (showStepButtons && !readOnly) 0.dp else ${gap})`;
  const arrangement = gap
    ? `Arrangement.spacedBy(${gap}, ${mainAlign})`
    : arrangementOf(root.justify, horizontal);
  const alignment = model.ir.name === 'toast' && horizontal && root === model.ir.structure?.root
    ? 'if (description != null) Alignment.Top else Alignment.CenterVertically'
    : model.present?.layer === 'dialog' && !horizontal && root.align === 'stretch'
      ? 'Alignment.Start'
      : crossAlignment(root.align, horizontal);
  if (horizontal) return [`horizontalArrangement = ${arrangement},`, `verticalAlignment = ${alignment},`];
  return [`verticalArrangement = ${arrangement},`, `horizontalAlignment = ${alignment},`];
}

function whenTest(when, model) {
  const { name: prop, expected, negated } = whenParts(when);
  const definition = model.ir.props?.[prop] ?? {};
  const mapped = kotlinProp(prop);
  const parameter = model.ir.itemsRole === 'item' && prop === 'leading' ? 'markedLeading' : (mapped?.parameter ?? (typeof mapped === 'string' ? mapped : prop));
  if (negated) {
    if (definition.type === 'node') return `${parameter} == null`;
    if (definition.type === 'string') return `${parameter}.isEmpty()`;
    if (definition.type === 'boolean') return `!${parameter}`;
    throw new Error(`${model.ir.name}: when ${when} is not supported on a ${definition.type} prop.`);
  }
  if (expected === undefined) {
    if (definition.type === 'node') return `${parameter} != null`;
    if (definition.type === 'string') return `${parameter}.isNotEmpty()`;
    if (prop === 'disabled') return '!enabled';
    if (model.triState && prop === model.toggle.prop) return `${parameter} && !indeterminate`;
    return parameter;
  }
  if (definition.type === 'boolean') return `${parameter} == ${expected}`;
  if (definition.type === 'enum') return `${parameter} == ${enumTypeName(model, prop)}.${kotlinEnumCase(expected)}`;
  return `${parameter} == ${JSON.stringify(expected)}`;
}

function providedColor(model) {
  if (model.ir.structure?.root?.kind === 'spinner') return null;
  const part = nodePart(model, model.ir.structure?.root) ?? 'root';
  const onStructure = model.groups.find((group) => group.part === part && group.property === 'color');
  if (onStructure) return onStructure;
  if (part !== 'root') return null;
  return model.groups.find((group) => group.property === 'color') ?? null;
}

function hasInsetLayer(model, part, property) {
  return (model.ir.combinations ?? []).some((combination) => combination.bindings.some((binding) => binding.part === part && binding.property === property && JSON.stringify(binding.value).includes('inset')));
}

function has(model, part, property) {
  return model.groups.some((group) => group.part === part && group.property === property);
}

function parenthesizeElvis(value) {
  return value.includes('?:') ? `(${value})` : value;
}

function paint(model, part, property, animated = new Map()) {
  const animatedName = animated.get(`${part}\u0000${property}`);
  if (animatedName) return animatedName;
  const raw = value(part, property);
  const group = model.groups.find((candidate) => candidate.part === part && candidate.property === property);
  if (!group || !treeHasNull(groupTree(model, group))) return raw;
  return `${raw} ?: Color.Transparent`;
}

function circleParts(model) {
  const names = new Set();
  const visit = (node) => {
    if (!node) return;
    if (node.kind === 'shape' && node.shape === 'circle' && node.part) names.add(node.part);
    for (const child of node.children ?? []) visit(child);
  };
  visit(model.ir.structure?.root);
  return names;
}

function contentIsOptional(model, slot) {
  const content = model.ir.slots?.[slot];
  if (content) return content.required !== true;
  const prop = model.ir.props?.[slot];
  return prop?.type === 'node' && prop.required !== true;
}

function codesFor(model, part, property) {
  const group = model.groups.find((candidate) => candidate.part === part && candidate.property === property);
  return group ? [...group.entries.values()] : [];
}

function value(part, property) {
  return `${camel(part)}${pascal(property)}`;
}

function scaleAnimationLines(model, use, duration, easing) {
  use('androidx.compose.runtime.getValue');
  use('androidx.compose.animation.core.snap');
  use('androidx.compose.animation.core.animateFloatAsState');
  const source = model.groups.find((group) => group.property === 'scale' && model.emitted.has(group.part));
  const scaleName = value(source.part, 'scale');
  const spec = duration ? `if (reduced) snap() else tween(durationMillis = ${duration}, easing = ${easing}.toCubicBezierEasing())` : 'snap()';
  return [
    'val scale by animateFloatAsState(',
    `${indent(1)}targetValue = if (reduced || ${scaleName} == null) 1f else ${scaleName},`,
    `${indent(1)}animationSpec = ${spec},`,
    `${indent(1)}label = "scale",`,
    ')',
  ];
}

function caseLabel(model, axis, axisValue) {
  const prop = model.ir.props?.[axis];
  if (prop?.type === 'boolean') return axisValue === 'true' || axisValue === true ? 'true' : 'false';
  return `${enumTypeName(model, axis)}.${kotlinEnumCase(String(axisValue))}`;
}

function axisNames(model) {
  const names = new Set();
  for (const combination of model.ir.combinations) {
    for (const key of Object.keys(combination)) {
      if (key !== 'state' && key !== 'bindings') names.add(key);
    }
  }
  return [...names].sort();
}

function atomCondition(atom, ir) {
  if (atom === 'invalid' && ir.behavior?.step && ir.stepRole === 'group' && hasKind(ir.structure?.root, 'field')) return 'effectiveInvalid';
  if (atom === 'pressed' && ir.props?.pressed?.type === 'boolean') return 'pressedNow';
  if (atom === 'disabled' && ir.selectRole === 'item') return '!isEnabled';
  if (STATE_CONDITIONS[atom]) return STATE_CONDITIONS[atom];
  const name = ident(atom);
  const prop = ir.props?.[name] ?? ir.props?.[atom];
  if (prop?.type !== 'boolean') throw new Error(`${ir.name}: state ${atom} needs a boolean prop named ${name}.`);
  return prop === ir.props?.[atom] && atom.includes('-') ? name : (ir.props?.[name] ? name : ident(atom));
}

function stateRank(state) {
  const atoms = state.split('+');
  const weight = Math.min(...atoms.map((atom) => STATE_WEIGHT[atom] ?? 4));
  const tier = atoms.includes('disabled') ? 0 : atoms.includes('invalid') ? 1 : 2;
  return [tier, -atoms.length, weight, state];
}

function compareStates(left, right) {
  const a = stateRank(left);
  const b = stateRank(right);
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || (a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : 0);
}

function sizeCall(property, name, use) {
  const calls = {
    height: ['androidx.compose.foundation.layout.height', `height(${name})`],
    width: ['androidx.compose.foundation.layout.width', `width(${name})`],
    'min-height': ['androidx.compose.foundation.layout.heightIn', `heightIn(min = ${name})`],
    'min-width': ['androidx.compose.foundation.layout.widthIn', `widthIn(min = ${name})`],
  };
  const call = calls[property];
  if (!call) return null;
  use(call[0]);
  return call[1];
}

// A token that is null in some variant or state means "not set": no padding, and no size constraint.
// Compose takes a non-null Dp in both places, so the null case is spelled out instead of passed through.
function dpOrZero(model, part, property, use) {
  if (!isNullable(model, part, property)) return value(part, property);
  use('androidx.compose.ui.unit.dp');
  return `${value(part, property)} ?: 0.dp`;
}

function sizeLink(model, part, property, use, { minHeight = false } = {}) {
  const call = sizeCall(minHeight && property === 'height' ? 'min-height' : property, value(part, property), use);
  if (!isNullable(model, part, property)) return `.${call}`;
  use('androidx.compose.ui.Modifier');
  return `.then(if (${value(part, property)} != null) Modifier.${call} else Modifier)`;
}

function paddingCall(property, name) {
  if (property === 'padding') return `padding(${name})`;
  if (property === 'padding-inline') return `padding(start = ${name}, end = ${name})`;
  if (property === 'padding-block') return `padding(top = ${name}, bottom = ${name})`;
  if (property === 'padding-top') return `padding(top = ${name})`;
  if (property === 'padding-bottom' || property === 'margin-bottom') return `padding(bottom = ${name})`;
  return `padding(${name})`;
}

function typeImport(type, use) {
  if (type.includes('Color')) use('androidx.compose.ui.graphics.Color');
  if (type.includes('Dp')) use('androidx.compose.ui.unit.Dp');
  if (type.includes('TextUnit')) use('androidx.compose.ui.unit.TextUnit');
  if (type.includes('WerewolfEasing')) use('dev.werewolfui.tokens.WerewolfEasing');
  if (type.includes('WerewolfShadowLayer')) use('dev.werewolfui.tokens.WerewolfShadowLayer');
}

function noteExpr(expr, use) {
  if (typeof expr !== 'string') return;
  if (expr.includes('werewolfCornerShape')) use('dev.werewolfui.runtime.werewolfCornerShape');
  if (expr.includes('CircleShape')) use('androidx.compose.foundation.shape.CircleShape');
  if (expr.includes('Color.')) use('androidx.compose.ui.graphics.Color');
  if (expr.includes('LocalDensity.current')) use('androidx.compose.ui.platform.LocalDensity');
}

function containerKind(node) {
  if (node.axis === 'horizontal') return 'Row';
  if (node.axis === 'vertical') return 'Column';
  return 'Box';
}

function arrangementOf(justify, horizontal) {
  if (justify === 'center') return 'Arrangement.Center';
  if (justify === 'end') return 'Arrangement.End';
  if (justify === 'between') return 'Arrangement.SpaceBetween';
  return horizontal ? 'Arrangement.Start' : 'Arrangement.Top';
}

function groupAlignment(justify, horizontal) {
  if (justify === 'end') return horizontal ? 'Alignment.End' : 'Alignment.Bottom';
  if (justify === 'start') return horizontal ? 'Alignment.Start' : 'Alignment.Top';
  return horizontal ? 'Alignment.CenterHorizontally' : 'Alignment.CenterVertically';
}

function crossAlignment(align, horizontal) {
  if (horizontal) {
    if (align === 'start') return 'Alignment.Top';
    if (align === 'end') return 'Alignment.Bottom';
    return 'Alignment.CenterVertically';
  }
  if (align === 'start') return 'Alignment.Start';
  if (align === 'end') return 'Alignment.End';
  return 'Alignment.CenterHorizontally';
}

function clipsContent(model, part) {
  const root = model.ir.structure?.root;
  if (model.ir.itemsRole === 'group' || model.ir.name === 'code-block') return root?.kind === 'box' && has(model, part, 'border-radius') && has(model, part, 'background-color');
  if (model.step) return has(model, part, 'border-radius');
  return root?.kind === 'box' && root.axis === 'overlay' && (root.children ?? []).some((child) => child.kind === 'slot') && has(model, part, 'border-radius');
}

function boxAlignment(node, model) {
  if (node.axis === 'overlay' && node.align === 'end') return 'Alignment.BottomCenter';
  if (model && offsetInside(node, model)) return 'Alignment.CenterStart';
  if ((node.align ?? 'center') === 'center' && (node.justify ?? 'center') === 'center') return 'Alignment.Center';
  return 'Alignment.TopStart';
}

function offsetInside(node, model) {
  if (!node) return false;
  if (node.part && has(model, node.part, 'offset-inline-start')) return true;
  return (node.children ?? []).some((child) => offsetInside(child, model));
}

function walkKinds(node, part, warnings) {
  if (!node) return;
  const name = node.part ?? part;
  if (node.kind && !SUPPORTED_KINDS.has(node.kind)) warnings.add(`${name} kind ${node.kind} is not emitted yet`);
  for (const child of node.children ?? []) walkKinds(child, child.part ?? child.slot ?? name, warnings);
}

function enumTypeName(model, prop) {
  if (prop === 'keyboard') return 'WerewolfKeyboard';
  if (prop === 'contentType') return 'WerewolfContentType';
  if (prop === 'returnKey') return 'WerewolfReturnKey';
  if (model.present?.layer === 'popover' && prop === 'side') return 'WerewolfOverlaySide';
  if (model.present?.layer === 'popover' && prop === 'align') return 'WerewolfOverlayAlign';
  const inherited = (model.ir.selectRole === 'item' && (model.ir.selectInherited ?? []).includes(prop))
    || ((model.ir.itemsRole === 'item' || model.ir.staticRole === 'item') && (model.ir.itemsInherited ?? []).includes(prop));
  const owner = model.enumType ?? (inherited ? publicType(model.ir.selectBase ?? model.ir.itemsBase) : model.typeName);
  return `${owner}${pascal(prop)}`;
}

function kotlinParamType(type) {
  if (type === 'boolean') return 'Boolean';
  if (type === 'string') return 'String';
  if (type === 'number') return 'Float';
  return 'Unit';
}

function pascal(text) {
  return String(text).replace(/(^|-)([a-z0-9])/g, (_, __, character) => character.toUpperCase());
}

function camel(text) {
  return pascal(text).replace(/^[A-Z]/, (character) => character.toLowerCase());
}

function ident(text) {
  return text.replace(/-([a-z])/g, (_, character) => character.toUpperCase());
}

function checklistToken(ir, part, property, state = 'default') {
  const row = ir.combinations.find((entry) => entry.state === state);
  const binding = row?.bindings.findLast((entry) => entry.part === part && entry.property === property);
  if (!binding) throw new Error(`${ir.name}: missing ${state} binding ${part}.${property}`);
  return tokenReference(binding.token, 'kotlin');
}

function emitChecklist(ir, version) {
  const imports = new Set([
    'androidx.compose.animation.animateColorAsState',
    'androidx.compose.animation.core.snap',
    'androidx.compose.animation.core.tween',
    'androidx.compose.foundation.Image',
    'androidx.compose.foundation.background',
    'androidx.compose.foundation.layout.Arrangement',
    'androidx.compose.foundation.layout.Box',
    'androidx.compose.foundation.layout.Column',
    'androidx.compose.foundation.layout.ColumnScope',
    'androidx.compose.foundation.layout.Row',
    'androidx.compose.foundation.layout.fillMaxWidth',
    'androidx.compose.foundation.layout.height',
    'androidx.compose.foundation.layout.padding',
    'androidx.compose.foundation.selection.toggleable',
    'androidx.compose.foundation.text.BasicText',
    'androidx.compose.runtime.Composable',
    'androidx.compose.runtime.CompositionLocalProvider',
    'androidx.compose.runtime.getValue',
    'androidx.compose.runtime.staticCompositionLocalOf',
    'androidx.compose.ui.Alignment',
    'androidx.compose.ui.Modifier',
    'androidx.compose.ui.graphics.Color',
    'androidx.compose.ui.graphics.ColorFilter',
    'androidx.compose.ui.semantics.CollectionInfo',
    'androidx.compose.ui.semantics.Role',
    'androidx.compose.ui.semantics.clearAndSetSemantics',
    'androidx.compose.ui.semantics.collectionInfo',
    'androidx.compose.ui.semantics.heading',
    'androidx.compose.ui.semantics.semantics',
    'androidx.compose.ui.semantics.stateDescription',
    'androidx.compose.ui.text.TextStyle',
    'androidx.compose.ui.unit.dp',
    'dev.werewolfui.runtime.LocalWerewolf',
    'dev.werewolfui.runtime.LocalWerewolfContentColor',
    'dev.werewolfui.runtime.LocalWerewolfFonts',
    'dev.werewolfui.runtime.WerewolfTightColumn',
    'dev.werewolfui.runtime.werewolfFirstLineSlot',
    'dev.werewolfui.runtime.werewolfLineHeightFor',
    'dev.werewolfui.runtime.werewolfLineHeightSp',
    'androidx.compose.ui.text.style.LineHeightStyle',
    'dev.werewolfui.runtime.werewolfIconMdSize',
    'dev.werewolfui.runtime.LocalWerewolfIcons',
    'dev.werewolfui.runtime.LocalWerewolfStrings',
    'dev.werewolfui.runtime.LocalWerewolfTextStyle',
    'dev.werewolfui.runtime.WerewolfFontRole',
    'dev.werewolfui.runtime.WerewolfText',
    'dev.werewolfui.runtime.rememberReduceMotion',
    'dev.werewolfui.runtime.toCubicBezierEasing',
    'dev.werewolfui.runtime.werewolfFontWeight',
  ]);
  const rootFontFamily = checklistToken(ir, 'root', 'font-family');
  const rootGap = checklistToken(ir, 'root', 'gap');
  const headerGap = checklistToken(ir, 'header', 'gap');
  const titleFontSize = checklistToken(ir, 'title', 'font-size');
  const titleFontWeight = checklistToken(ir, 'title', 'font-weight');
  const titleColor = checklistToken(ir, 'title', 'color');
  const descriptionFontSize = checklistToken(ir, 'description', 'font-size');
  const descriptionColor = checklistToken(ir, 'description', 'color');
  const itemGap = checklistToken(ir, 'item', 'gap');
  const itemPaddingBlock = checklistToken(ir, 'item', 'padding-block');
  const itemBorderWidth = checklistToken(ir, 'item', 'border-top-width');
  const itemBorderColor = checklistToken(ir, 'item', 'border-color');
  const iconColor = checklistToken(ir, 'icon', 'color');
  const iconCompletedColor = checklistToken(ir, 'icon', 'color', 'completed');
  const labelFontSize = checklistToken(ir, 'label', 'font-size');
  const labelFontWeight = checklistToken(ir, 'label', 'font-weight');
  const labelColor = checklistToken(ir, 'label', 'color');
  const labelCompletedColor = checklistToken(ir, 'label', 'color', 'completed');
  const labelDuration = checklistToken(ir, 'label', 'transition-duration');
  const labelEasing = checklistToken(ir, 'label', 'transition-timing-function');
  const itemDescFontSize = checklistToken(ir, 'itemDescription', 'font-size');
  const itemDescColor = checklistToken(ir, 'itemDescription', 'color');

  const body = [
    'internal class WerewolfChecklistInherited(',
    `${indent(1)}val readOnly: Boolean,`,
    ')',
    '',
    'internal val LocalWerewolfChecklistInherited = staticCompositionLocalOf { WerewolfChecklistInherited(false) }',
    '',
    '@Composable',
    'fun WerewolfChecklist(',
    `${indent(1)}title: @Composable () -> Unit,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}description: String = "",`,
    `${indent(1)}showProgress: Boolean = true,`,
    `${indent(1)}progressLabel: String = "",`,
    `${indent(1)}completedCount: Int = 0,`,
    `${indent(1)}totalCount: Int = 0,`,
    `${indent(1)}readOnly: Boolean = false,`,
    `${indent(1)}items: @Composable ColumnScope.() -> Unit,`,
    ') {',
    `${indent(1)}val t = LocalWerewolf.current`,
    `${indent(1)}val fonts = LocalWerewolfFonts.current`,
    `${indent(1)}// werewolf:property=root.font-family`,
    `${indent(1)}val rootFontFamily = ${rootFontFamily}`,
    `${indent(1)}// werewolf:property=root.gap`,
    `${indent(1)}val rootGap = ${rootGap}`,
    `${indent(1)}// werewolf:property=header.gap`,
    `${indent(1)}val headerGap = ${headerGap}`,
    `${indent(1)}// werewolf:property=title.color`,
    `${indent(1)}val titleColor = ${titleColor}`,
    `${indent(1)}// werewolf:property=title.font-size`,
    `${indent(1)}val titleFontSize = ${titleFontSize}`,
    `${indent(1)}// werewolf:property=title.font-weight`,
    `${indent(1)}val titleFontWeight = ${titleFontWeight}`,
    `${indent(1)}// werewolf:property=description.color`,
    `${indent(1)}val descriptionColor = ${descriptionColor}`,
    `${indent(1)}// werewolf:property=description.font-size`,
    `${indent(1)}val descriptionFontSize = ${descriptionFontSize}`,
    `${indent(1)}val titleStyle = LocalWerewolfTextStyle.current.merge(`,
    `${indent(2)}TextStyle(`,
    `${indent(3)}color = titleColor,`,
    `${indent(3)}fontFamily = fonts.resolve(WerewolfFontRole.Sans),`,
    `${indent(3)}fontSize = titleFontSize,`,
    `${indent(3)}fontWeight = werewolfFontWeight(titleFontWeight),`,
    `${indent(2)})`,
    `${indent(1)})`,
    `${indent(1)}val descriptionStyle = LocalWerewolfTextStyle.current.merge(`,
    `${indent(2)}TextStyle(`,
    `${indent(3)}color = descriptionColor,`,
    `${indent(3)}fontFamily = fonts.resolve(WerewolfFontRole.Sans),`,
    `${indent(3)}fontSize = descriptionFontSize,`,
    `${indent(2)})`,
    `${indent(1)})`,
    `${indent(1)}val rootTextStyle = LocalWerewolfTextStyle.current.copy(fontFamily = fonts.resolve(WerewolfFontRole.Sans))`,
    `${indent(1)}CompositionLocalProvider(`,
    `${indent(2)}LocalWerewolfChecklistInherited provides WerewolfChecklistInherited(readOnly = readOnly),`,
    `${indent(2)}LocalWerewolfTextStyle provides rootTextStyle,`,
    `${indent(1)}) {`,
    `${indent(2)}Column(`,
    `${indent(3)}modifier = modifier.fillMaxWidth(),`,
    `${indent(3)}verticalArrangement = Arrangement.spacedBy(rootGap),`,
    `${indent(2)}) {`,
    `${indent(3)}Column(`,
    `${indent(4)}modifier = Modifier.fillMaxWidth(),`,
    `${indent(4)}verticalArrangement = Arrangement.spacedBy(headerGap),`,
    `${indent(3)}) {`,
    `${indent(4)}WerewolfTightColumn {`,
    `${indent(5)}Box(modifier = Modifier.semantics { heading() }) {`,
    `${indent(6)}CompositionLocalProvider(`,
    `${indent(7)}LocalWerewolfTextStyle provides titleStyle,`,
    `${indent(7)}LocalWerewolfContentColor provides titleColor,`,
    `${indent(6)}) {`,
    `${indent(7)}title()`,
    `${indent(6)}}`,
    `${indent(5)}}`,
    `${indent(5)}if (description.isNotEmpty()) {`,
    `${indent(6)}BasicText(text = description, style = descriptionStyle)`,
    `${indent(5)}}`,
    `${indent(4)}}`,
    `${indent(4)}if (showProgress && totalCount > 0) {`,
    `${indent(5)}WerewolfProgress(`,
    `${indent(6)}max = totalCount.toFloat(),`,
    `${indent(6)}size = WerewolfProgressSize.Sm,`,
    `${indent(6)}value = completedCount.toFloat(),`,
    `${indent(6)}label = { WerewolfText(if (progressLabel.isNotEmpty()) progressLabel else "$completedCount/$totalCount") },`,
    `${indent(5)})`,
    `${indent(4)}}`,
    `${indent(3)}}`,
    `${indent(3)}Column(`,
    `${indent(4)}modifier = Modifier.fillMaxWidth().semantics { collectionInfo = CollectionInfo(rowCount = -1, columnCount = 1) },`,
    `${indent(3)}) {`,
    `${indent(4)}items()`,
    `${indent(3)}}`,
    `${indent(2)}}`,
    `${indent(1)}}`,
    '}',
    '',
    '@Composable',
    'fun WerewolfChecklistItem(',
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}first: Boolean = false,`,
    `${indent(1)}last: Boolean = false,`,
    `${indent(1)}checked: Boolean = false,`,
    `${indent(1)}onCheckedChange: ((Boolean) -> Unit)? = null,`,
    `${indent(1)}enabled: Boolean = true,`,
    `${indent(1)}itemDescription: String = "",`,
    `${indent(1)}statusLabel: String = "",`,
    `${indent(1)}action: (@Composable () -> Unit)? = null,`,
    `${indent(1)}label: @Composable () -> Unit,`,
    ') {',
    `${indent(1)}val t = LocalWerewolf.current`,
    `${indent(1)}val fonts = LocalWerewolfFonts.current`,
    `${indent(1)}val reduced = rememberReduceMotion()`,
    `${indent(1)}val readOnly = LocalWerewolfChecklistInherited.current.readOnly`,
    `${indent(1)}// werewolf:property=item.gap`,
    `${indent(1)}val itemGap = ${itemGap}`,
    `${indent(1)}// werewolf:property=item.padding-block`,
    `${indent(1)}val itemPaddingBlock = ${itemPaddingBlock}`,
    `${indent(1)}// werewolf:property=item.border-top-width`,
    `${indent(1)}val itemBorderTopWidth = ${itemBorderWidth}`,
    `${indent(1)}// werewolf:property=item.border-color`,
    `${indent(1)}val itemBorderColor = ${itemBorderColor}`,
    `${indent(1)}// werewolf:property=icon.color`,
    `${indent(1)}val iconColor: Color = run {`,
    `${indent(2)}// werewolf:state=completed`,
    `${indent(2)}if (checked) {`,
    `${indent(3)}return@run ${iconCompletedColor}`,
    `${indent(2)}}`,
    `${indent(2)}// werewolf:state=default`,
    `${indent(2)}${iconColor}`,
    `${indent(1)}}`,
    `${indent(1)}// werewolf:property=label.color`,
    `${indent(1)}val targetLabelColor: Color = run {`,
    `${indent(2)}// werewolf:state=completed`,
    `${indent(2)}if (checked) {`,
    `${indent(3)}return@run ${labelCompletedColor}`,
    `${indent(2)}}`,
    `${indent(2)}// werewolf:state=default`,
    `${indent(2)}${labelColor}`,
    `${indent(1)}}`,
    `${indent(1)}// werewolf:property=label.transition-duration`,
    `${indent(1)}val labelTransitionDuration = ${labelDuration}Ms`,
    `${indent(1)}// werewolf:property=label.transition-timing-function`,
    `${indent(1)}val labelTransitionTimingFunction = ${labelEasing}`,
    `${indent(1)}// werewolf:property=label.font-size`,
    `${indent(1)}val labelFontSize = ${labelFontSize}`,
    `${indent(1)}// werewolf:property=label.font-weight`,
    `${indent(1)}val labelFontWeight = ${labelFontWeight}`,
    `${indent(1)}// werewolf:property=itemDescription.color`,
    `${indent(1)}val itemDescriptionColor = ${itemDescColor}`,
    `${indent(1)}// werewolf:property=itemDescription.font-size`,
    `${indent(1)}val itemDescriptionFontSize = ${itemDescFontSize}`,
    `${indent(1)}val animatedLabelColor by animateColorAsState(`,
    `${indent(2)}targetValue = targetLabelColor,`,
    `${indent(2)}animationSpec = if (reduced) snap() else tween(durationMillis = labelTransitionDuration, easing = labelTransitionTimingFunction.toCubicBezierEasing()),`,
    `${indent(2)}label = "checklist-label-color",`,
    `${indent(1)})`,
    `${indent(1)}val labelStyle = LocalWerewolfTextStyle.current.merge(`,
    `${indent(2)}TextStyle(`,
    `${indent(3)}color = animatedLabelColor,`,
    `${indent(3)}fontFamily = fonts.resolve(WerewolfFontRole.Sans),`,
    `${indent(3)}fontSize = labelFontSize,`,
    `${indent(3)}lineHeight = werewolfLineHeightSp(labelFontSize, t),`,
    `${indent(3)}lineHeightStyle = LineHeightStyle(alignment = LineHeightStyle.Alignment.Center, trim = LineHeightStyle.Trim.None),`,
    `${indent(3)}fontWeight = werewolfFontWeight(labelFontWeight),`,
    `${indent(2)})`,
    `${indent(1)})`,
    `${indent(1)}val descriptionStyle = LocalWerewolfTextStyle.current.merge(`,
    `${indent(2)}TextStyle(`,
    `${indent(3)}color = itemDescriptionColor,`,
    `${indent(3)}fontFamily = fonts.resolve(WerewolfFontRole.Sans),`,
    `${indent(3)}fontSize = itemDescriptionFontSize,`,
    `${indent(2)})`,
    `${indent(1)})`,
    `${indent(1)}val strings = LocalWerewolfStrings.current`,
    `${indent(1)}val statusWord = if (statusLabel.isNotEmpty()) statusLabel else if (checked) strings.done else strings.notDone`,
    `${indent(1)}Column(modifier = modifier.fillMaxWidth()) {`,
    `${indent(2)}if (!first) {`,
    `${indent(3)}Box(`,
    `${indent(4)}modifier = Modifier`,
    `${indent(5)}.fillMaxWidth()`,
    `${indent(5)}.height(itemBorderTopWidth)`,
    `${indent(5)}.background(itemBorderColor)`,
    `${indent(3)})`,
    `${indent(2)}}`,
    `${indent(2)}Row(`,
    `${indent(3)}modifier = Modifier`,
    `${indent(4)}.fillMaxWidth()`,
    `${indent(4)}.padding(top = if (first) 0.dp else itemPaddingBlock, bottom = if (last) 0.dp else itemPaddingBlock),`,
    `${indent(3)}horizontalArrangement = Arrangement.spacedBy(itemGap),`,
    `${indent(3)}verticalAlignment = Alignment.CenterVertically,`,
    `${indent(2)}) {`,
    `${indent(3)}val mainModifier = if (readOnly) {`,
    `${indent(4)}Modifier.weight(1f).semantics(mergeDescendants = true) { stateDescription = statusWord }`,
    `${indent(3)}} else {`,
    `${indent(4)}Modifier.weight(1f).toggleable(value = checked, enabled = enabled, role = Role.Checkbox, onValueChange = { onCheckedChange?.invoke(it) })`,
    `${indent(3)}}`,
    `${indent(3)}Row(`,
    `${indent(4)}modifier = mainModifier,`,
    `${indent(4)}horizontalArrangement = Arrangement.spacedBy(itemGap),`,
    `${indent(4)}verticalAlignment = Alignment.Top,`,
    `${indent(3)}) {`,
    `${indent(4)}Box(modifier = Modifier.werewolfFirstLineSlot(werewolfLineHeightFor(labelFontSize, t))) {`,
    `${indent(5)}if (readOnly) {`,
    `${indent(6)}Image(`,
    `${indent(7)}imageVector = if (checked) LocalWerewolfIcons.current.circleCheckFilled else LocalWerewolfIcons.current.circleDashed,`,
    `${indent(7)}contentDescription = null,`,
    `${indent(7)}colorFilter = ColorFilter.tint(iconColor),`,
    `${indent(7)}modifier = Modifier.werewolfIconMdSize(),`,
    `${indent(6)})`,
    `${indent(5)}} else {`,
    `${indent(6)}WerewolfCheckbox(checked = checked, onCheckedChange = { onCheckedChange?.invoke(it) }, enabled = enabled, modifier = Modifier.clearAndSetSemantics {})`,
    `${indent(5)}}`,
    `${indent(4)}}`,
    `${indent(4)}WerewolfTightColumn(compact = true) {`,
    `${indent(5)}CompositionLocalProvider(`,
    `${indent(6)}LocalWerewolfTextStyle provides labelStyle,`,
    `${indent(6)}LocalWerewolfContentColor provides animatedLabelColor,`,
    `${indent(5)}) {`,
    `${indent(6)}label()`,
    `${indent(5)}}`,
    `${indent(5)}if (itemDescription.isNotEmpty()) {`,
    `${indent(6)}BasicText(text = itemDescription, style = descriptionStyle)`,
    `${indent(5)}}`,
    `${indent(4)}}`,
    `${indent(3)}}`,
    `${indent(3)}if (action != null && !checked) {`,
    `${indent(4)}action()`,
    `${indent(3)}}`,
    `${indent(2)}}`,
    `${indent(1)}}`,
    '}',
  ];

  return {
    path: 'android/WerewolfChecklist.kt',
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports: [...imports],
      body,
    }),
    warnings: [],
  };
}

function chartBindingKotlin(ir, state, part, property, fallback) {
  const row = ir.combinations?.find((item) => item.state === state);
  const found = row?.bindings?.find((binding) => binding.part === part && binding.property === property);
  return found?.token ? tokenReference(found.token, { platform: 'kotlin' }) : fallback;
}

function emitChart(ir, version) {
  const typeName = publicType(ir.name);
  const imports = [
    'androidx.compose.animation.core.animateFloatAsState',
    'androidx.compose.animation.core.snap',
    'androidx.compose.animation.core.tween',
    'androidx.compose.foundation.layout.Arrangement',
    'androidx.compose.foundation.layout.Box',
    'androidx.compose.foundation.layout.Column',
    'androidx.compose.foundation.layout.ExperimentalLayoutApi',
    'androidx.compose.foundation.layout.FlowRow',
    'androidx.compose.foundation.layout.fillMaxWidth',
    'androidx.compose.foundation.layout.heightIn',
    'androidx.compose.foundation.text.BasicText',
    'androidx.compose.runtime.Composable',
    'androidx.compose.runtime.getValue',
    'androidx.compose.runtime.mutableStateOf',
    'androidx.compose.runtime.remember',
    'androidx.compose.runtime.setValue',
    'androidx.compose.ui.Alignment',
    'androidx.compose.ui.Modifier',
    'androidx.compose.ui.draw.alpha',
    'androidx.compose.ui.semantics.LiveRegionMode',
    'androidx.compose.ui.semantics.hideFromAccessibility',
    'androidx.compose.ui.semantics.liveRegion',
    'androidx.compose.ui.semantics.semantics',
    'androidx.compose.ui.text.TextStyle',
    'androidx.compose.ui.text.font.FontWeight',
    'androidx.compose.ui.unit.Dp',
    'androidx.compose.ui.unit.dp',
    'dev.werewolfui.runtime.LocalWerewolfDifferentiateWithoutColor',
    'dev.werewolfui.runtime.LocalWerewolfFonts',
    'dev.werewolfui.runtime.LocalWerewolfStrings',
    'dev.werewolfui.runtime.Werewolf',
    'dev.werewolfui.runtime.WerewolfChartData',
    'dev.werewolfui.runtime.WerewolfChartFormatting',
    'dev.werewolfui.runtime.WerewolfChartGeometry',
    'dev.werewolfui.runtime.WerewolfChartItemRole',
    'dev.werewolfui.runtime.WerewolfChartLabels',
    'dev.werewolfui.runtime.WerewolfChartLayout',
    'dev.werewolfui.runtime.WerewolfChartLegendItem',
    'dev.werewolfui.runtime.WerewolfChartModel',
    'dev.werewolfui.runtime.WerewolfChartOrientation',
    'dev.werewolfui.runtime.WerewolfChartPlotView',
    'dev.werewolfui.runtime.WerewolfChartSpan',
    'dev.werewolfui.runtime.WerewolfChartStack',
    'dev.werewolfui.runtime.WerewolfChartState',
    'dev.werewolfui.runtime.WerewolfChartStyle',
    'dev.werewolfui.runtime.WerewolfChartType',
    'dev.werewolfui.runtime.WerewolfChartXScale',
    'dev.werewolfui.runtime.WerewolfFontRole',
    'dev.werewolfui.runtime.rememberLargeText',
    'dev.werewolfui.runtime.rememberReduceMotion',
    'dev.werewolfui.runtime.toCubicBezierEasing',
  ];

  const body = [
    '@OptIn(ExperimentalLayoutApi::class)',
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}type: WerewolfChartType,`,
    `${indent(1)}label: String,`,
    `${indent(1)}data: WerewolfChartData,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}description: String? = null,`,
    `${indent(1)}height: Dp? = null,`,
    `${indent(1)}legend: Boolean? = null,`,
    `${indent(1)}interactive: Boolean? = null,`,
    `${indent(1)}pending: Boolean = false,`,
    `${indent(1)}haptics: Boolean = true,`,
    `${indent(1)}hiddenSeries: List<String>? = null,`,
    `${indent(1)}defaultHiddenSeries: List<String> = emptyList(),`,
    `${indent(1)}onHiddenSeriesChange: ((List<String>) -> Unit)? = null,`,
    `${indent(1)}labels: WerewolfChartLabels = WerewolfChartLabels.from(LocalWerewolfStrings.current),`,
    `${indent(1)}locale: java.util.Locale = java.util.Locale.getDefault(),`,
    `${indent(1)}formatValue: ((Double, String) -> String)? = null,`,
    `${indent(1)}xScale: WerewolfChartXScale = WerewolfChartXScale.Category,`,
    `${indent(1)}formatX: ((Double) -> String)? = null,`,
    `${indent(1)}domain: WerewolfChartSpan? = null,`,
    `${indent(1)}axes: Boolean = true,`,
    `${indent(1)}grid: Boolean? = null,`,
    `${indent(1)}stack: WerewolfChartStack = WerewolfChartStack.None,`,
    `${indent(1)}orientation: WerewolfChartOrientation = WerewolfChartOrientation.Vertical,`,
    `${indent(1)}layout: WerewolfChartLayout = WerewolfChartLayout.Grouped,`,
    ') {',
    `${indent(1)}val t = Werewolf.tokens`,
    `${indent(1)}val fonts = LocalWerewolfFonts.current`,
    `${indent(1)}val reduced = rememberReduceMotion()`,
    `${indent(1)}val largeText = rememberLargeText()`,
    `${indent(1)}val differentiate = LocalWerewolfDifferentiateWithoutColor.current`,
    `${indent(1)}var internalHidden by remember { mutableStateOf(defaultHiddenSeries) }`,
    `${indent(1)}var inspected by remember { mutableStateOf<Int?>(null) }`,
    `${indent(1)}val currentHidden = hiddenSeries ?: internalHidden`,
    `${indent(1)}val hiddenSet = remember(currentHidden) { currentHidden.toSet() }`,
    `${indent(1)}val resolvedHeight = height ?: WerewolfChartModel.defaultHeight(type).dp`,
    `${indent(1)}val resolvedInteractive = interactive ?: (type != WerewolfChartType.Sparkline)`,
    `${indent(1)}val resolvedGrid = grid ?: axes`,
    `${indent(1)}val resolvedLegend = legend ?: when {`,
    `${indent(2)}type == WerewolfChartType.Sparkline -> false`,
    `${indent(2)}type == WerewolfChartType.Bar && data is WerewolfChartData.Rows && data.series.size <= 1 -> false`,
    `${indent(2)}else -> true`,
    `${indent(1)}}`,
    `${indent(1)}fun toggleSeries(id: String) {`,
    `${indent(2)}val next = if (id in currentHidden) currentHidden - id else currentHidden + id`,
    `${indent(2)}if (hiddenSeries == null) internalHidden = next`,
    `${indent(2)}onHiddenSeriesChange?.invoke(next)`,
    `${indent(1)}}`,
    `${indent(1)}val unusedFont = ${chartBindingKotlin(ir, 'default', 'root', 'font-family', 't.fontFamilySans')}`,
    `${indent(1)}// werewolf:state=default`,
    `${indent(1)}val style = WerewolfChartStyle.resolve(`,
    `${indent(2)}tokens = t,`,
    `${indent(2)}rootFontSize = ${chartBindingKotlin(ir, 'default', 'root', 'font-size', 't.fontSizeSm')},`,
    `${indent(2)}rootColor = ${chartBindingKotlin(ir, 'default', 'root', 'color', 't.colorTextPrimary')},`,
    `${indent(2)}rootGap = ${chartBindingKotlin(ir, 'default', 'root', 'gap', 't.spacingMd')},`,
    `${indent(2)}plotPendingOpacity = ${chartBindingKotlin(ir, 'loading', 'plot', 'opacity', 't.opacityPending')},`,
    `${indent(1)})`,
    `${indent(1)}val state = WerewolfChartModel.state(type = type, label = label, data = data, height = resolvedHeight.value.toDouble(), xScale = xScale, domain = domain, stack = stack, layout = layout, hidden = hiddenSet)`,
    `${indent(1)}val pendingAlpha by animateFloatAsState(`,
    `${indent(2)}targetValue = if (pending) style.plotPendingOpacity else 1f,`,
    `${indent(2)}animationSpec = if (reduced) snap() else tween(durationMillis = style.pendingDurationMs, easing = style.pendingEasing.toCubicBezierEasing()),`,
    `${indent(2)}label = "chart-pending",`,
    `${indent(1)})`,
    `${indent(1)}val readout = when (data) {`,
    `${indent(2)}is WerewolfChartData.Rows -> inspected?.let { data.rows.getOrNull(it) }?.let { row ->`,
    `${indent(3)}WerewolfChartModel.readout(row, data.series, hiddenSet, labels) { value, id ->`,
    `${indent(4)}WerewolfChartFormatting.formatNumber(value, id, formatValue, locale)`,
    `${indent(3)}}`,
    `${indent(2)}}`,
    `${indent(2)}is WerewolfChartData.Parts -> WerewolfChartFormatting.partReadout(data.items, inspected, labels, locale, formatValue)`,
    `${indent(1)}}`,
    `${indent(1)}val readoutAlpha by animateFloatAsState(`,
    `${indent(2)}targetValue = if (readout != null) 1f else 0f,`,
    `${indent(2)}animationSpec = if (reduced) snap() else tween(durationMillis = style.readoutDurationMs, easing = style.readoutEasing.toCubicBezierEasing()),`,
    `${indent(2)}label = "chart-readout",`,
    `${indent(1)})`,
    `${indent(1)}Column(modifier = modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(style.rootGap)) {`,
    `${indent(2)}if (type != WerewolfChartType.Sparkline) {`,
    `${indent(3)}Column(`,
    `${indent(4)}modifier = Modifier.fillMaxWidth().alpha(readoutAlpha).semantics { liveRegion = LiveRegionMode.Polite },`,
    `${indent(4)}verticalArrangement = Arrangement.spacedBy(style.legendItemGap),`,
    `${indent(3)}) {`,
    `${indent(4)}if (readout != null) {`,
    `${indent(5)}BasicText(text = readout.title, style = TextStyle(color = style.readoutLabelColor, fontSize = style.readoutLabelFontSize, fontFamily = fonts.resolve(WerewolfFontRole.Sans)))`,
    `${indent(5)}FlowRow(horizontalArrangement = Arrangement.spacedBy(style.legendGap), verticalArrangement = Arrangement.spacedBy(style.legendItemGap)) {`,
    `${indent(6)}readout.entries.forEach { entry ->`,
    `${indent(7)}BasicText(`,
    `${indent(8)}text = "\${entry.label}: \${entry.value}",`,
    `${indent(8)}style = TextStyle(color = style.readoutValueColor, fontSize = style.readoutValueFontSize, fontWeight = FontWeight.Medium, fontFamily = fonts.resolve(WerewolfFontRole.Mono), fontFeatureSettings = "tnum"),`,
    `${indent(7)})`,
    `${indent(6)}}`,
    `${indent(5)}}`,
    `${indent(4)}} else {`,
    `${indent(5)}BasicText(text = " ", style = TextStyle(fontSize = style.readoutLabelFontSize, fontFamily = fonts.resolve(WerewolfFontRole.Sans)), modifier = Modifier.semantics { hideFromAccessibility() })`,
    `${indent(5)}BasicText(text = " ", style = TextStyle(fontSize = style.readoutValueFontSize, fontFamily = fonts.resolve(WerewolfFontRole.Mono)), modifier = Modifier.semantics { hideFromAccessibility() })`,
    `${indent(4)}}`,
    `${indent(3)}}`,
    `${indent(2)}}`,
    `${indent(2)}Box(modifier = Modifier.fillMaxWidth().heightIn(min = resolvedHeight).alpha(pendingAlpha), contentAlignment = Alignment.Center) {`,
    `${indent(3)}when (state) {`,
    `${indent(4)}is WerewolfChartState.Valid -> WerewolfChartPlotView(`,
    `${indent(5)}type = type, label = label, data = data, hidden = hiddenSet, height = resolvedHeight,`,
    `${indent(5)}interactive = resolvedInteractive, haptics = haptics, pending = pending, locale = locale,`,
    `${indent(5)}labels = labels, formatValue = formatValue, xScale = xScale, formatX = formatX,`,
    `${indent(5)}domain = domain, axes = axes, grid = resolvedGrid, stack = stack, orientation = orientation,`,
    `${indent(5)}layout = layout, style = style, inspected = inspected, onInspect = { inspected = it },`,
    `${indent(4)})`,
    `${indent(4)}is WerewolfChartState.Empty -> BasicText(text = labels.empty, style = TextStyle(color = style.plotAxisColor, fontSize = style.rootFontSize, fontFamily = fonts.resolve(WerewolfFontRole.Sans)))`,
    `${indent(4)}is WerewolfChartState.AllHidden -> BasicText(text = labels.noSeries, style = TextStyle(color = style.plotAxisColor, fontSize = style.rootFontSize, fontFamily = fonts.resolve(WerewolfFontRole.Sans)))`,
    `${indent(4)}is WerewolfChartState.ZeroTotal -> BasicText(text = labels.zeroTotal, style = TextStyle(color = style.plotAxisColor, fontSize = style.rootFontSize, fontFamily = fonts.resolve(WerewolfFontRole.Sans)))`,
    `${indent(4)}is WerewolfChartState.Invalid -> BasicText(text = "\${labels.invalid}: \${state.message}", style = TextStyle(color = style.invalidColor, fontSize = style.rootFontSize, fontFamily = fonts.resolve(WerewolfFontRole.Sans)))`,
    `${indent(3)}}`,
    `${indent(2)}}`,
    `${indent(2)}if (resolvedLegend && data is WerewolfChartData.Rows) {`,
    `${indent(3)}val distinguish = data.series.size > WerewolfChartModel.PATTERN_THRESHOLD || differentiate`,
    `${indent(3)}if (largeText) {`,
    `${indent(4)}Column(verticalArrangement = Arrangement.spacedBy(style.legendGap)) {`,
    `${indent(5)}data.series.forEachIndexed { index, item ->`,
    `${indent(6)}WerewolfChartLegendItem(type = type, label = item.label, paletteIndex = index, style = style, comparison = item.comparison, distinguish = distinguish, hidden = item.id in hiddenSet, onToggle = { toggleSeries(item.id) })`,
    `${indent(5)}}`,
    `${indent(4)}}`,
    `${indent(3)}} else {`,
    `${indent(4)}FlowRow(horizontalArrangement = Arrangement.spacedBy(style.legendGap), verticalArrangement = Arrangement.spacedBy(style.legendItemGap)) {`,
    `${indent(5)}data.series.forEachIndexed { index, item ->`,
    `${indent(6)}WerewolfChartLegendItem(type = type, label = item.label, paletteIndex = index, style = style, comparison = item.comparison, distinguish = distinguish, hidden = item.id in hiddenSet, onToggle = { toggleSeries(item.id) })`,
    `${indent(5)}}`,
    `${indent(4)}}`,
    `${indent(3)}}`,
    `${indent(2)}}`,
    `${indent(2)}if (data is WerewolfChartData.Parts) {`,
    `${indent(3)}val coloredCount = data.items.count { it.role != WerewolfChartItemRole.Other }`,
    `${indent(3)}val distinguish = coloredCount > WerewolfChartModel.PATTERN_THRESHOLD || differentiate`,
    `${indent(3)}val shares = WerewolfChartGeometry.normalizedShares(data.items.map { it.value })`,
    `${indent(3)}Column(verticalArrangement = Arrangement.spacedBy(style.legendGap)) {`,
    `${indent(4)}data.items.forEachIndexed { index, item ->`,
    `${indent(5)}val pIndex = if (item.role == WerewolfChartItemRole.Other) -1 else data.items.take(index).count { it.role != WerewolfChartItemRole.Other }`,
    `${indent(5)}val valueStr = WerewolfChartFormatting.formatNumber(item.value, item.id, formatValue, locale)`,
    `${indent(5)}val shareStr = WerewolfChartFormatting.formatPercentAt(shares, index, locale)`,
    `${indent(5)}WerewolfChartLegendItem(type = type, label = item.label, paletteIndex = maxOf(0, pIndex), style = style, valueText = valueStr, shareText = shareStr, distinguish = distinguish, isOther = item.role == WerewolfChartItemRole.Other)`,
    `${indent(4)}}`,
    `${indent(3)}}`,
    `${indent(2)}}`,
    `${indent(1)}}`,
    '}',
  ];

  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body,
    }),
    warnings: [],
  };
}

function messageBubbleToken(ir, part, property, variant = undefined) {
  const combination = ir.combinations.find((entry) => entry.state === 'default' && (variant === undefined || entry.variant === variant)) ?? ir.combinations[0];
  const binding = combination?.bindings.find((entry) => entry.part === part && entry.property === property);
  if (!binding) return null;
  if (binding.expr) return emitExpr(binding.expr, { platform: 'kotlin', tokens: ANY_TOKEN });
  return tokenReference(binding.token, { platform: 'kotlin', type: binding.type });
}

function emitMessageBubble(ir, version) {
  const typeName = publicType(ir.name);
  const rootFontFamily = messageBubbleToken(ir, 'root', 'font-family');
  const rootGap = messageBubbleToken(ir, 'root', 'gap');
  const rootDuration = messageBubbleToken(ir, 'root', 'transition-duration');
  const rootEasing = messageBubbleToken(ir, 'root', 'transition-timing-function');
  const avatarWidth = messageBubbleToken(ir, 'avatar', 'width');
  const bodyGap = messageBubbleToken(ir, 'body', 'gap');
  const authorFontSize = messageBubbleToken(ir, 'author', 'font-size');
  const authorFontWeight = messageBubbleToken(ir, 'author', 'font-weight');
  const authorColor = messageBubbleToken(ir, 'author', 'color');
  const forwardedFontSize = messageBubbleToken(ir, 'forwarded', 'font-size');
  const forwardedColor = messageBubbleToken(ir, 'forwarded', 'color');
  const forwardedGap = messageBubbleToken(ir, 'forwarded', 'gap');
  const bubbleFontSize = messageBubbleToken(ir, 'bubble', 'font-size');
  const reactionsGap = messageBubbleToken(ir, 'reactions', 'gap');
  const reactionRadius = messageBubbleToken(ir, 'reaction', 'border-radius');
  const reactionBorderWidth = messageBubbleToken(ir, 'reaction', 'border-width');
  const reactionBorderColor = messageBubbleToken(ir, 'reaction', 'border-color');
  const reactionBg = messageBubbleToken(ir, 'reaction', 'background-color');
  const reactionHeight = messageBubbleToken(ir, 'reaction', 'height');
  const reactionPaddingInline = messageBubbleToken(ir, 'reaction', 'padding-inline');
  const reactionFontSize = messageBubbleToken(ir, 'reaction', 'font-size');
  const reactionFontWeight = messageBubbleToken(ir, 'reaction', 'font-weight');
  const reactionColor = messageBubbleToken(ir, 'reaction', 'color');
  const footerFontSize = messageBubbleToken(ir, 'footer', 'font-size');
  const footerColor = messageBubbleToken(ir, 'footer', 'color');
  const footerGap = messageBubbleToken(ir, 'footer', 'gap');
  const statusGap = messageBubbleToken(ir, 'status', 'gap');
  const iconColor = messageBubbleToken(ir, 'icon', 'color');
  const retryFontWeight = messageBubbleToken(ir, 'retry', 'font-weight');
  const retryColor = messageBubbleToken(ir, 'retry', 'color');

  const variants = ['default', 'accent', 'plain'];
  const variantBranch = (part, property) => {
    const lines = [];
    for (const variant of variants) {
      const token = messageBubbleToken(ir, part, property, variant);
      lines.push(`${indent(2)}// werewolf:variant=${variant}`);
      lines.push(`${indent(2)}WerewolfMessageBubbleVariant.${kotlinEnumCase(variant)} -> ${token ?? 'null'}`);
    }
    return lines;
  };

  const imports = [
    'androidx.compose.animation.core.Animatable',
    'androidx.compose.animation.core.snap',
    'androidx.compose.animation.core.tween',
    'androidx.compose.foundation.Image',
    'androidx.compose.foundation.background',
    'androidx.compose.foundation.border',
    'androidx.compose.foundation.clickable',
    'androidx.compose.foundation.interaction.MutableInteractionSource',
    'androidx.compose.foundation.interaction.collectIsFocusedAsState',
    'androidx.compose.foundation.interaction.collectIsHoveredAsState',
    'androidx.compose.foundation.interaction.collectIsPressedAsState',
    'androidx.compose.foundation.layout.Arrangement',
    'androidx.compose.foundation.layout.Box',
    'androidx.compose.foundation.layout.Column',
    'androidx.compose.foundation.layout.ExperimentalLayoutApi',
    'androidx.compose.foundation.layout.FlowRow',
    'androidx.compose.foundation.layout.Row',
    'androidx.compose.foundation.layout.Spacer',
    'androidx.compose.foundation.layout.fillMaxWidth',
    'androidx.compose.foundation.layout.heightIn',
    'androidx.compose.foundation.layout.padding',
    'androidx.compose.foundation.layout.size',
    'androidx.compose.foundation.layout.width',
    'androidx.compose.foundation.layout.widthIn',
    'androidx.compose.foundation.selection.toggleable',
    'androidx.compose.runtime.Composable',
    'androidx.compose.runtime.CompositionLocalProvider',
    'androidx.compose.runtime.LaunchedEffect',
    'androidx.compose.runtime.getValue',
    'androidx.compose.runtime.remember',
    'androidx.compose.ui.Alignment',
    'androidx.compose.ui.Modifier',
    'androidx.compose.ui.graphics.Color',
    'androidx.compose.ui.graphics.ColorFilter',
    'androidx.compose.ui.graphics.graphicsLayer',
    'androidx.compose.ui.platform.LocalInspectionMode',
    'androidx.compose.ui.semantics.Role',
    'androidx.compose.ui.semantics.clearAndSetSemantics',
    'androidx.compose.ui.semantics.contentDescription',
    'androidx.compose.ui.semantics.semantics',
    'androidx.compose.ui.text.TextStyle',
    'androidx.compose.ui.text.style.TextDecoration',
    'androidx.compose.ui.unit.Dp',
    'dev.werewolfui.runtime.LocalWerewolf',
    'dev.werewolfui.runtime.LocalWerewolfContentColor',
    'dev.werewolfui.runtime.LocalWerewolfFonts',
    'dev.werewolfui.runtime.LocalWerewolfIcons',
    'dev.werewolfui.runtime.LocalWerewolfStrings',
    'dev.werewolfui.runtime.LocalWerewolfTextStyle',
    'dev.werewolfui.runtime.WerewolfFontRole',
    'dev.werewolfui.runtime.WerewolfStrings',
    'dev.werewolfui.runtime.WerewolfText',
    'dev.werewolfui.runtime.rememberReduceMotion',
    'dev.werewolfui.runtime.toCubicBezierEasing',
    'dev.werewolfui.runtime.werewolfCornerShape',
    'dev.werewolfui.runtime.werewolfFocusRing',
    'dev.werewolfui.runtime.werewolfFontWeight',
    'dev.werewolfui.runtime.werewolfHitArea',
    'dev.werewolfui.runtime.werewolfOverlay',
    'dev.werewolfui.runtime.werewolfPressScale',
  ];

  const body = [
    'enum class WerewolfMessageBubbleSide {',
    `${indent(1)}Start,`,
    `${indent(1)}End,`,
    '}',
    '',
    'enum class WerewolfMessageBubbleVariant {',
    `${indent(1)}Default,`,
    `${indent(1)}Accent,`,
    `${indent(1)}Plain,`,
    '}',
    '',
    'enum class WerewolfMessageBubbleStatus {',
    `${indent(1)}Sending,`,
    `${indent(1)}Sent,`,
    `${indent(1)}Delivered,`,
    `${indent(1)}Read,`,
    `${indent(1)}Failed,`,
    '}',
    '',
    'data class WerewolfMessageReaction(',
    `${indent(1)}val emoji: String,`,
    `${indent(1)}val count: Int,`,
    `${indent(1)}val reacted: Boolean = false,`,
    ')',
    '',
    'data class WerewolfMessageBubbleLabels(',
    `${indent(1)}val sending: String = WerewolfStrings().messageSending,`,
    `${indent(1)}val sent: String = WerewolfStrings().messageSent,`,
    `${indent(1)}val delivered: String = WerewolfStrings().messageDelivered,`,
    `${indent(1)}val read: String = WerewolfStrings().messageRead,`,
    `${indent(1)}val failed: String = WerewolfStrings().messageFailed,`,
    `${indent(1)}val retry: String = WerewolfStrings().retry,`,
    `${indent(1)}val edited: String = WerewolfStrings().messageEdited,`,
    `${indent(1)}val pinned: String = WerewolfStrings().messagePinned,`,
    `${indent(1)}val forwarded: String = WerewolfStrings().messageForwarded,`,
    ') {',
    `${indent(1)}companion object {`,
    `${indent(2)}fun from(strings: WerewolfStrings): WerewolfMessageBubbleLabels = WerewolfMessageBubbleLabels(`,
    `${indent(3)}sending = strings.messageSending,`,
    `${indent(3)}sent = strings.messageSent,`,
    `${indent(3)}delivered = strings.messageDelivered,`,
    `${indent(3)}read = strings.messageRead,`,
    `${indent(3)}failed = strings.messageFailed,`,
    `${indent(3)}retry = strings.retry,`,
    `${indent(3)}edited = strings.messageEdited,`,
    `${indent(3)}pinned = strings.messagePinned,`,
    `${indent(3)}forwarded = strings.messageForwarded,`,
    `${indent(2)})`,
    `${indent(1)}}`,
    '}',
    '',
    '@OptIn(ExperimentalLayoutApi::class)',
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}value: String? = null,`,
    `${indent(1)}side: WerewolfMessageBubbleSide = WerewolfMessageBubbleSide.Start,`,
    `${indent(1)}variant: WerewolfMessageBubbleVariant = WerewolfMessageBubbleVariant.Default,`,
    `${indent(1)}author: (@Composable () -> Unit)? = null,`,
    `${indent(1)}avatar: (@Composable () -> Unit)? = null,`,
    `${indent(1)}time: (@Composable () -> Unit)? = null,`,
    `${indent(1)}status: WerewolfMessageBubbleStatus? = null,`,
    `${indent(1)}onRetry: (() -> Unit)? = null,`,
    `${indent(1)}edited: Boolean = false,`,
    `${indent(1)}pinned: Boolean = false,`,
    `${indent(1)}forwarded: Boolean = false,`,
    `${indent(1)}grouped: Boolean = false,`,
    `${indent(1)}reactions: List<WerewolfMessageReaction> = emptyList(),`,
    `${indent(1)}onReactionToggle: ((String) -> Unit)? = null,`,
    `${indent(1)}labels: WerewolfMessageBubbleLabels = WerewolfMessageBubbleLabels.from(LocalWerewolfStrings.current),`,
    `${indent(1)}content: @Composable () -> Unit,`,
    ') {',
    `${indent(1)}val t = LocalWerewolf.current`,
    `${indent(1)}val rootFontFamily = ${rootFontFamily}`,
    `${indent(1)}val fonts = LocalWerewolfFonts.current`,
    `${indent(1)}val icons = LocalWerewolfIcons.current`,
    `${indent(1)}val reduced = rememberReduceMotion()`,
    `${indent(1)}val settled = reduced || LocalInspectionMode.current`,
    `${indent(1)}val appearAlpha = remember { Animatable(if (settled) 1f else 0f) }`,
    `${indent(1)}LaunchedEffect(Unit) {`,
    `${indent(2)}appearAlpha.animateTo(1f, animationSpec = if (reduced) snap() else tween(durationMillis = ${rootDuration}, easing = ${rootEasing}.toCubicBezierEasing()))`,
    `${indent(1)}}`,
    '',
    `${indent(1)}// werewolf:property=bubble.background-color`,
    `${indent(1)}val bubbleBackgroundColor: Color? = when (variant) {`,
    ...variantBranch('bubble', 'background-color'),
    `${indent(1)}}`,
    `${indent(1)}// werewolf:property=bubble.border-color`,
    `${indent(1)}val bubbleBorderColor: Color? = when (variant) {`,
    ...variantBranch('bubble', 'border-color'),
    `${indent(1)}}`,
    `${indent(1)}// werewolf:property=bubble.border-radius`,
    `${indent(1)}val bubbleBorderRadius: Dp? = when (variant) {`,
    ...variantBranch('bubble', 'border-radius'),
    `${indent(1)}}`,
    `${indent(1)}// werewolf:property=bubble.border-width`,
    `${indent(1)}val bubbleBorderWidth: Dp? = when (variant) {`,
    ...variantBranch('bubble', 'border-width'),
    `${indent(1)}}`,
    `${indent(1)}// werewolf:property=bubble.color`,
    `${indent(1)}val bubbleColor: Color = when (variant) {`,
    ...variantBranch('bubble', 'color'),
    `${indent(1)}}`,
    `${indent(1)}// werewolf:property=bubble.padding-block`,
    `${indent(1)}val bubblePaddingBlock: Dp? = when (variant) {`,
    ...variantBranch('bubble', 'padding-block'),
    `${indent(1)}}`,
    `${indent(1)}// werewolf:property=bubble.padding-inline`,
    `${indent(1)}val bubblePaddingInline: Dp? = when (variant) {`,
    ...variantBranch('bubble', 'padding-inline'),
    `${indent(1)}}`,
    '',
    `${indent(1)}val isEnd = side == WerewolfMessageBubbleSide.End`,
    `${indent(1)}val hasFooter = time != null || status != null || edited || pinned`,
    `${indent(1)}val bubbleShape = bubbleBorderRadius?.let { werewolfCornerShape(it) }`,
    `${indent(1)}val sansFamily = fonts.resolve(WerewolfFontRole.Sans)`,
    '',
    `${indent(1)}val avatarSlot: @Composable () -> Unit = {`,
    `${indent(2)}if (avatar != null) {`,
    `${indent(3)}Box(`,
    `${indent(4)}modifier = Modifier.width(${avatarWidth}).clearAndSetSemantics { },`,
    `${indent(4)}contentAlignment = Alignment.TopCenter,`,
    `${indent(3)}) {`,
    `${indent(4)}if (!grouped) avatar()`,
    `${indent(3)}}`,
    `${indent(2)}}`,
    `${indent(1)}}`,
    '',
    `${indent(1)}val bodyColumn: @Composable (Modifier) -> Unit = { bodyModifier ->`,
    `${indent(2)}Column(`,
    `${indent(3)}modifier = bodyModifier.semantics(mergeDescendants = true) { },`,
    `${indent(3)}horizontalAlignment = if (isEnd) Alignment.End else Alignment.Start,`,
    `${indent(3)}verticalArrangement = Arrangement.spacedBy(${bodyGap}),`,
    `${indent(2)}) {`,
    `${indent(3)}if (author != null && !grouped) {`,
    `${indent(4)}CompositionLocalProvider(`,
    `${indent(5)}LocalWerewolfContentColor provides ${authorColor},`,
    `${indent(5)}LocalWerewolfTextStyle provides TextStyle(fontFamily = sansFamily, fontSize = ${authorFontSize}, fontWeight = werewolfFontWeight(${authorFontWeight})),`,
    `${indent(4)}) {`,
    `${indent(5)}author()`,
    `${indent(4)}}`,
    `${indent(3)}}`,
    `${indent(3)}if (forwarded) {`,
    `${indent(4)}Row(`,
    `${indent(5)}verticalAlignment = Alignment.CenterVertically,`,
    `${indent(5)}horizontalArrangement = Arrangement.spacedBy(${forwardedGap}),`,
    `${indent(4)}) {`,
    `${indent(5)}Image(`,
    `${indent(6)}imageVector = icons.arrowForwardUp,`,
    `${indent(6)}contentDescription = null,`,
    `${indent(6)}modifier = Modifier.size(t.sizeIconSm),`,
    `${indent(6)}colorFilter = ColorFilter.tint(t.colorIconSecondary),`,
    `${indent(5)})`,
    `${indent(5)}CompositionLocalProvider(`,
    `${indent(6)}LocalWerewolfContentColor provides ${forwardedColor},`,
    `${indent(6)}LocalWerewolfTextStyle provides TextStyle(fontFamily = sansFamily, fontSize = ${forwardedFontSize}),`,
    `${indent(5)}) {`,
    `${indent(6)}WerewolfText(labels.forwarded)`,
    `${indent(5)}}`,
    `${indent(4)}}`,
    `${indent(3)}}`,
    `${indent(3)}var contentModifier: Modifier = Modifier`,
    `${indent(3)}if (bubbleShape != null && bubbleBackgroundColor != null) {`,
    `${indent(4)}contentModifier = contentModifier.background(bubbleBackgroundColor, bubbleShape)`,
    `${indent(3)}}`,
    `${indent(3)}if (bubbleShape != null && bubbleBorderColor != null && bubbleBorderWidth != null) {`,
    `${indent(4)}contentModifier = contentModifier.border(bubbleBorderWidth, bubbleBorderColor, bubbleShape)`,
    `${indent(3)}}`,
    `${indent(3)}if (bubblePaddingInline != null && bubblePaddingBlock != null) {`,
    `${indent(4)}contentModifier = contentModifier.padding(horizontal = bubblePaddingInline, vertical = bubblePaddingBlock)`,
    `${indent(3)}}`,
    `${indent(3)}Box(modifier = contentModifier) {`,
    `${indent(4)}CompositionLocalProvider(`,
    `${indent(5)}LocalWerewolfContentColor provides bubbleColor,`,
    `${indent(5)}LocalWerewolfTextStyle provides TextStyle(fontFamily = sansFamily, fontSize = ${bubbleFontSize}),`,
    `${indent(4)}) {`,
    `${indent(5)}content()`,
    `${indent(4)}}`,
    `${indent(3)}}`,
    `${indent(3)}if (reactions.isNotEmpty()) {`,
    `${indent(4)}FlowRow(`,
    `${indent(5)}horizontalArrangement = Arrangement.spacedBy(${reactionsGap}),`,
    `${indent(5)}verticalArrangement = Arrangement.spacedBy(${reactionsGap}),`,
    `${indent(4)}) {`,
    `${indent(5)}for (reaction in reactions) {`,
    `${indent(6)}val chipShape = werewolfCornerShape(${reactionRadius})`,
    `${indent(6)}val chipBg = if (reaction.reacted) t.colorAccentMuted else ${reactionBg}`,
    `${indent(6)}val chipFg = if (reaction.reacted) t.colorTextOnMuted else ${reactionColor}`,
    `${indent(6)}val interactionSource = remember(reaction.emoji) { MutableInteractionSource() }`,
    `${indent(6)}val pressed by interactionSource.collectIsPressedAsState()`,
    `${indent(6)}val hovered by interactionSource.collectIsHoveredAsState()`,
    `${indent(6)}val focused by interactionSource.collectIsFocusedAsState()`,
    `${indent(6)}var chipModifier: Modifier = Modifier`,
    `${indent(6)}if (onReactionToggle != null) {`,
    `${indent(7)}chipModifier = chipModifier`,
    `${indent(8)}.toggleable(`,
    `${indent(9)}value = reaction.reacted,`,
    `${indent(9)}interactionSource = interactionSource,`,
    `${indent(9)}indication = null,`,
    `${indent(9)}role = Role.Checkbox,`,
    `${indent(9)}onValueChange = { onReactionToggle(reaction.emoji) },`,
    `${indent(8)})`,
    `${indent(8)}.werewolfHitArea()`,
    `${indent(8)}.werewolfFocusRing(focused, chipShape)`,
    `${indent(8)}.werewolfPressScale(pressed)`,
    `${indent(6)}}`,
    `${indent(6)}Box(modifier = chipModifier, contentAlignment = Alignment.Center) {`,
    `${indent(7)}var pillModifier = Modifier`,
    `${indent(8)}.heightIn(min = ${reactionHeight})`,
    `${indent(8)}.background(chipBg, chipShape)`,
    `${indent(7)}if (!reaction.reacted) {`,
    `${indent(8)}pillModifier = pillModifier.border(${reactionBorderWidth}, ${reactionBorderColor}, chipShape)`,
    `${indent(7)}}`,
    `${indent(7)}if (onReactionToggle != null) {`,
    `${indent(8)}pillModifier = pillModifier`,
    `${indent(9)}.werewolfOverlay(t.colorOverlayHover, chipShape, active = hovered)`,
    `${indent(9)}.werewolfOverlay(t.colorOverlayPressed, chipShape, active = pressed)`,
    `${indent(7)}}`,
    `${indent(7)}Box(`,
    `${indent(8)}modifier = pillModifier.padding(horizontal = ${reactionPaddingInline}, vertical = t.spacing2xs),`,
    `${indent(8)}contentAlignment = Alignment.Center,`,
    `${indent(7)}) {`,
    `${indent(8)}CompositionLocalProvider(`,
    `${indent(9)}LocalWerewolfContentColor provides chipFg,`,
    `${indent(9)}LocalWerewolfTextStyle provides TextStyle(`,
    `${indent(10)}fontFamily = sansFamily,`,
    `${indent(10)}fontSize = ${reactionFontSize},`,
    `${indent(10)}fontWeight = werewolfFontWeight(${reactionFontWeight}),`,
    `${indent(10)}fontFeatureSettings = "tnum",`,
    `${indent(9)}),`,
    `${indent(8)}) {`,
    `${indent(9)}WerewolfText("\${reaction.emoji} \${reaction.count}")`,
    `${indent(8)}}`,
    `${indent(7)}}`,
    `${indent(6)}}`,
    `${indent(5)}}`,
    `${indent(4)}}`,
    `${indent(3)}}`,
    `${indent(3)}if (hasFooter) {`,
    `${indent(4)}Row(`,
    `${indent(5)}verticalAlignment = Alignment.CenterVertically,`,
    `${indent(5)}horizontalArrangement = Arrangement.spacedBy(${footerGap}),`,
    `${indent(4)}) {`,
    `${indent(5)}CompositionLocalProvider(`,
    `${indent(6)}LocalWerewolfContentColor provides ${footerColor},`,
    `${indent(6)}LocalWerewolfTextStyle provides TextStyle(fontFamily = sansFamily, fontSize = ${footerFontSize}),`,
    `${indent(5)}) {`,
    `${indent(6)}if (time != null) time()`,
    `${indent(6)}if (edited) WerewolfText(labels.edited)`,
    `${indent(6)}if (pinned) {`,
    `${indent(7)}Image(`,
    `${indent(8)}imageVector = icons.pin,`,
    `${indent(8)}contentDescription = labels.pinned,`,
    `${indent(8)}modifier = Modifier.size(t.sizeIconSm),`,
    `${indent(8)}colorFilter = ColorFilter.tint(t.colorIconSecondary),`,
    `${indent(7)})`,
    `${indent(6)}}`,
    `${indent(6)}if (status != null) {`,
    `${indent(7)}val statusVector = when (status) {`,
    `${indent(8)}WerewolfMessageBubbleStatus.Sending -> icons.clock`,
    `${indent(8)}WerewolfMessageBubbleStatus.Sent -> icons.check`,
    `${indent(8)}WerewolfMessageBubbleStatus.Delivered -> icons.checkDouble`,
    `${indent(8)}WerewolfMessageBubbleStatus.Read -> icons.checkDouble`,
    `${indent(8)}WerewolfMessageBubbleStatus.Failed -> icons.alertCircle`,
    `${indent(7)}}`,
    `${indent(7)}val statusTint = when (status) {`,
    `${indent(8)}WerewolfMessageBubbleStatus.Read -> t.colorIconAccent`,
    `${indent(8)}WerewolfMessageBubbleStatus.Failed -> t.colorTextDanger`,
    `${indent(8)}else -> ${iconColor}`,
    `${indent(7)}}`,
    `${indent(7)}val statusText = when (status) {`,
    `${indent(8)}WerewolfMessageBubbleStatus.Sending -> labels.sending`,
    `${indent(8)}WerewolfMessageBubbleStatus.Sent -> labels.sent`,
    `${indent(8)}WerewolfMessageBubbleStatus.Delivered -> labels.delivered`,
    `${indent(8)}WerewolfMessageBubbleStatus.Read -> labels.read`,
    `${indent(8)}WerewolfMessageBubbleStatus.Failed -> labels.failed`,
    `${indent(7)}}`,
    `${indent(7)}Row(`,
    `${indent(8)}modifier = Modifier.semantics(mergeDescendants = true) { contentDescription = statusText },`,
    `${indent(8)}verticalAlignment = Alignment.CenterVertically,`,
    `${indent(8)}horizontalArrangement = Arrangement.spacedBy(${statusGap}),`,
    `${indent(7)}) {`,
    `${indent(8)}Image(`,
    `${indent(9)}imageVector = statusVector,`,
    `${indent(9)}contentDescription = null,`,
    `${indent(9)}modifier = Modifier.size(t.sizeIconSm),`,
    `${indent(9)}colorFilter = ColorFilter.tint(statusTint),`,
    `${indent(8)})`,
    `${indent(8)}if (status == WerewolfMessageBubbleStatus.Failed) {`,
    `${indent(9)}CompositionLocalProvider(LocalWerewolfContentColor provides t.colorTextDanger) {`,
    `${indent(10)}WerewolfText(labels.failed)`,
    `${indent(9)}}`,
    `${indent(8)}}`,
    `${indent(7)}}`,
    `${indent(6)}}`,
    `${indent(5)}}`,
    `${indent(5)}if (status == WerewolfMessageBubbleStatus.Failed && onRetry != null) {`,
    `${indent(6)}Box(`,
    `${indent(7)}modifier = Modifier.clickable(role = Role.Button, onClick = onRetry).werewolfHitArea(),`,
    `${indent(7)}contentAlignment = Alignment.Center,`,
    `${indent(6)}) {`,
    `${indent(7)}CompositionLocalProvider(`,
    `${indent(8)}LocalWerewolfContentColor provides ${retryColor},`,
    `${indent(8)}LocalWerewolfTextStyle provides TextStyle(`,
    `${indent(9)}fontFamily = sansFamily,`,
    `${indent(9)}fontSize = ${footerFontSize},`,
    `${indent(9)}fontWeight = werewolfFontWeight(${retryFontWeight}),`,
    `${indent(9)}textDecoration = TextDecoration.Underline,`,
    `${indent(8)}),`,
    `${indent(7)}) {`,
    `${indent(8)}WerewolfText(labels.retry)`,
    `${indent(7)}}`,
    `${indent(6)}}`,
    `${indent(5)}}`,
    `${indent(4)}}`,
    `${indent(3)}}`,
    `${indent(2)}}`,
    `${indent(1)}}`,
    '',
    `${indent(1)}Row(`,
    `${indent(2)}modifier = modifier`,
    `${indent(3)}.fillMaxWidth()`,
    `${indent(3)}.graphicsLayer {`,
    `${indent(4)}alpha = appearAlpha.value`,
    `${indent(4)}translationY = (1f - appearAlpha.value) * t.spacingSm.toPx()`,
    `${indent(3)}},`,
    `${indent(2)}horizontalArrangement = Arrangement.spacedBy(${rootGap}, if (isEnd) Alignment.End else Alignment.Start),`,
    `${indent(2)}verticalAlignment = Alignment.Top,`,
    `${indent(1)}) {`,
    `${indent(2)}if (isEnd) {`,
    `${indent(3)}if (variant != WerewolfMessageBubbleVariant.Plain) {`,
    `${indent(4)}Spacer(modifier = Modifier.widthIn(min = t.spacing3xl))`,
    `${indent(3)}}`,
    `${indent(3)}bodyColumn(Modifier.weight(1f, fill = false))`,
    `${indent(3)}avatarSlot()`,
    `${indent(2)}} else {`,
    `${indent(3)}avatarSlot()`,
    `${indent(3)}bodyColumn(Modifier.weight(1f, fill = false))`,
    `${indent(3)}if (variant != WerewolfMessageBubbleVariant.Plain) {`,
    `${indent(4)}Spacer(modifier = Modifier.widthIn(min = t.spacing3xl))`,
    `${indent(3)}}`,
    `${indent(2)}}`,
    `${indent(1)}}`,
    '}',
  ];

  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body,
    }),
    warnings: [],
  };
}

function conversationToken(ir, part, property, state = 'default') {
  const row = ir.combinations.find((item) => item.state === state);
  const binding = row?.bindings?.filter((item) => item.part === part && item.property === property).at(-1);
  if (!binding) throw new Error(`${ir.name}: missing ${state} ${part}.${property} binding.`);
  return tokenReference(binding.token, { platform: 'kotlin', type: binding.type });
}

function emitConversationList(ir, version) {
  const imports = [
    'androidx.compose.foundation.background',
    'androidx.compose.foundation.layout.Arrangement',
    'androidx.compose.foundation.layout.Box',
    'androidx.compose.foundation.layout.ColumnScope',
    'androidx.compose.foundation.layout.Row',
    'androidx.compose.foundation.layout.defaultMinSize',
    'androidx.compose.foundation.layout.padding',
    'dev.werewolfui.runtime.werewolfCornerShape',
    'androidx.compose.foundation.text.BasicText',
    'androidx.compose.runtime.Composable',
    'androidx.compose.runtime.CompositionLocalProvider',
    'androidx.compose.ui.Alignment',
    'androidx.compose.ui.Modifier',
    'androidx.compose.ui.semantics.clearAndSetSemantics',
    'androidx.compose.ui.semantics.semantics',
    'androidx.compose.ui.semantics.stateDescription',
    'androidx.compose.ui.text.TextStyle',
    'androidx.compose.ui.text.style.TextOverflow',
    'dev.werewolfui.runtime.LocalWerewolf',
    'dev.werewolfui.runtime.LocalWerewolfContentColor',
    'dev.werewolfui.runtime.LocalWerewolfFonts',
    'dev.werewolfui.runtime.LocalWerewolfLineLimit',
    'dev.werewolfui.runtime.LocalWerewolfStrings',
    'dev.werewolfui.runtime.LocalWerewolfTextStyle',
    'dev.werewolfui.runtime.WerewolfConversationTrailing',
    'dev.werewolfui.runtime.WerewolfFontRole',
    'dev.werewolfui.runtime.WerewolfListAction',
    'dev.werewolfui.runtime.WerewolfTypingDots',
    'dev.werewolfui.runtime.WerewolfUnreadDot',
    'dev.werewolfui.runtime.werewolfConversationTextStyle',
    'dev.werewolfui.runtime.werewolfFontWeight',
    'dev.werewolfui.runtime.werewolfHitArea',
    'dev.werewolfui.runtime.werewolfUnreadBadgeText',
  ];

  const titleFontSize = conversationToken(ir, 'title', 'font-size');
  const titleFontWeight = conversationToken(ir, 'title', 'font-weight');
  const titleUnreadFontWeight = conversationToken(ir, 'title', 'font-weight', 'unread');
  const titleColor = conversationToken(ir, 'title', 'color');
  const titleCurrentColor = conversationToken(ir, 'title', 'color', 'current');
  const timeFontSize = conversationToken(ir, 'time', 'font-size');
  const timeColor = conversationToken(ir, 'time', 'color');
  const previewFontSize = conversationToken(ir, 'preview', 'font-size');
  const previewColor = conversationToken(ir, 'preview', 'color');
  const previewUnreadColor = conversationToken(ir, 'preview', 'color', 'unread');
  const typingGap = conversationToken(ir, 'typing', 'gap');
  const typingFontSize = conversationToken(ir, 'typing', 'font-size');
  const typingColor = conversationToken(ir, 'typing', 'color');
  const unreadBackground = conversationToken(ir, 'unread', 'background-color');
  const unreadHeight = conversationToken(ir, 'unread', 'height');
  const unreadMinWidth = conversationToken(ir, 'unread', 'min-width');
  const unreadPaddingInline = conversationToken(ir, 'unread', 'padding-inline');
  const unreadFontSize = conversationToken(ir, 'unread', 'font-size');
  const unreadFontWeight = conversationToken(ir, 'unread', 'font-weight');
  const unreadColor = conversationToken(ir, 'unread', 'color');
  const unreadBorderRadius = conversationToken(ir, 'unread', 'border-radius');

  const body = [
    '@Composable',
    'fun WerewolfConversationList(',
    `${indent(1)}label: String,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}content: @Composable ColumnScope.() -> Unit,`,
    ') {',
    `${indent(1)}WerewolfList(`,
    `${indent(2)}label = label,`,
    `${indent(2)}modifier = modifier,`,
    `${indent(2)}variant = WerewolfListVariant.Grouped,`,
    `${indent(2)}content = content,`,
    `${indent(1)})`,
    '}',
    '',
    '@Composable',
    'fun WerewolfConversationListItem(',
    `${indent(1)}title: @Composable () -> Unit,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}onClick: (() -> Unit)? = null,`,
    `${indent(1)}active: Boolean = false,`,
    `${indent(1)}avatar: (@Composable () -> Unit)? = null,`,
    `${indent(1)}preview: (@Composable () -> Unit)? = null,`,
    `${indent(1)}time: (@Composable () -> Unit)? = null,`,
    `${indent(1)}typing: Boolean = false,`,
    `${indent(1)}typingLabel: String? = null,`,
    `${indent(1)}unread: Int? = null,`,
    `${indent(1)}unreadDot: Boolean = false,`,
    `${indent(1)}enabled: Boolean = true,`,
    `${indent(1)}leadingActions: List<WerewolfListAction> = emptyList(),`,
    `${indent(1)}trailingActions: List<WerewolfListAction> = emptyList(),`,
    ') {',
    `${indent(1)}val t = LocalWerewolf.current`,
    `${indent(1)}val fonts = LocalWerewolfFonts.current`,
    `${indent(1)}val strings = LocalWerewolfStrings.current`,
    `${indent(1)}val lineLimit = LocalWerewolfLineLimit.current`,
    `${indent(1)}val count = unread?.takeIf { it > 0 }`,
    `${indent(1)}val isUnread = count != null || unreadDot`,
    `${indent(1)}val isTyping = typing || typingLabel != null`,
    `${indent(1)}val unreadText = when {`,
    `${indent(2)}count == 1 -> strings.unreadMessageSingular`,
    `${indent(2)}count != null -> strings.unreadMessagesPlural.replace("{count}", count.toString())`,
    `${indent(2)}unreadDot -> strings.unread`,
    `${indent(2)}else -> null`,
    `${indent(1)}}`,
    `${indent(1)}val hitModifier = if (onClick != null) modifier.werewolfHitArea() else modifier`,
    `${indent(1)}val rowModifier = if (unreadText != null) {`,
    `${indent(2)}hitModifier.semantics { stateDescription = unreadText }`,
    `${indent(1)}} else {`,
    `${indent(2)}hitModifier`,
    `${indent(1)}}`,
    `${indent(1)}val titleColor = if (active) ${titleCurrentColor} else ${titleColor}`,
    `${indent(1)}val titleStyle = werewolfConversationTextStyle(${titleFontSize}, if (isUnread) ${titleUnreadFontWeight} else ${titleFontWeight})`,
    `${indent(1)}val previewColor = if (isUnread) ${previewUnreadColor} else ${previewColor}`,
    `${indent(1)}val previewStyle = werewolfConversationTextStyle(${previewFontSize})`,
    `${indent(1)}val typingStyle = werewolfConversationTextStyle(${typingFontSize}).copy(color = ${typingColor})`,
    `${indent(1)}val timeStyle = werewolfConversationTextStyle(${timeFontSize}, smallLineHeight = true).copy(fontFeatureSettings = "tnum")`,
    `${indent(1)}val unreadStyle = TextStyle(`,
    `${indent(2)}color = ${unreadColor},`,
    `${indent(2)}fontFamily = fonts.resolve(WerewolfFontRole.Sans),`,
    `${indent(2)}fontSize = ${unreadFontSize},`,
    `${indent(2)}fontWeight = werewolfFontWeight(${unreadFontWeight}),`,
    `${indent(2)}fontFeatureSettings = "tnum",`,
    `${indent(1)})`,
    `${indent(1)}val supportingSlot: (@Composable () -> Unit)? = when {`,
    `${indent(2)}isTyping -> {`,
    `${indent(3)}{`,
    `${indent(4)}CompositionLocalProvider(LocalWerewolfContentColor provides ${typingColor}) {`,
    `${indent(5)}Row(`,
    `${indent(6)}horizontalArrangement = Arrangement.spacedBy(${typingGap}),`,
    `${indent(6)}verticalAlignment = Alignment.CenterVertically,`,
    `${indent(5)}) {`,
    `${indent(6)}WerewolfTypingDots()`,
    `${indent(6)}BasicText(`,
    `${indent(7)}text = typingLabel ?: strings.typing,`,
    `${indent(7)}style = typingStyle,`,
    `${indent(7)}maxLines = lineLimit,`,
    `${indent(7)}overflow = TextOverflow.Ellipsis,`,
    `${indent(6)})`,
    `${indent(5)}}`,
    `${indent(4)}}`,
    `${indent(3)}}`,
    `${indent(2)}}`,
    `${indent(2)}preview != null -> {`,
    `${indent(3)}{`,
    `${indent(4)}CompositionLocalProvider(`,
    `${indent(5)}LocalWerewolfContentColor provides previewColor,`,
    `${indent(5)}LocalWerewolfTextStyle provides previewStyle,`,
    `${indent(4)}) {`,
    `${indent(5)}preview()`,
    `${indent(4)}}`,
    `${indent(3)}}`,
    `${indent(2)}}`,
    `${indent(2)}else -> null`,
    `${indent(1)}}`,
    `${indent(1)}val trailingSlot: (@Composable () -> Unit)? = if (time != null || isUnread) {`,
    `${indent(2)}{`,
    `${indent(3)}WerewolfConversationTrailing {`,
    `${indent(4)}if (time != null) {`,
    `${indent(5)}CompositionLocalProvider(`,
    `${indent(6)}LocalWerewolfContentColor provides ${timeColor},`,
    `${indent(6)}LocalWerewolfTextStyle provides timeStyle,`,
    `${indent(5)}) {`,
    `${indent(6)}time()`,
    `${indent(5)}}`,
    `${indent(4)}}`,
    `${indent(4)}if (count != null) {`,
    `${indent(5)}Box(`,
    `${indent(6)}modifier = Modifier`,
    `${indent(7)}.defaultMinSize(minWidth = ${unreadMinWidth}, minHeight = ${unreadHeight})`,
    `${indent(7)}.background(color = ${unreadBackground}, shape = werewolfCornerShape(${unreadBorderRadius}))`,
    `${indent(7)}.padding(horizontal = ${unreadPaddingInline})`,
    `${indent(7)}.clearAndSetSemantics {},`,
    `${indent(6)}contentAlignment = Alignment.Center,`,
    `${indent(5)}) {`,
    `${indent(6)}BasicText(`,
    `${indent(7)}text = werewolfUnreadBadgeText(count),`,
    `${indent(7)}style = unreadStyle,`,
    `${indent(6)})`,
    `${indent(5)}}`,
    `${indent(4)}} else if (unreadDot) {`,
    `${indent(5)}WerewolfUnreadDot(color = ${unreadBackground})`,
    `${indent(4)}}`,
    `${indent(3)}}`,
    `${indent(2)}}`,
    `${indent(1)}} else {`,
    `${indent(2)}null`,
    `${indent(1)}}`,
    `${indent(1)}WerewolfListItem(`,
    `${indent(2)}title = {`,
    `${indent(3)}CompositionLocalProvider(`,
    `${indent(4)}LocalWerewolfContentColor provides titleColor,`,
    `${indent(4)}LocalWerewolfTextStyle provides titleStyle,`,
    `${indent(3)}) {`,
    `${indent(4)}title()`,
    `${indent(3)}}`,
    `${indent(2)}},`,
    `${indent(2)}modifier = rowModifier,`,
    `${indent(2)}onClick = onClick,`,
    `${indent(2)}selected = active,`,
    `${indent(2)}enabled = enabled,`,
    `${indent(2)}leadingActions = leadingActions,`,
    `${indent(2)}trailingActions = trailingActions,`,
    `${indent(2)}leading = avatar,`,
    `${indent(2)}supporting = supportingSlot,`,
    `${indent(2)}trailing = trailingSlot,`,
    `${indent(1)})`,
    '}',
  ];

  return {
    path: 'android/WerewolfConversationList.kt',
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body,
    }),
    warnings: [],
  };
}

function messageListToken(ir, part, property, typingVariant = 'default') {
  const row = ir.combinations.find(
    (item) => item.state === 'default' && (item.variants?.typingVariant ?? 'default') === typingVariant,
  );
  const binding = row?.bindings?.filter((item) => item.part === part && item.property === property).at(-1);
  if (!binding) throw new Error(`${ir.name}: missing ${typingVariant} ${part}.${property} binding.`);
  return tokenReference(binding.token, { platform: 'kotlin', type: binding.type });
}

function emitMessageList(ir, version) {
  const imports = [
    'androidx.compose.animation.AnimatedVisibility',
    'androidx.compose.animation.fadeIn',
    'androidx.compose.animation.fadeOut',
    'androidx.compose.animation.core.snap',
    'androidx.compose.animation.core.tween',
    'androidx.compose.foundation.Image',
    'androidx.compose.foundation.background',
    'androidx.compose.foundation.border',
    'androidx.compose.foundation.layout.Arrangement',
    'androidx.compose.foundation.layout.Box',
    'androidx.compose.foundation.layout.ColumnScope',
    'androidx.compose.foundation.layout.Row',
    'androidx.compose.foundation.layout.height',
    'androidx.compose.foundation.layout.widthIn',
    'androidx.compose.foundation.layout.padding',
    'dev.werewolfui.runtime.werewolfCornerShape',
    'androidx.compose.foundation.text.BasicText',
    'androidx.compose.runtime.Composable',
    'androidx.compose.runtime.CompositionLocalProvider',
    'androidx.compose.ui.Alignment',
    'androidx.compose.ui.Modifier',
    'androidx.compose.ui.graphics.ColorFilter',
    'androidx.compose.ui.platform.LocalDensity',
    'androidx.compose.ui.semantics.LiveRegionMode',
    'androidx.compose.ui.semantics.contentDescription',
    'androidx.compose.ui.semantics.liveRegion',
    'androidx.compose.ui.semantics.semantics',
    'androidx.compose.ui.text.style.TextOverflow',
    'dev.werewolfui.runtime.LocalWerewolf',
    'dev.werewolfui.runtime.LocalWerewolfContentColor',
    'dev.werewolfui.runtime.LocalWerewolfIcons',
    'dev.werewolfui.runtime.LocalWerewolfStrings',
    'dev.werewolfui.runtime.WerewolfMessageListLabels',
    'dev.werewolfui.runtime.WerewolfMessageListTypingUser',
    'dev.werewolfui.runtime.WerewolfMessageScroll',
    'dev.werewolfui.runtime.WerewolfTypingDots',
    'dev.werewolfui.runtime.rememberReduceMotion',
    'dev.werewolfui.runtime.toCubicBezierEasing',
    'dev.werewolfui.runtime.werewolfConversationTextStyle',
    'dev.werewolfui.runtime.werewolfIconMdFrame',
  ];

  const viewportRadius = messageListToken(ir, 'viewport', 'border-radius');
  const contentGap = messageListToken(ir, 'content', 'gap');
  const contentPadding = messageListToken(ir, 'content', 'padding');
  const typingGap = messageListToken(ir, 'typing', 'gap');
  const typingDurationMs = messageListToken(ir, 'typing', 'transition-duration');
  const typingEasing = messageListToken(ir, 'typing', 'transition-timing-function');
  const bubblePaddingBlock = messageListToken(ir, 'typingBubble', 'padding-block');
  const bubblePaddingInline = messageListToken(ir, 'typingBubble', 'padding-inline');
  const bubbleGap = messageListToken(ir, 'typingBubble', 'gap');
  const bubbleRadius = messageListToken(ir, 'typingBubble', 'border-radius');
  const bubbleBorderWidth = messageListToken(ir, 'typingBubble', 'border-width');
  const bubbleBorderColor = messageListToken(ir, 'typingBubble', 'border-color');
  const bubbleBackground = messageListToken(ir, 'typingBubble', 'background-color');
  const bubbleColor = messageListToken(ir, 'typingBubble', 'color');
  const typingTextFontSize = messageListToken(ir, 'typingText', 'font-size');
  const typingTextColor = messageListToken(ir, 'typingText', 'color');
  const jumpDurationMs = messageListToken(ir, 'jump', 'transition-duration');
  const jumpEasing = messageListToken(ir, 'jump', 'transition-timing-function');

  const body = [
    'enum class WerewolfMessageListTypingVariant {',
    `${indent(1)}Default,`,
    `${indent(1)}Plain,`,
    '}',
    '',
    '@Composable',
    'fun WerewolfMessageList(',
    `${indent(1)}label: String,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}typing: Boolean = false,`,
    `${indent(1)}typingUsers: List<WerewolfMessageListTypingUser> = emptyList(),`,
    `${indent(1)}typingLabel: String? = null,`,
    `${indent(1)}typingAvatar: (@Composable () -> Unit)? = null,`,
    `${indent(1)}typingVariant: WerewolfMessageListTypingVariant = WerewolfMessageListTypingVariant.Default,`,
    `${indent(1)}stickToBottom: Boolean = true,`,
    `${indent(1)}labels: WerewolfMessageListLabels = WerewolfMessageListLabels.from(LocalWerewolfStrings.current),`,
    `${indent(1)}content: @Composable ColumnScope.() -> Unit,`,
    ') {',
    `${indent(1)}val t = LocalWerewolf.current`,
    `${indent(1)}val icons = LocalWerewolfIcons.current`,
    `${indent(1)}val reduced = rememberReduceMotion()`,
    `${indent(1)}val isTyping = typing || typingUsers.isNotEmpty()`,
    `${indent(1)}val typingNames = typingUsers.map { it.name }`,
    `${indent(1)}val typingWords = typingLabel ?: labels.typing(typingNames)`,
    `${indent(1)}val typingAvatars = typingUsers.mapNotNull { it.avatar }`,
    `${indent(1)}val dotsHeight = with(LocalDensity.current) { t.lineHeightSm.toDp() }`,
    `${indent(1)}val typingTextStyle = werewolfConversationTextStyle(${typingTextFontSize}, smallLineHeight = true).copy(color = ${typingTextColor})`,
    `${indent(1)}WerewolfMessageScroll(`,
    `${indent(2)}label = label,`,
    `${indent(2)}modifier = modifier,`,
    `${indent(2)}stickToBottom = stickToBottom,`,
    `${indent(2)}contentGap = ${contentGap},`,
    `${indent(2)}contentPadding = ${contentPadding},`,
    `${indent(2)}viewportCornerRadius = ${viewportRadius},`,
    `${indent(2)}jumpPadding = ${contentPadding},`,
    `${indent(2)}jumpDurationMs = ${jumpDurationMs},`,
    `${indent(2)}jumpEasing = ${jumpEasing},`,
    `${indent(2)}jumpButton = { jump ->`,
    `${indent(3)}WerewolfButton(`,
    `${indent(4)}onClick = jump,`,
    `${indent(4)}variant = WerewolfButtonVariant.Secondary,`,
    `${indent(4)}size = WerewolfButtonSize.Sm,`,
    `${indent(4)}iconOnly = true,`,
    `${indent(4)}accessibilityLabel = labels.jumpToLatest,`,
    `${indent(3)}) {`,
    `${indent(4)}Image(`,
    `${indent(5)}imageVector = icons.arrowDown,`,
    `${indent(5)}contentDescription = null,`,
    `${indent(5)}colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current),`,
    `${indent(5)}modifier = Modifier.werewolfIconMdFrame(),`,
    `${indent(4)})`,
    `${indent(3)}}`,
    `${indent(2)}},`,
    `${indent(1)}) {`,
    `${indent(2)}content()`,
    `${indent(2)}AnimatedVisibility(`,
    `${indent(3)}visible = isTyping,`,
    `${indent(3)}enter = fadeIn(if (reduced) snap() else tween(durationMillis = ${typingDurationMs}, easing = ${typingEasing}.toCubicBezierEasing())),`,
    `${indent(3)}exit = fadeOut(if (reduced) snap() else tween(durationMillis = ${typingDurationMs}, easing = ${typingEasing}.toCubicBezierEasing())),`,
    `${indent(2)}) {`,
    `${indent(3)}Row(`,
    `${indent(4)}modifier = Modifier.semantics(mergeDescendants = true) {`,
    `${indent(5)}contentDescription = typingWords`,
    `${indent(5)}liveRegion = LiveRegionMode.Polite`,
    `${indent(4)}},`,
    `${indent(4)}horizontalArrangement = Arrangement.spacedBy(${typingGap}),`,
    `${indent(4)}verticalAlignment = Alignment.Top,`,
    `${indent(3)}) {`,
    `${indent(4)}if (typingAvatar != null || typingAvatars.isNotEmpty()) {`,
    `${indent(5)}Box(modifier = Modifier.widthIn(min = t.spacing2xl), contentAlignment = Alignment.TopCenter) {`,
    `${indent(6)}when {`,
    `${indent(7)}typingAvatar != null -> typingAvatar()`,
    `${indent(7)}typingAvatars.size > 1 -> WerewolfAvatarStack(count = typingAvatars.size, size = WerewolfAvatarStackSize.Sm) { index -> typingAvatars[index]() }`,
    `${indent(7)}else -> typingAvatars.first()()`,
    `${indent(6)}}`,
    `${indent(5)}}`,
    `${indent(4)}}`,
    `${indent(4)}Row(`,
    `${indent(5)}horizontalArrangement = Arrangement.spacedBy(${typingGap}),`,
    `${indent(5)}verticalAlignment = Alignment.CenterVertically,`,
    `${indent(4)}) {`,
    `${indent(4)}val bubbleModifier = if (typingVariant == WerewolfMessageListTypingVariant.Plain) {`,
    `${indent(5)}Modifier.padding(vertical = ${bubblePaddingBlock})`,
    `${indent(4)}} else {`,
    `${indent(5)}val shape = werewolfCornerShape(${bubbleRadius})`,
    `${indent(5)}Modifier`,
    `${indent(6)}.background(color = ${bubbleBackground}, shape = shape)`,
    `${indent(6)}.border(width = ${bubbleBorderWidth}, color = ${bubbleBorderColor}, shape = shape)`,
    `${indent(6)}.padding(horizontal = ${bubblePaddingInline}, vertical = ${bubblePaddingBlock})`,
    `${indent(4)}}`,
    `${indent(4)}Box(modifier = bubbleModifier, contentAlignment = Alignment.Center) {`,
    `${indent(5)}CompositionLocalProvider(LocalWerewolfContentColor provides ${bubbleColor}) {`,
    `${indent(6)}WerewolfTypingDots(modifier = Modifier.height(dotsHeight), spacing = ${bubbleGap}, dotSize = t.spacingXs + t.spacing2xs)`,
    `${indent(5)}}`,
    `${indent(4)}}`,
    `${indent(4)}if (typingNames.isNotEmpty()) {`,
    `${indent(5)}BasicText(`,
    `${indent(6)}text = typingWords,`,
    `${indent(6)}style = typingTextStyle,`,
    `${indent(6)}maxLines = 1,`,
    `${indent(6)}overflow = TextOverflow.Ellipsis,`,
    `${indent(5)})`,
    `${indent(4)}}`,
    `${indent(4)}}`,
    `${indent(3)}}`,
    `${indent(2)}}`,
    `${indent(1)}}`,
    '}',
  ];

  return {
    path: 'android/WerewolfMessageList.kt',
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body,
    }),
    warnings: [],
  };
}

function emitComposer(ir, version) {
  const maxRowsDefault = Number(ir.props?.maxRows?.default ?? 8);
  const autoFocusDefault = ir.props?.autoFocus?.default === true;
  const pendingDefault = ir.props?.pending?.default === true;
  const disabledDefault = ir.props?.disabled?.default === true;
  const sendLabelDefault = 'LocalWerewolfStrings.current.send';
  const stopLabelDefault = 'LocalWerewolfStrings.current.stop';
  const replyingToLabelDefault = 'LocalWerewolfStrings.current.replyingTo';
  const cancelReplyLabelDefault = 'LocalWerewolfStrings.current.cancelReply';

  const imports = [
    'androidx.compose.animation.AnimatedVisibility',
    'androidx.compose.animation.EnterTransition',
    'androidx.compose.animation.ExitTransition',
    'androidx.compose.animation.animateColorAsState',
    'androidx.compose.animation.core.snap',
    'androidx.compose.animation.core.tween',
    'androidx.compose.animation.fadeIn',
    'androidx.compose.animation.fadeOut',
    'androidx.compose.foundation.Image',
    'androidx.compose.foundation.background',
    'androidx.compose.foundation.border',
    'androidx.compose.foundation.clickable',
    'androidx.compose.foundation.hoverable',
    'androidx.compose.foundation.interaction.MutableInteractionSource',
    'androidx.compose.foundation.interaction.collectIsFocusedAsState',
    'androidx.compose.foundation.interaction.collectIsHoveredAsState',
    'androidx.compose.foundation.layout.Arrangement',
    'androidx.compose.foundation.layout.Box',
    'androidx.compose.foundation.layout.Column',
    'androidx.compose.foundation.layout.IntrinsicSize',
    'androidx.compose.foundation.layout.Row',
    'androidx.compose.foundation.layout.Spacer',
    'androidx.compose.foundation.layout.fillMaxHeight',
    'androidx.compose.foundation.layout.fillMaxWidth',
    'androidx.compose.foundation.layout.height',
    'androidx.compose.foundation.layout.padding',
    'androidx.compose.foundation.layout.size',
    'androidx.compose.foundation.layout.width',
    'androidx.compose.foundation.text.BasicText',
    'androidx.compose.foundation.text.BasicTextField',
    'androidx.compose.foundation.text.KeyboardActions',
    'androidx.compose.foundation.text.KeyboardOptions',
    'androidx.compose.runtime.Composable',
    'androidx.compose.runtime.LaunchedEffect',
    'androidx.compose.runtime.getValue',
    'androidx.compose.runtime.mutableStateOf',
    'androidx.compose.runtime.remember',
    'androidx.compose.runtime.setValue',
    'androidx.compose.ui.Alignment',
    'androidx.compose.ui.Modifier',
    'androidx.compose.ui.focus.FocusRequester',
    'androidx.compose.ui.focus.focusRequester',
    'androidx.compose.ui.graphics.Color',
    'androidx.compose.ui.graphics.ColorFilter',
    'androidx.compose.ui.graphics.SolidColor',
    'androidx.compose.ui.semantics.contentDescription',
    'androidx.compose.ui.semantics.semantics',
    'androidx.compose.ui.text.TextStyle',
    'androidx.compose.ui.text.input.ImeAction',
    'androidx.compose.ui.text.style.TextOverflow',
    'dev.werewolfui.runtime.LocalWerewolf',
    'dev.werewolfui.runtime.LocalWerewolfContentColor',
    'dev.werewolfui.runtime.LocalWerewolfFonts',
    'dev.werewolfui.runtime.LocalWerewolfIcons',
    'dev.werewolfui.runtime.LocalWerewolfStrings',
    'dev.werewolfui.runtime.LocalWerewolfTextStyle',
    'dev.werewolfui.runtime.WerewolfFontRole',
    'dev.werewolfui.runtime.rememberReduceMotion',
    'dev.werewolfui.runtime.toCubicBezierEasing',
    'dev.werewolfui.runtime.werewolfCornerShape',
    'dev.werewolfui.runtime.werewolfBorder',
    'dev.werewolfui.runtime.werewolfInsetShadow',
    'dev.werewolfui.runtime.werewolfRing',
    'dev.werewolfui.runtime.werewolfShadow',
    'dev.werewolfui.runtime.werewolfFontWeight',
    'dev.werewolfui.runtime.werewolfHitArea',
    'dev.werewolfui.runtime.werewolfShadow',
  ];

  const body = [
    'data class WerewolfComposerReply(',
    `${indent(1)}val author: String,`,
    `${indent(1)}val text: String,`,
    ')',
    '',
    '@Composable',
    'fun WerewolfComposer(',
    `${indent(1)}label: String,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}value: String? = null,`,
    `${indent(1)}defaultValue: String = "",`,
    `${indent(1)}onValueChange: ((String) -> Unit)? = null,`,
    `${indent(1)}onSubmit: ((String) -> Unit)? = null,`,
    `${indent(1)}placeholder: String = "",`,
    `${indent(1)}canSubmit: Boolean? = null,`,
    `${indent(1)}pending: Boolean = ${pendingDefault},`,
    `${indent(1)}onStop: (() -> Unit)? = null,`,
    `${indent(1)}enabled: Boolean = ${!disabledDefault},`,
    `${indent(1)}maxRows: Int = ${maxRowsDefault},`,
    `${indent(1)}autoFocus: Boolean = ${autoFocusDefault},`,
    `${indent(1)}actions: (@Composable () -> Unit)? = null,`,
    `${indent(1)}attachments: (@Composable () -> Unit)? = null,`,
    `${indent(1)}replyTo: WerewolfComposerReply? = null,`,
    `${indent(1)}onCancelReply: (() -> Unit)? = null,`,
    `${indent(1)}sendLabel: String = ${sendLabelDefault},`,
    `${indent(1)}stopLabel: String = ${stopLabelDefault},`,
    `${indent(1)}replyingToLabel: String = ${replyingToLabelDefault},`,
    `${indent(1)}cancelReplyLabel: String = ${cancelReplyLabelDefault},`,
    ') {',
    `${indent(1)}val t = LocalWerewolf.current`,
    `${indent(1)}val fonts = LocalWerewolfFonts.current`,
    `${indent(1)}val icons = LocalWerewolfIcons.current`,
    `${indent(1)}val reduced = rememberReduceMotion()`,
    `${indent(1)}val rootFontFamily = t.fontFamilySans`,
    `${indent(1)}var internalText by remember { mutableStateOf(defaultValue) }`,
    `${indent(1)}val currentText = value ?: internalText`,
    `${indent(1)}val isControlled = value != null`,
    `${indent(1)}val sendable = enabled && !pending && (canSubmit ?: currentText.isNotBlank())`,
    `${indent(1)}val stoppable = pending && onStop != null && enabled`,
    `${indent(1)}val interactionSource = remember { MutableInteractionSource() }`,
    `${indent(1)}val hovered by interactionSource.collectIsHoveredAsState()`,
    `${indent(1)}val focused by interactionSource.collectIsFocusedAsState()`,
    `${indent(1)}val fieldFocus = remember { FocusRequester() }`,
    `${indent(1)}LaunchedEffect(autoFocus, enabled) {`,
    `${indent(2)}if (autoFocus && enabled) fieldFocus.requestFocus()`,
    `${indent(1)}}`,
    `${indent(1)}val targetBorderColor = when {`,
    `${indent(2)}!enabled -> t.colorBorderStrong`,
    `${indent(2)}focused -> t.colorFocusRing`,
    `${indent(2)}hovered -> t.colorBorderControl`,
    `${indent(2)}else -> t.colorBorderStrong`,
    `${indent(1)}}`,
    `${indent(1)}val animatedBorderColor by animateColorAsState(`,
    `${indent(2)}targetValue = targetBorderColor,`,
    `${indent(2)}animationSpec = if (reduced) snap() else tween(durationMillis = t.durationFastMs, easing = t.easeStandard.toCubicBezierEasing()),`,
    `${indent(2)}label = "composer-border",`,
    `${indent(1)})`,
    `${indent(1)}val ringColor = if (focused && enabled) t.colorBorder else null`,
    `${indent(1)}val ringWidth = if (focused && enabled) t.outlineOffsetFocusRing + t.outlineWidthFocusRing else null`,
    `${indent(1)}val rootShadows = if (focused && enabled) t.shadowGlowAccent else null`,
    `${indent(1)}val rootFill = when {`,
    `${indent(2)}!enabled -> Color.Transparent`,
    `${indent(2)}focused -> t.colorBackgroundRaised`,
    `${indent(2)}else -> t.colorBackgroundWell`,
    `${indent(1)}}`,
    `${indent(1)}val inputColor = if (enabled) t.colorTextPrimary else t.colorTextDisabled`,
    `${indent(1)}val placeholderColor = if (enabled) t.colorTextSecondary else t.colorTextDisabled`,
    `${indent(1)}val rootShape = werewolfCornerShape(t.radiusContainer)`,
    `${indent(1)}fun send() {`,
    `${indent(2)}if (!sendable) return`,
    `${indent(2)}val textToSend = currentText`,
    `${indent(2)}onSubmit?.invoke(textToSend)`,
    `${indent(2)}if (!isControlled) internalText = ""`,
    `${indent(2)}fieldFocus.requestFocus()`,
    `${indent(1)}}`,
    `${indent(1)}val inputStyle = LocalWerewolfTextStyle.current.merge(`,
    `${indent(2)}TextStyle(`,
    `${indent(3)}color = inputColor,`,
    `${indent(3)}fontFamily = fonts.resolve(WerewolfFontRole.Sans),`,
    `${indent(3)}fontSize = t.fontSizeInput,`,
    `${indent(3)}lineHeight = t.bodyLeading,`,
    `${indent(2)})`,
    `${indent(1)})`,
    `${indent(1)}val placeholderStyle = LocalWerewolfTextStyle.current.merge(`,
    `${indent(2)}TextStyle(`,
    `${indent(3)}color = placeholderColor,`,
    `${indent(3)}fontFamily = fonts.resolve(WerewolfFontRole.Sans),`,
    `${indent(3)}fontSize = t.fontSizeInput,`,
    `${indent(3)}lineHeight = t.bodyLeading,`,
    `${indent(2)})`,
    `${indent(1)})`,
    `${indent(1)}val replyAuthorStyle = LocalWerewolfTextStyle.current.merge(`,
    `${indent(2)}TextStyle(`,
    `${indent(3)}color = t.colorTextSecondary,`,
    `${indent(3)}fontFamily = fonts.resolve(WerewolfFontRole.Sans),`,
    `${indent(3)}fontSize = t.fontSizeXs,`,
    `${indent(3)}fontWeight = werewolfFontWeight(t.fontWeightMedium),`,
    `${indent(2)})`,
    `${indent(1)})`,
    `${indent(1)}val replyTextStyle = LocalWerewolfTextStyle.current.merge(`,
    `${indent(2)}TextStyle(`,
    `${indent(3)}color = t.colorTextTertiary,`,
    `${indent(3)}fontFamily = fonts.resolve(WerewolfFontRole.Sans),`,
    `${indent(3)}fontSize = t.fontSizeXs,`,
    `${indent(2)})`,
    `${indent(1)})`,
    `${indent(1)}Column(`,
    `${indent(2)}modifier = modifier`,
    `${indent(3)}.fillMaxWidth()`,
    `${indent(3)}.werewolfShadow(rootShadows, rootShape)`,
    `${indent(3)}.background(rootFill, rootShape)`,
    `${indent(3)}.werewolfInsetShadow(rootShadows, rootShape, t.borderWidth)`,
    `${indent(3)}.werewolfBorder(t.borderWidth, animatedBorderColor, rootShape, dashed = !enabled)`,
    `${indent(3)}.werewolfRing(ringColor, ringWidth, rootShape)`,
    `${indent(3)}.hoverable(interactionSource = interactionSource, enabled = enabled)`,
    `${indent(3)}.clickable(interactionSource = remember { MutableInteractionSource() }, indication = null, enabled = enabled) { fieldFocus.requestFocus() }`,
    `${indent(3)}.werewolfHitArea()`,
    `${indent(3)}.padding(horizontal = t.spacingMd, vertical = t.spacingSm),`,
    `${indent(2)}verticalArrangement = Arrangement.spacedBy(t.spacingSm),`,
    `${indent(1)}) {`,
    `${indent(2)}AnimatedVisibility(`,
    `${indent(3)}visible = replyTo != null,`,
    `${indent(3)}enter = if (reduced) EnterTransition.None else fadeIn(tween(durationMillis = t.durationFastMs, easing = t.easeEnter.toCubicBezierEasing())),`,
    `${indent(3)}exit = if (reduced) ExitTransition.None else fadeOut(tween(durationMillis = t.durationFastMs, easing = t.easeEnter.toCubicBezierEasing())),`,
    `${indent(2)}) {`,
    `${indent(3)}if (replyTo != null) {`,
    `${indent(4)}Row(`,
    `${indent(5)}modifier = Modifier.fillMaxWidth().height(IntrinsicSize.Min),`,
    `${indent(5)}verticalAlignment = Alignment.CenterVertically,`,
    `${indent(5)}horizontalArrangement = Arrangement.spacedBy(t.spacingSm),`,
    `${indent(4)}) {`,
    `${indent(5)}Box(modifier = Modifier.width(t.borderWidth).fillMaxHeight().background(t.colorBorderStrong))`,
    `${indent(5)}Image(`,
    `${indent(6)}imageVector = icons.arrowBackUp,`,
    `${indent(6)}contentDescription = null,`,
    `${indent(6)}colorFilter = ColorFilter.tint(t.colorIconSecondary),`,
    `${indent(6)}modifier = Modifier.size(t.sizeIconMd),`,
    `${indent(5)})`,
    `${indent(5)}Column(modifier = Modifier.weight(1f)) {`,
    `${indent(6)}BasicText(text = replyTo.author, style = replyAuthorStyle, maxLines = 1, overflow = TextOverflow.Ellipsis)`,
    `${indent(6)}BasicText(text = replyTo.text, style = replyTextStyle, maxLines = 1, overflow = TextOverflow.Ellipsis)`,
    `${indent(5)}}`,
    `${indent(5)}if (onCancelReply != null) {`,
    `${indent(6)}WerewolfButton(`,
    `${indent(7)}onClick = onCancelReply,`,
    `${indent(7)}iconOnly = true,`,
    `${indent(7)}accessibilityLabel = cancelReplyLabel,`,
    `${indent(7)}enabled = enabled,`,
    `${indent(7)}size = WerewolfButtonSize.Sm,`,
    `${indent(7)}variant = WerewolfButtonVariant.Ghost,`,
    `${indent(6)}) {`,
    `${indent(7)}Image(`,
    `${indent(8)}imageVector = icons.x,`,
    `${indent(8)}contentDescription = null,`,
    `${indent(8)}colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current),`,
    `${indent(8)}modifier = Modifier.size(t.sizeIconMd),`,
    `${indent(7)})`,
    `${indent(6)}}`,
    `${indent(5)}}`,
    `${indent(4)}}`,
    `${indent(3)}}`,
    `${indent(2)}}`,
    `${indent(2)}if (attachments != null) {`,
    `${indent(3)}Box(modifier = Modifier.fillMaxWidth()) { attachments() }`,
    `${indent(2)}}`,
    `${indent(2)}BasicTextField(`,
    `${indent(3)}value = currentText,`,
    `${indent(3)}onValueChange = { next -> if (!isControlled) internalText = next; onValueChange?.invoke(next) },`,
    `${indent(3)}modifier = Modifier`,
    `${indent(4)}.fillMaxWidth()`,
    `${indent(4)}.focusRequester(fieldFocus)`,
    `${indent(4)}.semantics { contentDescription = if (replyTo != null) "$label, $replyingToLabel ${'$'}{replyTo.author}: ${'$'}{replyTo.text}" else label },`,
    `${indent(3)}enabled = enabled,`,
    `${indent(3)}textStyle = inputStyle,`,
    `${indent(3)}cursorBrush = SolidColor(t.colorTextPrimary),`,
    `${indent(3)}singleLine = false,`,
    `${indent(3)}minLines = 1,`,
    `${indent(3)}maxLines = maxRows.coerceAtLeast(1),`,
    `${indent(3)}keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),`,
    `${indent(3)}keyboardActions = KeyboardActions(onSend = { if (sendable) send() }),`,
    `${indent(3)}interactionSource = interactionSource,`,
    `${indent(3)}decorationBox = { inner ->`,
    `${indent(4)}Box {`,
    `${indent(5)}if (currentText.isEmpty() && placeholder.isNotEmpty()) {`,
    `${indent(6)}BasicText(text = placeholder, style = placeholderStyle)`,
    `${indent(5)}}`,
    `${indent(5)}inner()`,
    `${indent(4)}}`,
    `${indent(3)}},`,
    `${indent(2)})`,
    `${indent(2)}Row(`,
    `${indent(3)}modifier = Modifier.fillMaxWidth(),`,
    `${indent(3)}verticalAlignment = Alignment.CenterVertically,`,
    `${indent(3)}horizontalArrangement = Arrangement.spacedBy(t.spacingSm),`,
    `${indent(2)}) {`,
    `${indent(3)}if (actions != null) {`,
    `${indent(4)}Row(`,
    `${indent(5)}modifier = Modifier.weight(1f),`,
    `${indent(5)}verticalAlignment = Alignment.CenterVertically,`,
    `${indent(5)}horizontalArrangement = Arrangement.spacedBy(t.spacing2xs),`,
    `${indent(4)}) { actions() }`,
    `${indent(3)}} else {`,
    `${indent(4)}Spacer(modifier = Modifier.weight(1f))`,
    `${indent(3)}}`,
    `${indent(3)}if (stoppable) {`,
    `${indent(4)}WerewolfButton(`,
    `${indent(5)}onClick = { onStop?.invoke() },`,
    `${indent(5)}iconOnly = true,`,
    `${indent(5)}accessibilityLabel = stopLabel,`,
    `${indent(5)}size = WerewolfButtonSize.Sm,`,
    `${indent(5)}variant = WerewolfButtonVariant.Secondary,`,
    `${indent(4)}) {`,
    `${indent(5)}Image(`,
    `${indent(6)}imageVector = icons.stop,`,
    `${indent(6)}contentDescription = null,`,
    `${indent(6)}colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current),`,
    `${indent(6)}modifier = Modifier.size(t.sizeIconMd),`,
    `${indent(5)})`,
    `${indent(4)}}`,
    `${indent(3)}} else {`,
    `${indent(4)}WerewolfButton(`,
    `${indent(5)}onClick = { send() },`,
    `${indent(5)}iconOnly = true,`,
    `${indent(5)}accessibilityLabel = sendLabel,`,
    `${indent(5)}enabled = sendable,`,
    `${indent(5)}size = WerewolfButtonSize.Sm,`,
    `${indent(5)}variant = WerewolfButtonVariant.Solid,`,
    `${indent(4)}) {`,
    `${indent(5)}Image(`,
    `${indent(6)}imageVector = icons.send,`,
    `${indent(6)}contentDescription = null,`,
    `${indent(6)}colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current),`,
    `${indent(6)}modifier = Modifier.size(t.sizeIconMd),`,
    `${indent(5)})`,
    `${indent(4)}}`,
    `${indent(3)}}`,
    `${indent(2)}}`,
    `${indent(1)}}`,
    '}',
  ];

  return {
    path: 'android/WerewolfComposer.kt',
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body,
    }),
    warnings: [],
  };
}

function wave7Token(source, match, part, property, fallback) {
  const combination = source.combinations.find((entry) =>
    Object.entries(match).every(([key, value]) => entry[key] === value),
  );
  const bindings = (combination?.bindings ?? []).filter((entry) => entry.part === part && entry.property === property);
  const binding = bindings[bindings.length - 1];
  if (!binding?.token) return fallback;
  return tokenReference(binding.token, { platform: 'kotlin', type: binding.type });
}

function emitCollapsible(source, version) {
  const typeName = publicType(source.name);
  const imports = [
    'androidx.compose.runtime.Composable',
    'androidx.compose.ui.Modifier',
    'dev.werewolfui.runtime.LocalWerewolf',
    'dev.werewolfui.runtime.WerewolfCollapsibleHost',
    'dev.werewolfui.runtime.WerewolfCollapsibleStyle',
    'dev.werewolfui.runtime.rememberReduceMotion',
  ];
  const styleBlock = [
    `${indent(1)}val t = LocalWerewolf.current`,
    `${indent(1)}rememberReduceMotion()`,
    `${indent(1)}${wave7Token(source, { state: 'default' }, 'trigger', 'font-family', 't.fontFamilySans')}.let {}`,
    `${indent(1)}val style = WerewolfCollapsibleStyle(`,
    `${indent(2)}triggerMinHeight = ${wave7Token(source, { state: 'default' }, 'trigger', 'min-height', 't.sizeElementSm')},`,
    `${indent(2)}triggerPaddingInline = ${wave7Token(source, { state: 'default' }, 'trigger', 'padding-inline', 't.spacingSm')},`,
    `${indent(2)}triggerPaddingBlock = ${wave7Token(source, { state: 'default' }, 'trigger', 'padding-block', 't.spacingXs')},`,
    `${indent(2)}triggerGap = ${wave7Token(source, { state: 'default' }, 'trigger', 'gap', 't.spacingXs')},`,
    `${indent(2)}triggerRadius = ${wave7Token(source, { state: 'default' }, 'trigger', 'border-radius', 't.radiusElement')},`,
    `${indent(2)}triggerFontSize = ${wave7Token(source, { state: 'default' }, 'trigger', 'font-size', 't.fontSizeSm')},`,
    `${indent(2)}triggerFontWeight = ${wave7Token(source, { state: 'default' }, 'trigger', 'font-weight', 't.fontWeightMedium')},`,
    `${indent(2)}triggerColor = ${wave7Token(source, { state: 'default' }, 'trigger', 'color', 't.colorTextPrimary')},`,
    `${indent(2)}triggerDisabledColor = ${wave7Token(source, { state: 'disabled' }, 'trigger', 'color', 't.colorTextDisabled')},`,
    `${indent(2)}triggerHoverOverlay = ${wave7Token(source, { state: 'hover' }, 'trigger', 'overlay', 't.colorOverlayHover')},`,
    `${indent(2)}triggerPressedOverlay = ${wave7Token(source, { state: 'pressed' }, 'trigger', 'overlay', 't.colorOverlayPressed')},`,
    `${indent(2)}triggerScalePressed = ${wave7Token(source, { state: 'pressed' }, 'trigger', 'scale', 't.scalePressed')},`,
    `${indent(2)}triggerTransitionDurationMs = ${wave7Token(source, { state: 'default' }, 'trigger', 'transition-duration', 't.durationFastMs')},`,
    `${indent(2)}triggerTransitionEasing = ${wave7Token(source, { state: 'default' }, 'trigger', 'transition-timing-function', 't.easeStandard')},`,
    `${indent(2)}iconColor = ${wave7Token(source, { state: 'default' }, 'icon', 'color', 't.colorIconSecondary')},`,
    `${indent(2)}iconDisabledColor = ${wave7Token(source, { state: 'disabled' }, 'icon', 'color', 't.colorIconDisabled')},`,
    `${indent(2)}focusRingColor = ${wave7Token(source, { state: 'focus-visible' }, 'trigger', 'outline-color', 't.colorFocusRing')},`,
    `${indent(2)}focusRingWidth = ${wave7Token(source, { state: 'focus-visible' }, 'trigger', 'outline-width', 't.outlineWidthFocusRing')},`,
    `${indent(2)}focusRingOffset = ${wave7Token(source, { state: 'focus-visible' }, 'trigger', 'outline-offset', 't.outlineOffsetFocusRing')},`,
    `${indent(2)}contentFontSize = ${wave7Token(source, { state: 'default' }, 'content', 'font-size', 't.fontSizeSm')},`,
    `${indent(2)}contentColor = ${wave7Token(source, { state: 'default' }, 'content', 'color', 't.colorTextSecondary')},`,
    `${indent(2)}contentTransitionDurationMs = ${wave7Token(source, { state: 'default' }, 'content', 'transition-duration', 't.durationMediumMs')},`,
    `${indent(2)}contentTransitionEasing = ${wave7Token(source, { state: 'default' }, 'content', 'transition-timing-function', 't.easeEnter')},`,
    `${indent(2)}bodyPaddingBlock = ${wave7Token(source, { state: 'default' }, 'body', 'padding-block', 't.spacingSm')},`,
    `${indent(1)})`,
  ];
  const body = [
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}open: Boolean,`,
    `${indent(1)}onOpenChange: (Boolean) -> Unit,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}enabled: Boolean = true,`,
    `${indent(1)}trigger: @Composable (Boolean) -> Unit,`,
    `${indent(1)}content: @Composable () -> Unit,`,
    ') {',
    `${indent(1)}WerewolfCollapsibleHost(`,
    `${indent(2)}open = open,`,
    `${indent(2)}defaultOpen = open,`,
    `${indent(2)}onOpenChange = onOpenChange,`,
    `${indent(2)}enabled = enabled,`,
    `${indent(2)}style = collapsibleStyle(),`,
    `${indent(2)}modifier = modifier,`,
    `${indent(2)}trigger = trigger,`,
    `${indent(2)}content = content,`,
    `${indent(1)})`,
    '}',
    '',
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}defaultOpen: Boolean = false,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}enabled: Boolean = true,`,
    `${indent(1)}onOpenChange: ((Boolean) -> Unit)? = null,`,
    `${indent(1)}trigger: @Composable (Boolean) -> Unit,`,
    `${indent(1)}content: @Composable () -> Unit,`,
    ') {',
    `${indent(1)}WerewolfCollapsibleHost(`,
    `${indent(2)}open = null,`,
    `${indent(2)}defaultOpen = defaultOpen,`,
    `${indent(2)}onOpenChange = onOpenChange,`,
    `${indent(2)}enabled = enabled,`,
    `${indent(2)}style = collapsibleStyle(),`,
    `${indent(2)}modifier = modifier,`,
    `${indent(2)}trigger = trigger,`,
    `${indent(2)}content = content,`,
    `${indent(1)})`,
    '}',
    '',
    '@Composable',
    'private fun collapsibleStyle(): WerewolfCollapsibleStyle {',
    ...styleBlock,
    `${indent(1)}return style`,
    '}',
  ];
  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body,
    }),
    warnings: [],
  };
}

function emitCopyButton(source, version) {
  const typeName = publicType(source.name);
  const timeoutDefault = Number(source.props?.timeout?.default ?? 2000);
  const iconOnlyDefault = source.props?.iconOnly?.default !== false;
  const variants = source.props?.variant?.values ?? ['ghost', 'secondary', 'soft'];
  const sizes = source.props?.size?.values ?? ['sm', 'md', 'lg', 'xl'];
  const imports = [
    'androidx.compose.runtime.Composable',
    'androidx.compose.ui.Modifier',
    'androidx.compose.ui.graphics.Color',
    'dev.werewolfui.runtime.LocalWerewolf',
    'dev.werewolfui.runtime.WerewolfCopyButtonHost',
    'dev.werewolfui.runtime.WerewolfCopyButtonStyle',
    'dev.werewolfui.runtime.rememberReduceMotion',
  ];
  const body = [
    'enum class WerewolfCopyButtonVariant {',
    ...variants.map((v) => `${indent(1)}${kotlinEnumCase(v)},`),
    '}',
    '',
    'enum class WerewolfCopyButtonSize {',
    ...sizes.map((s) => `${indent(1)}${kotlinEnumCase(s)},`),
    '}',
    '',
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}value: String,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}label: String? = null,`,
    `${indent(1)}copiedLabel: String? = null,`,
    `${indent(1)}variant: WerewolfCopyButtonVariant = WerewolfCopyButtonVariant.Ghost,`,
    `${indent(1)}size: WerewolfCopyButtonSize = WerewolfCopyButtonSize.Md,`,
    `${indent(1)}iconOnly: Boolean = ${iconOnlyDefault},`,
    `${indent(1)}timeout: Int = ${timeoutDefault},`,
    `${indent(1)}enabled: Boolean = true,`,
    `${indent(1)}onCopy: ((String) -> Unit)? = null,`,
    ') {',
    `${indent(1)}val t = LocalWerewolf.current`,
    `${indent(1)}rememberReduceMotion()`,
    `${indent(1)}${wave7Token(source, { state: 'default', variant: 'ghost', size: 'md' }, 'root', 'font-family', 't.fontFamilySans')}.let {}`,
    `${indent(1)}val height = when (size) {`,
    ...sizes.map((s) => `${indent(2)}WerewolfCopyButtonSize.${kotlinEnumCase(s)} -> ${wave7Token(source, { state: 'default', variant: 'ghost', size: s }, 'root', 'height', 't.sizeElementMd')}`),
    `${indent(1)}}`,
    `${indent(1)}val paddingInline = when (size) {`,
    ...sizes.map((s) => `${indent(2)}WerewolfCopyButtonSize.${kotlinEnumCase(s)} -> ${wave7Token(source, { state: 'default', variant: 'ghost', size: s }, 'root', 'padding-inline', 't.spacingMd')}`),
    `${indent(1)}}`,
    `${indent(1)}val gap = when (size) {`,
    ...sizes.map((s) => `${indent(2)}WerewolfCopyButtonSize.${kotlinEnumCase(s)} -> ${wave7Token(source, { state: 'default', variant: 'ghost', size: s }, 'root', 'gap', 't.spacingSm')}`),
    `${indent(1)}}`,
    `${indent(1)}val fontSize = when (size) {`,
    ...sizes.map((s) => `${indent(2)}WerewolfCopyButtonSize.${kotlinEnumCase(s)} -> ${wave7Token(source, { state: 'default', variant: 'ghost', size: s }, 'root', 'font-size', 't.fontSizeSm')}`),
    `${indent(1)}}`,
    `${indent(1)}val iconWidth = when (size) {`,
    ...sizes.map((s) => `${indent(2)}WerewolfCopyButtonSize.${kotlinEnumCase(s)} -> ${wave7Token(source, { state: 'default', variant: 'ghost', size: s }, 'icon', 'width', 't.sizeIconMd')}`),
    `${indent(1)}}`,
    `${indent(1)}val iconHeight = when (size) {`,
    ...sizes.map((s) => `${indent(2)}WerewolfCopyButtonSize.${kotlinEnumCase(s)} -> ${wave7Token(source, { state: 'default', variant: 'ghost', size: s }, 'icon', 'height', 't.sizeIconMd')}`),
    `${indent(1)}}`,
    `${indent(1)}val backgroundColor = when (variant) {`,
    ...variants.map((v) => `${indent(2)}WerewolfCopyButtonVariant.${kotlinEnumCase(v)} -> ${wave7Token(source, { state: 'default', variant: v, size: 'md' }, 'root', 'background-color', 'Color.Transparent')}`),
    `${indent(1)}}`,
    `${indent(1)}val shadow = when (variant) {`,
    ...variants.map((v) => `${indent(2)}WerewolfCopyButtonVariant.${kotlinEnumCase(v)} -> ${wave7Token(source, { state: 'default', variant: v, size: 'md' }, 'root', 'box-shadow', 'null')}`),
    `${indent(1)}}`,
    `${indent(1)}val textColor = when (variant) {`,
    ...variants.map((v) => `${indent(2)}WerewolfCopyButtonVariant.${kotlinEnumCase(v)} -> ${wave7Token(source, { state: 'default', variant: v, size: 'md' }, 'root', 'color', 't.colorTextPrimary')}`),
    `${indent(1)}}`,
    `${indent(1)}val hoverTextColor = when (variant) {`,
    ...variants.map((v) => {
      const tc = wave7Token(source, { state: 'default', variant: v, size: 'md' }, 'root', 'color', 't.colorTextPrimary');
      return `${indent(2)}WerewolfCopyButtonVariant.${kotlinEnumCase(v)} -> ${wave7Token(source, { state: 'hover', variant: v, size: 'md' }, 'root', 'color', tc)}`;
    }),
    `${indent(1)}}`,
    `${indent(1)}val iconColor = when (variant) {`,
    ...variants.map((v) => `${indent(2)}WerewolfCopyButtonVariant.${kotlinEnumCase(v)} -> ${wave7Token(source, { state: 'default', variant: v, size: 'md' }, 'icon', 'color', 't.colorIconSecondary')}`),
    `${indent(1)}}`,
    `${indent(1)}val hoverIconColor = when (variant) {`,
    ...variants.map((v) => {
      const ic = wave7Token(source, { state: 'default', variant: v, size: 'md' }, 'icon', 'color', 't.colorIconSecondary');
      return `${indent(2)}WerewolfCopyButtonVariant.${kotlinEnumCase(v)} -> ${wave7Token(source, { state: 'hover', variant: v, size: 'md' }, 'icon', 'color', ic)}`;
    }),
    `${indent(1)}}`,
    `${indent(1)}val hoverOverlay = when (variant) {`,
    ...variants.map((v) => `${indent(2)}WerewolfCopyButtonVariant.${kotlinEnumCase(v)} -> ${wave7Token(source, { state: 'hover', variant: v, size: 'md' }, 'root', 'overlay', 't.colorOverlayHover')}`),
    `${indent(1)}}`,
    `${indent(1)}val pressedOverlay = when (variant) {`,
    ...variants.map((v) => `${indent(2)}WerewolfCopyButtonVariant.${kotlinEnumCase(v)} -> ${wave7Token(source, { state: 'pressed', variant: v, size: 'md' }, 'root', 'overlay', 't.colorOverlayPressed')}`),
    `${indent(1)}}`,
    `${indent(1)}val style = WerewolfCopyButtonStyle(`,
    `${indent(2)}borderRadius = ${wave7Token(source, { state: 'default', variant: 'ghost', size: 'md' }, 'root', 'border-radius', 't.radiusElement')},`,
    `${indent(2)}borderWidth = ${wave7Token(source, { state: 'default', variant: 'ghost', size: 'md' }, 'root', 'border-width', 't.borderWidth')},`,
    `${indent(2)}fontSize = fontSize,`,
    `${indent(2)}fontWeight = ${wave7Token(source, { state: 'default', variant: 'ghost', size: 'md' }, 'root', 'font-weight', 't.fontWeightMedium')},`,
    `${indent(2)}height = height,`,
    `${indent(2)}paddingInline = paddingInline,`,
    `${indent(2)}gap = gap,`,
    `${indent(2)}iconWidth = iconWidth,`,
    `${indent(2)}iconHeight = iconHeight,`,
    `${indent(2)}backgroundColor = backgroundColor,`,
    `${indent(2)}isSeated = variant == WerewolfCopyButtonVariant.Secondary,`,
    `${indent(2)}shadow = shadow,`,
    `${indent(2)}textColor = textColor,`,
    `${indent(2)}hoverTextColor = hoverTextColor,`,
    `${indent(2)}iconColor = iconColor,`,
    `${indent(2)}hoverIconColor = hoverIconColor,`,
    `${indent(2)}successColor = t.colorTextSuccess,`,
    `${indent(2)}disabledBackgroundColor = ${wave7Token(source, { state: 'disabled', variant: 'ghost', size: 'md' }, 'root', 'background-color', 't.colorBackgroundDisabled')},`,
    `${indent(2)}disabledTextColor = ${wave7Token(source, { state: 'disabled', variant: 'ghost', size: 'md' }, 'root', 'color', 't.colorTextDisabled')},`,
    `${indent(2)}disabledIconColor = ${wave7Token(source, { state: 'disabled', variant: 'ghost', size: 'md' }, 'icon', 'color', 't.colorIconDisabled')},`,
    `${indent(2)}hoverOverlay = hoverOverlay,`,
    `${indent(2)}pressedOverlay = pressedOverlay,`,
    `${indent(2)}scalePressed = ${wave7Token(source, { state: 'pressed', variant: 'ghost', size: 'md' }, 'root', 'scale', 't.scalePressed')},`,
    `${indent(2)}transitionDurationMs = ${wave7Token(source, { state: 'default', variant: 'ghost', size: 'md' }, 'root', 'transition-duration', 't.durationFastMs')},`,
    `${indent(2)}transitionEasing = ${wave7Token(source, { state: 'default', variant: 'ghost', size: 'md' }, 'root', 'transition-timing-function', 't.easeStandard')},`,
    `${indent(2)}focusRingColor = ${wave7Token(source, { state: 'focus-visible', variant: 'ghost', size: 'md' }, 'root', 'outline-color', 't.colorFocusRing')},`,
    `${indent(2)}focusRingWidth = ${wave7Token(source, { state: 'focus-visible', variant: 'ghost', size: 'md' }, 'root', 'outline-width', 't.outlineWidthFocusRing')},`,
    `${indent(2)}focusRingOffset = ${wave7Token(source, { state: 'focus-visible', variant: 'ghost', size: 'md' }, 'root', 'outline-offset', 't.outlineOffsetFocusRing')},`,
    `${indent(1)})`,
    `${indent(1)}WerewolfCopyButtonHost(`,
    `${indent(2)}value = value,`,
    `${indent(2)}label = label,`,
    `${indent(2)}copiedLabel = copiedLabel,`,
    `${indent(2)}iconOnly = iconOnly,`,
    `${indent(2)}timeout = timeout,`,
    `${indent(2)}enabled = enabled,`,
    `${indent(2)}onCopy = onCopy,`,
    `${indent(2)}style = style,`,
    `${indent(2)}modifier = modifier,`,
    `${indent(1)})`,
    '}',
  ];
  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body,
    }),
    warnings: [],
  };
}

function emitToolCall(source, version) {
  const typeName = publicType(source.name);
  const statuses = source.props?.status?.values ?? ['running', 'success', 'error'];
  const imports = [
    'androidx.compose.runtime.Composable',
    'androidx.compose.ui.Modifier',
    'dev.werewolfui.runtime.LocalWerewolf',
    'dev.werewolfui.runtime.LocalWerewolfStrings',
    'dev.werewolfui.runtime.WerewolfToolCallHost',
    'dev.werewolfui.runtime.WerewolfToolCallKind',
    'dev.werewolfui.runtime.WerewolfToolCallLabels',
    'dev.werewolfui.runtime.WerewolfToolCallStyle',
  ];
  const body = [
    'enum class WerewolfToolCallStatus {',
    ...statuses.map((s) => `${indent(1)}${kotlinEnumCase(s)},`),
    '}',
    '',
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}title: String,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}tool: String? = null,`,
    `${indent(1)}status: WerewolfToolCallStatus = WerewolfToolCallStatus.Success,`,
    `${indent(1)}duration: String? = null,`,
    `${indent(1)}input: String? = null,`,
    `${indent(1)}output: String? = null,`,
    `${indent(1)}open: Boolean? = null,`,
    `${indent(1)}defaultOpen: Boolean = false,`,
    `${indent(1)}onOpenChange: ((Boolean) -> Unit)? = null,`,
    `${indent(1)}labels: WerewolfToolCallLabels? = null,`,
    `${indent(1)}content: (@Composable () -> Unit)? = null,`,
    ') {',
    `${indent(1)}val t = LocalWerewolf.current`,
    `${indent(1)}val strings = LocalWerewolfStrings.current`,
    `${indent(1)}${wave7Token(source, { state: 'default', status: 'success' }, 'root', 'font-family', 't.fontFamilySans')}.let {}`,
    `${indent(1)}${wave7Token(source, { state: 'default', status: 'success' }, 'tool', 'font-family', 't.fontFamilyMono')}.let {}`,
    `${indent(1)}val kind = when (status) {`,
    ...statuses.map((s) => `${indent(2)}WerewolfToolCallStatus.${kotlinEnumCase(s)} -> WerewolfToolCallKind.${kotlinEnumCase(s)}`),
    `${indent(1)}}`,
    `${indent(1)}val statusColor = when (status) {`,
    ...statuses.map((s) => `${indent(2)}WerewolfToolCallStatus.${kotlinEnumCase(s)} -> ${wave7Token(source, { state: 'default', status: s }, 'status', 'color', 't.colorIconSecondary')}`),
    `${indent(1)}}`,
    `${indent(1)}val outputPayloadBorderColor = when (status) {`,
    ...statuses.map((s) => `${indent(2)}WerewolfToolCallStatus.${kotlinEnumCase(s)} -> ${wave7Token(source, { state: 'default', status: s }, 'payload', 'border-color', 't.colorBorder')}`),
    `${indent(1)}}`,
    `${indent(1)}val outputPayloadBackgroundColor = when (status) {`,
    ...statuses.map((s) => `${indent(2)}WerewolfToolCallStatus.${kotlinEnumCase(s)} -> ${wave7Token(source, { state: 'default', status: s }, 'payload', 'background-color', 't.colorBackgroundPage')}`),
    `${indent(1)}}`,
    `${indent(1)}val outputPayloadTextColor = when (status) {`,
    ...statuses.map((s) => `${indent(2)}WerewolfToolCallStatus.${kotlinEnumCase(s)} -> ${wave7Token(source, { state: 'default', status: s }, 'payload', 'color', 't.colorTextSecondary')}`),
    `${indent(1)}}`,
    `${indent(1)}val style = WerewolfToolCallStyle(`,
    `${indent(2)}rootBackgroundColor = ${wave7Token(source, { state: 'default', status: 'success' }, 'root', 'background-color', 't.colorBackgroundSunken')},`,
    `${indent(2)}rootBorderColor = ${wave7Token(source, { state: 'default', status: 'success' }, 'root', 'border-color', 't.colorBorder')},`,
    `${indent(2)}rootBorderWidth = ${wave7Token(source, { state: 'default', status: 'success' }, 'root', 'border-width', 't.borderWidth')},`,
    `${indent(2)}rootRadius = ${wave7Token(source, { state: 'default', status: 'success' }, 'root', 'border-radius', 't.radiusContainer')},`,
    `${indent(2)}rootTextColor = ${wave7Token(source, { state: 'default', status: 'success' }, 'root', 'color', 't.colorTextPrimary')},`,
    `${indent(2)}headerMinHeight = ${wave7Token(source, { state: 'default', status: 'success' }, 'header', 'min-height', 't.sizeElementMd')},`,
    `${indent(2)}headerPaddingInline = ${wave7Token(source, { state: 'default', status: 'success' }, 'header', 'padding-inline', 't.spacingMd')},`,
    `${indent(2)}headerPaddingBlock = ${wave7Token(source, { state: 'default', status: 'success' }, 'header', 'padding-block', 't.spacingSm')},`,
    `${indent(2)}headerGap = ${wave7Token(source, { state: 'default', status: 'success' }, 'header', 'gap', 't.spacingSm')},`,
    `${indent(2)}headerRadius = ${wave7Token(source, { state: 'default', status: 'success' }, 'header', 'border-radius', 't.radiusContainer')},`,
    `${indent(2)}headerHoverOverlay = ${wave7Token(source, { state: 'hover', status: 'success' }, 'header', 'overlay', 't.colorOverlayHover')},`,
    `${indent(2)}headerPressedOverlay = ${wave7Token(source, { state: 'pressed', status: 'success' }, 'header', 'overlay', 't.colorOverlayPressed')},`,
    `${indent(2)}headerTransitionDurationMs = ${wave7Token(source, { state: 'default', status: 'success' }, 'header', 'transition-duration', 't.durationFastMs')},`,
    `${indent(2)}headerTransitionEasing = ${wave7Token(source, { state: 'default', status: 'success' }, 'header', 'transition-timing-function', 't.easeStandard')},`,
    `${indent(2)}statusColor = statusColor,`,
    `${indent(2)}titleFontSize = ${wave7Token(source, { state: 'default', status: 'success' }, 'title', 'font-size', 't.fontSizeSm')},`,
    `${indent(2)}titleFontWeight = ${wave7Token(source, { state: 'default', status: 'success' }, 'title', 'font-weight', 't.fontWeightMedium')},`,
    `${indent(2)}titleColor = ${wave7Token(source, { state: 'default', status: 'success' }, 'title', 'color', 't.colorTextPrimary')},`,
    `${indent(2)}toolFontSize = ${wave7Token(source, { state: 'default', status: 'success' }, 'tool', 'font-size', 't.fontSizeXs')},`,
    `${indent(2)}toolColor = ${wave7Token(source, { state: 'default', status: 'success' }, 'tool', 'color', 't.colorTextTertiary')},`,
    `${indent(2)}durationFontSize = ${wave7Token(source, { state: 'default', status: 'success' }, 'duration', 'font-size', 't.fontSizeXs')},`,
    `${indent(2)}durationColor = ${wave7Token(source, { state: 'default', status: 'success' }, 'duration', 'color', 't.colorTextTertiary')},`,
    `${indent(2)}chevronColor = ${wave7Token(source, { state: 'default', status: 'success' }, 'chevron', 'color', 't.colorIconSecondary')},`,
    `${indent(2)}chevronTransitionDurationMs = ${wave7Token(source, { state: 'default', status: 'success' }, 'chevron', 'transition-duration', 't.durationMediumMs')},`,
    `${indent(2)}chevronTransitionEasing = ${wave7Token(source, { state: 'default', status: 'success' }, 'chevron', 'transition-timing-function', 't.easeStandard')},`,
    `${indent(2)}contentFontSize = ${wave7Token(source, { state: 'default', status: 'success' }, 'content', 'font-size', 't.fontSizeSm')},`,
    `${indent(2)}contentColor = ${wave7Token(source, { state: 'default', status: 'success' }, 'content', 'color', 't.colorTextSecondary')},`,
    `${indent(2)}contentTransitionDurationMs = ${wave7Token(source, { state: 'default', status: 'success' }, 'content', 'transition-duration', 't.durationMediumMs')},`,
    `${indent(2)}contentTransitionEasing = ${wave7Token(source, { state: 'default', status: 'success' }, 'content', 'transition-timing-function', 't.easeEnter')},`,
    `${indent(2)}bodyPadding = ${wave7Token(source, { state: 'default', status: 'success' }, 'body', 'padding', 't.spacingMd')},`,
    `${indent(2)}bodyGap = ${wave7Token(source, { state: 'default', status: 'success' }, 'body', 'gap', 't.spacingSm')},`,
    `${indent(2)}bodyBorderTopWidth = ${wave7Token(source, { state: 'default', status: 'success' }, 'body', 'border-top-width', 't.borderWidth')},`,
    `${indent(2)}bodyBorderColor = ${wave7Token(source, { state: 'default', status: 'success' }, 'body', 'border-color', 't.colorBorder')},`,
    `${indent(2)}labelFontSize = ${wave7Token(source, { state: 'default', status: 'success' }, 'label', 'font-size', 't.fontSizeXs')},`,
    `${indent(2)}labelFontWeight = ${wave7Token(source, { state: 'default', status: 'success' }, 'label', 'font-weight', 't.fontWeightMedium')},`,
    `${indent(2)}labelColor = ${wave7Token(source, { state: 'default', status: 'success' }, 'label', 'color', 't.colorTextSecondary')},`,
    `${indent(2)}payloadRadius = ${wave7Token(source, { state: 'default', status: 'success' }, 'payload', 'border-radius', 't.radiusInner')},`,
    `${indent(2)}payloadBorderWidth = ${wave7Token(source, { state: 'default', status: 'success' }, 'payload', 'border-width', 't.borderWidth')},`,
    `${indent(2)}payloadBorderColor = ${wave7Token(source, { state: 'default', status: 'success' }, 'payload', 'border-color', 't.colorBorder')},`,
    `${indent(2)}payloadBackgroundColor = ${wave7Token(source, { state: 'default', status: 'success' }, 'payload', 'background-color', 't.colorBackgroundPage')},`,
    `${indent(2)}payloadPaddingInline = ${wave7Token(source, { state: 'default', status: 'success' }, 'payload', 'padding-inline', 't.spacingSm')},`,
    `${indent(2)}payloadPaddingBlock = ${wave7Token(source, { state: 'default', status: 'success' }, 'payload', 'padding-block', 't.spacingXs')},`,
    `${indent(2)}payloadFontSize = ${wave7Token(source, { state: 'default', status: 'success' }, 'payload', 'font-size', 't.fontSizeXs')},`,
    `${indent(2)}payloadTextColor = ${wave7Token(source, { state: 'default', status: 'success' }, 'payload', 'color', 't.colorTextSecondary')},`,
    `${indent(2)}outputPayloadBorderColor = outputPayloadBorderColor,`,
    `${indent(2)}outputPayloadBackgroundColor = outputPayloadBackgroundColor,`,
    `${indent(2)}outputPayloadTextColor = outputPayloadTextColor,`,
    `${indent(2)}focusRingColor = ${wave7Token(source, { state: 'focus-visible', status: 'success' }, 'header', 'outline-color', 't.colorFocusRing')},`,
    `${indent(2)}focusRingWidth = ${wave7Token(source, { state: 'focus-visible', status: 'success' }, 'header', 'outline-width', 't.outlineWidthFocusRing')},`,
    `${indent(2)}focusRingOffset = ${wave7Token(source, { state: 'focus-visible', status: 'success' }, 'header', 'outline-offset', 't.outlineOffsetFocusRing')},`,
    `${indent(1)})`,
    `${indent(1)}WerewolfToolCallHost(`,
    `${indent(2)}title = title,`,
    `${indent(2)}tool = tool,`,
    `${indent(2)}kind = kind,`,
    `${indent(2)}duration = duration,`,
    `${indent(2)}input = input,`,
    `${indent(2)}output = output,`,
    `${indent(2)}open = open,`,
    `${indent(2)}defaultOpen = defaultOpen,`,
    `${indent(2)}onOpenChange = onOpenChange,`,
    `${indent(2)}labels = labels ?: WerewolfToolCallLabels.from(strings),`,
    `${indent(2)}style = style,`,
    `${indent(2)}modifier = modifier,`,
    `${indent(2)}content = content,`,
    `${indent(1)})`,
    '}',
  ];
  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body,
    }),
    warnings: [],
  };
}

function emitCitation(source, version) {
  const typeName = publicType(source.name);
  const imports = [
    'androidx.compose.runtime.Composable',
    'androidx.compose.runtime.getValue',
    'androidx.compose.runtime.mutableStateOf',
    'androidx.compose.runtime.remember',
    'androidx.compose.runtime.setValue',
    'androidx.compose.ui.Modifier',
    'dev.werewolfui.runtime.LocalWerewolf',
    'dev.werewolfui.runtime.WerewolfCitationContent',
    'dev.werewolfui.runtime.WerewolfCitationStyle',
    'dev.werewolfui.runtime.WerewolfCitationTrigger',
    'dev.werewolfui.runtime.WerewolfOverlaySide',
    'dev.werewolfui.runtime.werewolfCitationDeriveDomain',
  ];
  const body = [
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}title: String,`,
    `${indent(1)}href: String,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}index: String? = null,`,
    `${indent(1)}domain: String? = null,`,
    `${indent(1)}snippet: String? = null,`,
    `${indent(1)}showDomain: Boolean = false,`,
    `${indent(1)}open: Boolean? = null,`,
    `${indent(1)}defaultOpen: Boolean = false,`,
    `${indent(1)}onOpenChange: ((Boolean) -> Unit)? = null,`,
    `${indent(1)}accessibilityLabel: String? = null,`,
    ') {',
    `${indent(1)}val t = LocalWerewolf.current`,
    `${indent(1)}${wave7Token(source, { state: 'default' }, 'root', 'font-family', 't.fontFamilyMono')}.let {}`,
    `${indent(1)}${wave7Token(source, { state: 'default' }, 'link', 'font-family', 't.fontFamilySans')}.let {}`,
    `${indent(1)}var storedOpen by remember { mutableStateOf(defaultOpen) }`,
    `${indent(1)}val isOpen = open ?: storedOpen`,
    `${indent(1)}val setOpen: (Boolean) -> Unit = { next ->`,
    `${indent(2)}if (open == null) storedOpen = next`,
    `${indent(2)}onOpenChange?.invoke(next)`,
    `${indent(1)}}`,
    `${indent(1)}val resolvedDomain = remember(domain, href) {`,
    `${indent(2)}domain?.takeIf { it.isNotEmpty() } ?: werewolfCitationDeriveDomain(href)`,
    `${indent(1)}}`,
    `${indent(1)}val style = WerewolfCitationStyle(`,
    `${indent(2)}rootMinHeight = ${wave7Token(source, { state: 'default' }, 'root', 'height', 't.sizeInlineSm')},`,
    `${indent(2)}rootRadius = ${wave7Token(source, { state: 'default' }, 'root', 'border-radius', 't.radiusFull')},`,
    `${indent(2)}rootBackgroundColor = ${wave7Token(source, { state: 'default' }, 'root', 'background-color', 't.colorBackgroundGray')},`,
    `${indent(2)}rootTextColor = ${wave7Token(source, { state: 'default' }, 'root', 'color', 't.colorTextSecondary')},`,
    `${indent(2)}rootFontSize = ${wave7Token(source, { state: 'default' }, 'root', 'font-size', 't.fontSizeXs')},`,
    `${indent(2)}rootFontWeight = ${wave7Token(source, { state: 'default' }, 'root', 'font-weight', 't.fontWeightMedium')},`,
    `${indent(2)}rootPaddingInline = ${wave7Token(source, { state: 'default' }, 'root', 'padding-inline', 't.spacingXs')},`,
    `${indent(2)}rootGap = ${wave7Token(source, { state: 'default' }, 'root', 'gap', 't.spacing2xs')},`,
    `${indent(2)}rootHoverOverlay = ${wave7Token(source, { state: 'hover' }, 'root', 'overlay', 't.colorOverlayHover')},`,
    `${indent(2)}rootPressedOverlay = ${wave7Token(source, { state: 'pressed' }, 'root', 'overlay', 't.colorOverlayPressed')},`,
    `${indent(2)}rootTransitionDurationMs = ${wave7Token(source, { state: 'default' }, 'root', 'transition-duration', 't.durationFastMs')},`,
    `${indent(2)}rootTransitionEasing = ${wave7Token(source, { state: 'default' }, 'root', 'transition-timing-function', 't.easeStandard')},`,
    `${indent(2)}contentGap = ${wave7Token(source, { state: 'default' }, 'content', 'gap', 't.spacingXs')},`,
    `${indent(2)}domainFontSize = ${wave7Token(source, { state: 'default' }, 'domain', 'font-size', 't.fontSizeXs')},`,
    `${indent(2)}domainColor = ${wave7Token(source, { state: 'default' }, 'domain', 'color', 't.colorTextTertiary')},`,
    `${indent(2)}domainGap = ${wave7Token(source, { state: 'default' }, 'domain', 'gap', 't.spacingSm')},`,
    `${indent(2)}linkRadius = ${wave7Token(source, { state: 'default' }, 'link', 'border-radius', 't.radiusInner')},`,
    `${indent(2)}linkFontSize = ${wave7Token(source, { state: 'default' }, 'link', 'font-size', 't.fontSizeSm')},`,
    `${indent(2)}linkFontWeight = ${wave7Token(source, { state: 'default' }, 'link', 'font-weight', 't.fontWeightMedium')},`,
    `${indent(2)}linkColor = ${wave7Token(source, { state: 'default' }, 'link', 'color', 't.colorTextPrimary')},`,
    `${indent(2)}linkTransitionDurationMs = ${wave7Token(source, { state: 'default' }, 'link', 'transition-duration', 't.durationFastMs')},`,
    `${indent(2)}linkTransitionEasing = ${wave7Token(source, { state: 'default' }, 'link', 'transition-timing-function', 't.easeStandard')},`,
    `${indent(2)}snippetFontSize = ${wave7Token(source, { state: 'default' }, 'snippet', 'font-size', 't.fontSizeXs')},`,
    `${indent(2)}snippetColor = ${wave7Token(source, { state: 'default' }, 'snippet', 'color', 't.colorTextSecondary')},`,
    `${indent(2)}focusRingColor = ${wave7Token(source, { state: 'focus-visible' }, 'root', 'outline-color', 't.colorFocusRing')},`,
    `${indent(2)}focusRingWidth = ${wave7Token(source, { state: 'focus-visible' }, 'root', 'outline-width', 't.outlineWidthFocusRing')},`,
    `${indent(2)}focusRingOffset = ${wave7Token(source, { state: 'focus-visible' }, 'root', 'outline-offset', 't.outlineOffsetFocusRing')},`,
    `${indent(1)})`,
    `${indent(1)}WerewolfPopover(`,
    `${indent(2)}open = isOpen,`,
    `${indent(2)}onOpenChange = setOpen,`,
    `${indent(2)}modifier = modifier,`,
    `${indent(2)}side = WerewolfOverlaySide.Bottom,`,
    `${indent(2)}trigger = {`,
    `${indent(3)}WerewolfCitationTrigger(`,
    `${indent(4)}index = index,`,
    `${indent(4)}title = title,`,
    `${indent(4)}resolvedDomain = resolvedDomain,`,
    `${indent(4)}showDomain = showDomain,`,
    `${indent(4)}accessibilityLabel = accessibilityLabel,`,
    `${indent(4)}style = style,`,
    `${indent(4)}onPress = { setOpen(!isOpen) },`,
    `${indent(3)})`,
    `${indent(2)}},`,
    `${indent(2)}content = {`,
    `${indent(3)}WerewolfCitationContent(`,
    `${indent(4)}title = title,`,
    `${indent(4)}href = href,`,
    `${indent(4)}resolvedDomain = resolvedDomain,`,
    `${indent(4)}snippet = snippet,`,
    `${indent(4)}style = style,`,
    `${indent(3)})`,
    `${indent(2)}},`,
    `${indent(1)})`,
    '}',
  ];
  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body,
    }),
    warnings: [],
  };
}

function emitToolbar(source, version) {
  const typeName = publicType(source.name);
  const rootGap = calendarToken(source, 'default', 'root', 'gap', 't.spacingXs');
  const groupGap = calendarToken(source, 'default', 'group', 'gap', 't.spacingXs');
  const separatorColor = calendarToken(source, 'default', 'separator', 'border-color', 't.colorBorder');
  const imports = [
    'androidx.compose.foundation.background',
    'androidx.compose.foundation.layout.Arrangement',
    'androidx.compose.foundation.layout.Box',
    'androidx.compose.foundation.layout.Column',
    'androidx.compose.foundation.layout.IntrinsicSize',
    'androidx.compose.foundation.layout.Row',
    'androidx.compose.foundation.layout.fillMaxHeight',
    'androidx.compose.foundation.layout.fillMaxWidth',
    'androidx.compose.foundation.layout.height',
    'androidx.compose.foundation.layout.padding',
    'androidx.compose.foundation.layout.width',
    'androidx.compose.runtime.Composable',
    'androidx.compose.runtime.CompositionLocalProvider',
    'androidx.compose.runtime.compositionLocalOf',
    'androidx.compose.ui.Alignment',
    'androidx.compose.ui.Modifier',
    'androidx.compose.ui.semantics.clearAndSetSemantics',
    'androidx.compose.ui.semantics.contentDescription',
    'androidx.compose.ui.semantics.hideFromAccessibility',
    'androidx.compose.ui.semantics.semantics',
    'dev.werewolfui.runtime.LocalWerewolf',
  ];
  const body = [
    'enum class WerewolfToolbarOrientation {',
    `${indent(1)}Horizontal,`,
    `${indent(1)}Vertical,`,
    '}',
    '',
    'private val LocalWerewolfToolbarOrientation = compositionLocalOf { WerewolfToolbarOrientation.Horizontal }',
    '',
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}orientation: WerewolfToolbarOrientation = WerewolfToolbarOrientation.Horizontal,`,
    `${indent(1)}accessibilityLabel: String? = null,`,
    `${indent(1)}controls: @Composable () -> Unit,`,
    ') {',
    `${indent(1)}val t = LocalWerewolf.current`,
    `${indent(1)}${wave7Token(source, { state: 'default' }, 'root', 'font-family', 't.fontFamilySans')}.let {}`,
    `${indent(1)}val labeledModifier = if (!accessibilityLabel.isNullOrEmpty()) {`,
    `${indent(2)}modifier.semantics { contentDescription = accessibilityLabel }`,
    `${indent(1)}} else {`,
    `${indent(2)}modifier`,
    `${indent(1)}}`,
    `${indent(1)}CompositionLocalProvider(LocalWerewolfToolbarOrientation provides orientation) {`,
    `${indent(2)}if (orientation == WerewolfToolbarOrientation.Vertical) {`,
    `${indent(3)}Column(`,
    `${indent(4)}modifier = labeledModifier.width(IntrinsicSize.Min),`,
    `${indent(4)}horizontalAlignment = Alignment.CenterHorizontally,`,
    `${indent(4)}verticalArrangement = Arrangement.spacedBy(${rootGap}),`,
    `${indent(3)}) {`,
    `${indent(4)}controls()`,
    `${indent(3)}}`,
    `${indent(2)}} else {`,
    `${indent(3)}Row(`,
    `${indent(4)}modifier = labeledModifier.height(IntrinsicSize.Min),`,
    `${indent(4)}verticalAlignment = Alignment.CenterVertically,`,
    `${indent(4)}horizontalArrangement = Arrangement.spacedBy(${rootGap}),`,
    `${indent(3)}) {`,
    `${indent(4)}controls()`,
    `${indent(3)}}`,
    `${indent(2)}}`,
    `${indent(1)}}`,
    '}',
    '',
    '@Composable',
    'fun WerewolfToolbarGroup(',
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}accessibilityLabel: String? = null,`,
    `${indent(1)}controls: @Composable () -> Unit,`,
    ') {',
    `${indent(1)}val t = LocalWerewolf.current`,
    `${indent(1)}val orientation = LocalWerewolfToolbarOrientation.current`,
    `${indent(1)}val labeledModifier = if (!accessibilityLabel.isNullOrEmpty()) {`,
    `${indent(2)}modifier.semantics { contentDescription = accessibilityLabel }`,
    `${indent(1)}} else {`,
    `${indent(2)}modifier`,
    `${indent(1)}}`,
    `${indent(1)}if (orientation == WerewolfToolbarOrientation.Vertical) {`,
    `${indent(2)}Column(`,
    `${indent(3)}modifier = labeledModifier,`,
    `${indent(3)}horizontalAlignment = Alignment.CenterHorizontally,`,
    `${indent(3)}verticalArrangement = Arrangement.spacedBy(${groupGap}),`,
    `${indent(2)}) {`,
    `${indent(3)}controls()`,
    `${indent(2)}}`,
    `${indent(1)}} else {`,
    `${indent(2)}Row(`,
    `${indent(3)}modifier = labeledModifier,`,
    `${indent(3)}verticalAlignment = Alignment.CenterVertically,`,
    `${indent(3)}horizontalArrangement = Arrangement.spacedBy(${groupGap}),`,
    `${indent(2)}) {`,
    `${indent(3)}controls()`,
    `${indent(2)}}`,
    `${indent(1)}}`,
    '}',
    '',
    '@Composable',
    'fun WerewolfToolbarSeparator(modifier: Modifier = Modifier) {',
    `${indent(1)}val t = LocalWerewolf.current`,
    `${indent(1)}val isVertical = LocalWerewolfToolbarOrientation.current == WerewolfToolbarOrientation.Vertical`,
    `${indent(1)}Box(`,
    `${indent(2)}modifier = modifier`,
    `${indent(3)}.then(`,
    `${indent(4)}if (isVertical) {`,
    `${indent(5)}Modifier.padding(vertical = t.spacing2xs).fillMaxWidth().height(t.borderWidth)`,
    `${indent(4)}} else {`,
    `${indent(5)}Modifier.padding(horizontal = t.spacing2xs).width(t.borderWidth).fillMaxHeight()`,
    `${indent(4)}},`,
    `${indent(3)})`,
    `${indent(3)}.background(${separatorColor})`,
    `${indent(3)}.clearAndSetSemantics { hideFromAccessibility() },`,
    `${indent(1)})`,
    '}',
  ];
  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body,
    }),
    warnings: [],
  };
}

function emitLogo(source, version) {
  const typeName = publicType(source.name);
  const sizes = source.props?.size?.values ?? ['sm', 'md', 'lg', 'xl'];
  const imports = [
    'androidx.compose.runtime.Composable',
    'androidx.compose.ui.Modifier',
    'dev.werewolfui.runtime.LocalWerewolf',
    'dev.werewolfui.runtime.WerewolfLogoBrandView',
    'dev.werewolfui.runtime.WerewolfLogoFlagView',
    'dev.werewolfui.runtime.WerewolfLogoStyle',
  ];
  const body = [
    'typealias WerewolfLogoBrand = dev.werewolfui.runtime.WerewolfLogoBrand',
    'typealias WerewolfLogoCountry = dev.werewolfui.runtime.WerewolfLogoCountry',
    '',
    'enum class WerewolfLogoSize {',
    ...sizes.map((s) => `${indent(1)}${kotlinEnumCase(s)},`),
    '}',
    '',
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}name: WerewolfLogoBrand = WerewolfLogoBrand.Werewolf,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}size: WerewolfLogoSize = WerewolfLogoSize.Md,`,
    `${indent(1)}colored: Boolean = true,`,
    `${indent(1)}label: String? = null,`,
    ') {',
    `${indent(1)}WerewolfLogoBrandView(`,
    `${indent(2)}brand = name,`,
    `${indent(2)}colored = colored,`,
    `${indent(2)}label = label,`,
    `${indent(2)}style = logoStyle(size),`,
    `${indent(2)}modifier = modifier,`,
    `${indent(1)})`,
    '}',
    '',
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}country: WerewolfLogoCountry,`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}size: WerewolfLogoSize = WerewolfLogoSize.Md,`,
    `${indent(1)}label: String? = null,`,
    ') {',
    `${indent(1)}WerewolfLogoFlagView(`,
    `${indent(2)}country = country,`,
    `${indent(2)}label = label,`,
    `${indent(2)}style = logoStyle(size),`,
    `${indent(2)}modifier = modifier,`,
    `${indent(1)})`,
    '}',
    '',
    '@Composable',
    'private fun logoStyle(size: WerewolfLogoSize): WerewolfLogoStyle {',
    `${indent(1)}val t = LocalWerewolf.current`,
    `${indent(1)}val width = when (size) {`,
    ...sizes.map((s) => {
      const expr = s === 'sm' ? 't.sizeIconMd' : s === 'md' ? 't.sizeIconLg' : s === 'lg' ? 't.sizeInlineMd' : 't.sizeIconMd * 2';
      return `${indent(2)}WerewolfLogoSize.${kotlinEnumCase(s)} -> ${expr}`;
    }),
    `${indent(1)}}`,
    `${indent(1)}return WerewolfLogoStyle(`,
    `${indent(2)}width = width,`,
    `${indent(2)}iconColor = ${wave7Token(source, { state: 'default', size: 'md' }, 'root', 'color', 't.colorIconPrimary')},`,
    `${indent(2)}borderColor = ${wave7Token(source, { state: 'default', size: 'md' }, 'root', 'border-color', 't.colorBorder')},`,
    `${indent(2)}borderWidth = ${wave7Token(source, { state: 'default', size: 'md' }, 'root', 'border-width', 't.borderWidth')},`,
    `${indent(2)}flagCornerRadius = ${wave7Token(source, { state: 'default', size: 'md' }, 'root', 'border-radius', 't.radiusInner')},`,
    `${indent(1)})`,
    '}',
  ];
  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body,
    }),
    warnings: [],
  };
}

function emitPhoneInput(source, version) {
  const typeName = publicType(source.name);
  const sizes = source.props?.size?.values ?? ['sm', 'md', 'lg', 'xl'];
  const imports = [
    'androidx.compose.foundation.Image',
    'androidx.compose.foundation.layout.Arrangement',
    'androidx.compose.foundation.layout.Column',
    'androidx.compose.foundation.layout.fillMaxWidth',
    'androidx.compose.foundation.layout.size',
    'androidx.compose.runtime.Composable',
    'androidx.compose.runtime.getValue',
    'androidx.compose.runtime.mutableStateOf',
    'androidx.compose.runtime.remember',
    'androidx.compose.runtime.setValue',
    'androidx.compose.ui.Modifier',
    'androidx.compose.ui.graphics.ColorFilter',
    'dev.werewolfui.runtime.LocalWerewolf',
    'dev.werewolfui.runtime.LocalWerewolfContentColor',
    'dev.werewolfui.runtime.LocalWerewolfIcons',
    'dev.werewolfui.runtime.LocalWerewolfStrings',
    'dev.werewolfui.runtime.WerewolfPhoneCountries',
    'dev.werewolfui.runtime.WerewolfPhoneCountryListView',
    'dev.werewolfui.runtime.WerewolfPhoneInputFieldView',
    'dev.werewolfui.runtime.WerewolfPhoneInputLabels',
    'dev.werewolfui.runtime.WerewolfPhoneInputStyle',
    'dev.werewolfui.runtime.werewolfHitArea',
  ];
  const body = [
    'enum class WerewolfPhoneInputSize {',
    ...sizes.map((s) => `${indent(1)}${kotlinEnumCase(s)},`),
    '}',
    '',
    '@Composable',
    `fun ${typeName}(`,
    `${indent(1)}modifier: Modifier = Modifier,`,
    `${indent(1)}value: String? = null,`,
    `${indent(1)}defaultValue: String = "",`,
    `${indent(1)}onValueChange: ((String) -> Unit)? = null,`,
    `${indent(1)}country: String? = null,`,
    `${indent(1)}defaultCountry: String = "US",`,
    `${indent(1)}onCountryChange: ((String) -> Unit)? = null,`,
    `${indent(1)}countries: List<String>? = null,`,
    `${indent(1)}size: WerewolfPhoneInputSize = WerewolfPhoneInputSize.Md,`,
    `${indent(1)}placeholder: String = "",`,
    `${indent(1)}enabled: Boolean = true,`,
    `${indent(1)}readOnly: Boolean = false,`,
    `${indent(1)}invalid: Boolean = false,`,
    `${indent(1)}labels: WerewolfPhoneInputLabels? = null,`,
    `${indent(1)}accessibilityLabel: String? = null,`,
    ') {',
    `${indent(1)}val t = LocalWerewolf.current`,
    `${indent(1)}val icons = LocalWerewolfIcons.current`,
    `${indent(1)}val strings = LocalWerewolfStrings.current`,
    `${indent(1)}val resolvedLabels = labels ?: WerewolfPhoneInputLabels.from(strings)`,
    `${indent(1)}var storedValue by remember { mutableStateOf(defaultValue) }`,
    `${indent(1)}var storedCountry by remember { mutableStateOf(defaultCountry) }`,
    `${indent(1)}var sheetOpen by remember { mutableStateOf(false) }`,
    `${indent(1)}var searchQuery by remember { mutableStateOf("") }`,
    `${indent(1)}val available = remember(countries) { WerewolfPhoneCountries.normalize(countries) }`,
    `${indent(1)}val currentCountry = remember(country, storedCountry, available) {`,
    `${indent(2)}WerewolfPhoneCountries.resolve(country ?: storedCountry, available)`,
    `${indent(1)}}`,
    `${indent(1)}val currentValue = value ?: storedValue`,
    `${indent(1)}val groupHeight = when (size) {`,
    ...sizes.map((s) => `${indent(2)}WerewolfPhoneInputSize.${kotlinEnumCase(s)} -> ${wave7Token(source, { state: 'default', size: s }, 'group', 'height', 't.sizeElementMd')}`),
    `${indent(1)}}`,
    `${indent(1)}val triggerPaddingInline = when (size) {`,
    ...sizes.map((s) => `${indent(2)}WerewolfPhoneInputSize.${kotlinEnumCase(s)} -> ${wave7Token(source, { state: 'default', size: s }, 'trigger', 'padding-inline', 't.spacingSm')}`),
    `${indent(1)}}`,
    `${indent(1)}val triggerGap = when (size) {`,
    ...sizes.map((s) => `${indent(2)}WerewolfPhoneInputSize.${kotlinEnumCase(s)} -> ${wave7Token(source, { state: 'default', size: s }, 'trigger', 'gap', 't.spacingXs')}`),
    `${indent(1)}}`,
    `${indent(1)}val inputPaddingInline = when (size) {`,
    ...sizes.map((s) => `${indent(2)}WerewolfPhoneInputSize.${kotlinEnumCase(s)} -> ${wave7Token(source, { state: 'default', size: s }, 'input', 'padding-inline', 't.spacingMd')}`),
    `${indent(1)}}`,
    `${indent(1)}val flagWidth = if (size == WerewolfPhoneInputSize.Xl) t.sizeIconLg else t.sizeIconMd`,
    `${indent(1)}val chevronSize = if (size == WerewolfPhoneInputSize.Xl) t.sizeIconLg else t.sizeIconMd`,
    `${indent(1)}val style = WerewolfPhoneInputStyle(`,
    `${indent(2)}groupBackgroundColor = ${wave7Token(source, { state: 'default', size: 'md' }, 'group', 'background-color', 't.colorBackgroundWell')},`,
    `${indent(2)}groupFocusedBackgroundColor = ${wave7Token(source, { state: 'focus-visible', size: 'md' }, 'group', 'background-color', 't.colorBackgroundRaised')},`,
    `${indent(2)}groupBorderColor = ${wave7Token(source, { state: 'default', size: 'md' }, 'group', 'border-color', 't.colorBorderStrong')},`,
    `${indent(2)}groupHoverBorderColor = ${wave7Token(source, { state: 'hover', size: 'md' }, 'group', 'border-color', 't.colorBorderControl')},`,
    `${indent(2)}groupFocusedBorderColor = ${wave7Token(source, { state: 'focus-visible', size: 'md' }, 'group', 'border-color', 't.colorFocusRing')},`,
    `${indent(2)}groupInvalidBorderColor = ${wave7Token(source, { state: 'invalid', size: 'md' }, 'group', 'border-color', 't.colorBorderDanger')},`,
    `${indent(2)}groupDisabledBorderColor = ${wave7Token(source, { state: 'disabled', size: 'md' }, 'group', 'border-color', 't.colorBorderStrong')},`,
    `${indent(2)}groupBorderWidth = ${wave7Token(source, { state: 'default', size: 'md' }, 'group', 'border-width', 't.borderWidth')},`,
    `${indent(2)}groupCornerRadius = ${wave7Token(source, { state: 'default', size: 'md' }, 'group', 'border-radius', 't.radiusElement')},`,
    `${indent(2)}groupHeight = groupHeight,`,
    `${indent(2)}groupFocusRingColor = ${wave7Token(source, { state: 'focus-visible', size: 'md' }, 'group', 'ring-color', 't.colorBorder')},`,
    `${indent(2)}groupFocusRingWidth = t.outlineOffsetFocusRing + t.outlineWidthFocusRing,`,
    `${indent(2)}groupFocusShadow = ${wave7Token(source, { state: 'focus-visible', size: 'md' }, 'group', 'box-shadow', 't.shadowGlowAccent')},`,
    `${indent(2)}groupFontFamily = ${wave7Token(source, { state: 'default', size: 'md' }, 'group', 'font-family', 't.fontFamilySans')},`,
    `${indent(2)}groupFontSize = ${wave7Token(source, { state: 'default', size: 'md' }, 'group', 'font-size', 't.fontSizeInput')},`,
    `${indent(2)}groupTextColor = ${wave7Token(source, { state: 'default', size: 'md' }, 'group', 'color', 't.colorTextPrimary')},`,
    `${indent(2)}groupDisabledTextColor = ${wave7Token(source, { state: 'disabled', size: 'md' }, 'group', 'color', 't.colorTextDisabled')},`,
    `${indent(2)}transitionDurationMs = ${wave7Token(source, { state: 'default', size: 'md' }, 'group', 'transition-duration', 't.durationFastMs')},`,
    `${indent(2)}transitionEasing = ${wave7Token(source, { state: 'default', size: 'md' }, 'group', 'transition-timing-function', 't.easeStandard')},`,
    `${indent(2)}triggerPaddingInline = triggerPaddingInline,`,
    `${indent(2)}triggerGap = triggerGap,`,
    `${indent(2)}triggerDividerColor = ${wave7Token(source, { state: 'default', size: 'md' }, 'trigger', 'border-color', 't.colorBorder')},`,
    `${indent(2)}triggerHoverOverlay = ${wave7Token(source, { state: 'hover', size: 'md' }, 'trigger', 'overlay', 't.colorOverlayHover')},`,
    `${indent(2)}triggerPressedOverlay = ${wave7Token(source, { state: 'pressed', size: 'md' }, 'trigger', 'overlay', 't.colorOverlayPressed')},`,
    `${indent(2)}flagWidth = flagWidth,`,
    `${indent(2)}chevronSize = chevronSize,`,
    `${indent(2)}chevronColor = t.colorIconSecondary,`,
    `${indent(2)}disabledChevronColor = t.colorIconDisabled,`,
    `${indent(2)}disabledFlagOpacity = t.opacityDisabled,`,
    `${indent(2)}inputPaddingInline = inputPaddingInline,`,
    `${indent(2)}placeholderColor = ${wave7Token(source, { state: 'default', size: 'md' }, 'placeholder', 'color', 't.colorTextSecondary')},`,
    `${indent(2)}itemMinHeight = ${wave7Token(source, { state: 'default', size: 'md' }, 'item', 'height', 't.sizeElementMd')},`,
    `${indent(2)}itemCornerRadius = ${wave7Token(source, { state: 'default', size: 'md' }, 'item', 'border-radius', 't.radiusItem')},`,
    `${indent(2)}itemPaddingInline = ${wave7Token(source, { state: 'default', size: 'md' }, 'item', 'padding-inline', 't.spacingSm')},`,
    `${indent(2)}itemGap = ${wave7Token(source, { state: 'default', size: 'md' }, 'item', 'gap', 't.spacingSm')},`,
    `${indent(2)}itemFontSize = ${wave7Token(source, { state: 'default', size: 'md' }, 'item', 'font-size', 't.fontSizeSm')},`,
    `${indent(2)}itemTextColor = ${wave7Token(source, { state: 'default', size: 'md' }, 'item', 'color', 't.colorTextPrimary')},`,
    `${indent(2)}itemDialCodeColor = t.colorTextSecondary,`,
    `${indent(2)}itemHoverOverlay = t.colorOverlayHover,`,
    `${indent(2)}itemPressedOverlay = t.colorOverlayPressed,`,
    `${indent(2)}indicatorColor = ${wave7Token(source, { state: 'default', size: 'md' }, 'indicator', 'color', 't.colorIconPrimary')},`,
    `${indent(2)}indicatorSize = t.sizeIconMd,`,
    `${indent(2)}emptyPaddingInline = ${wave7Token(source, { state: 'default', size: 'md' }, 'empty', 'padding-inline', 't.spacingSm')},`,
    `${indent(2)}emptyPaddingBlock = ${wave7Token(source, { state: 'default', size: 'md' }, 'empty', 'padding-block', 't.spacingSm')},`,
    `${indent(2)}emptyFontSize = ${wave7Token(source, { state: 'default', size: 'md' }, 'empty', 'font-size', 't.fontSizeSm')},`,
    `${indent(2)}emptyColor = ${wave7Token(source, { state: 'default', size: 'md' }, 'empty', 'color', 't.colorTextSecondary')},`,
    `${indent(2)}listFlagWidth = t.sizeIconLg,`,
    `${indent(2)}flagBorderColor = t.colorBorder,`,
    `${indent(2)}flagBorderWidth = t.borderWidth,`,
    `${indent(2)}flagCornerRadius = t.radiusInner,`,
    `${indent(2)}iconColor = t.colorIconPrimary,`,
    `${indent(1)})`,
    `${indent(1)}WerewolfPhoneInputFieldView(`,
    `${indent(2)}value = currentValue,`,
    `${indent(2)}onValueChange = { next ->`,
    `${indent(3)}if (value == null) storedValue = next`,
    `${indent(3)}onValueChange?.invoke(next)`,
    `${indent(2)}},`,
    `${indent(2)}country = currentCountry,`,
    `${indent(2)}placeholder = placeholder,`,
    `${indent(2)}enabled = enabled,`,
    `${indent(2)}readOnly = readOnly,`,
    `${indent(2)}invalid = invalid,`,
    `${indent(2)}labels = resolvedLabels,`,
    `${indent(2)}accessibilityLabel = accessibilityLabel,`,
    `${indent(2)}style = style,`,
    `${indent(2)}onOpenPicker = {`,
    `${indent(3)}searchQuery = ""`,
    `${indent(3)}sheetOpen = true`,
    `${indent(2)}},`,
    `${indent(2)}modifier = modifier.werewolfHitArea(),`,
    `${indent(1)})`,
    `${indent(1)}WerewolfSheet(`,
    `${indent(2)}open = sheetOpen,`,
    `${indent(2)}onOpenChange = { sheetOpen = it },`,
    `${indent(2)}title = resolvedLabels.countrySelect,`,
    `${indent(2)}size = WerewolfSheetSize.Lg,`,
    `${indent(1)}) {`,
    `${indent(2)}Column(`,
    `${indent(3)}modifier = Modifier.fillMaxWidth(),`,
    `${indent(3)}verticalArrangement = Arrangement.spacedBy(t.spacingSm),`,
    `${indent(2)}) {`,
    `${indent(3)}WerewolfInput(`,
    `${indent(4)}value = searchQuery,`,
    `${indent(4)}onValueChange = { searchQuery = it },`,
    `${indent(4)}placeholder = resolvedLabels.searchPlaceholder,`,
    `${indent(4)}leadingIcon = {`,
    `${indent(5)}Image(`,
    `${indent(6)}imageVector = icons.search,`,
    `${indent(6)}contentDescription = null,`,
    `${indent(6)}colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current),`,
    `${indent(6)}modifier = Modifier.size(t.sizeIconMd),`,
    `${indent(5)})`,
    `${indent(4)}},`,
    `${indent(4)}clearable = true,`,
    `${indent(4)}onClear = { searchQuery = "" },`,
    `${indent(4)}size = WerewolfInputSize.Md,`,
    `${indent(3)})`,
    `${indent(3)}WerewolfPhoneCountryListView(`,
    `${indent(4)}countries = available,`,
    `${indent(4)}selectedCode = currentCountry.code,`,
    `${indent(4)}query = searchQuery,`,
    `${indent(4)}labels = resolvedLabels,`,
    `${indent(4)}style = style,`,
    `${indent(4)}onSelect = { code ->`,
    `${indent(5)}if (country == null) storedCountry = code`,
    `${indent(5)}onCountryChange?.invoke(code)`,
    `${indent(5)}sheetOpen = false`,
    `${indent(4)}},`,
    `${indent(3)})`,
    `${indent(2)}}`,
    `${indent(1)}}`,
    '}',
  ];
  return {
    path: `android/${typeName}.kt`,
    content: kotlinFile({
      header: `// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`,
      packageName: 'dev.werewolfui',
      imports,
      body,
    }),
    warnings: [],
  };
}
