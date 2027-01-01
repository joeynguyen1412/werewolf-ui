import { emit as emitExpression } from '../expr.mjs';
import { ariaRoles } from '../mapping/a11y.mjs';
import { behaviorWarnings, clearOf, colorOf, discloseOf, markOf, navigateOf, pageOf, paginateOf, presentOf, pulseOf, rangeOf, rateOf, recordsOf, runtimeOwned, revealOf, sortOf, tipOf, toggleOf, tokenizeOf, withStateBooleans } from '../mapping/behaviors.mjs';
import { withoutPressStates } from '../mapping/press.mjs';
import { joinsButtonGroup } from '../mapping/group.mjs';
import { nativeObjectType, publicType, swiftEnumCase, swiftProp, tokenReference } from '../mapping/naming.mjs';
import { orderedWords, whenName, whenParts } from '../mapping/when.mjs';
import { datePickerOf, fillProps, itemsOf, pickerOf, selectOf, splitDatePicker, splitDisclose, splitItems, slideParts, splitPicker, splitSelect, splitStaticItems, splitTimePicker, wheelOf } from '../mapping/select.mjs';
import { stackOf } from '../mapping/stack.mjs';
import { clusterOf } from '../mapping/cluster.mjs';
import { cellsOf } from '../mapping/cells.mjs';
import { hideOf, plotOf } from '../mapping/plot.mjs';
import { splitStep, stepOf } from '../mapping/step.mjs';
import { camel, pascal, SwiftWriter } from './format.mjs';

const STRING_KEY_BY_ENGLISH = {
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
  Breadcrumb: 'breadcrumb',
  Pagination: 'pagination',
  Main: 'bottomNav',
};

function stringKeyFor(text) {
  return typeof text === 'string' && Object.prototype.hasOwnProperty.call(STRING_KEY_BY_ENGLISH, text)
    ? STRING_KEY_BY_ENGLISH[text]
    : null;
}

function memberStoredType(member) {
  return member.stringKey ? 'String?' : member.type;
}

function memberResolvedExpr(member) {
  return member.stringKey ? `${member.name} ?? strings.${member.stringKey}` : member.name;
}

function externalFocus(model) {
  return model.tracked.has('focus-visible') && (model.pressable || Boolean(model.toggle) || model.ir.itemsRole === 'item');
}

function hasFallbackStringKey(node, ir) {
  if (!node) return false;
  if (node.slot) {
    const prop = ir.props?.[node.slot];
    if (prop?.type === 'node' && typeof prop.default === 'string' && stringKeyFor(prop.default)) return true;
  }
  return (node.children ?? []).some(child => hasFallbackStringKey(child, ir));
}

function renderingNeedsStrings(model) {
  if (model.busy && model.ir.props?.loadingLabel?.type !== 'string') return true;
  if (model.reveal) return true;
  return hasFallbackStringKey(model.ir.structure?.root, model.ir);
}

const PROPERTIES = {
  'background-color': 'Color',
  'border-color': 'Color',
  'border-inline-end-width': 'CGFloat',
  'border-inline-start-width': 'CGFloat',
  'border-radius': 'CGFloat',
  'border-top-radius': 'CGFloat',
  'border-top-width': 'CGFloat',
  'border-bottom-width': 'CGFloat',
  'border-width': 'CGFloat',
  'box-shadow': '[WerewolfShadowLayer]',
  'inset-shadow': '[WerewolfShadowLayer]',
  color: 'Color',
  'filter-blur': 'CGFloat',
  'font-family': 'String',
  'font-size': 'CGFloat',
  'font-weight': 'Double',
  gap: 'CGFloat',
  'column-gap': 'CGFloat',
  height: 'CGFloat',
  'line-height': 'CGFloat',
  'margin-bottom': 'CGFloat',
  'max-width': 'CGFloat',
  'min-height': 'CGFloat',
  'min-width': 'CGFloat',
  'offset-inline-start': 'CGFloat',
  opacity: 'Double',
  'outline-color': 'Color',
  'outline-offset': 'CGFloat',
  'outline-width': 'CGFloat',
  overlay: 'Color',
  padding: 'CGFloat',
  'padding-block': 'CGFloat',
  'padding-bottom': 'CGFloat',
  'padding-top': 'CGFloat',
  'padding-inline': 'CGFloat',
  'ring-color': 'Color',
  'ring-width': 'CGFloat',
  scale: 'Double',
  stroke: 'Color',
  'transition-duration': 'TimeInterval',
  'transition-timing-function': 'WerewolfEasing',
  width: 'CGFloat',
};

const SWIFT_TYPES = {
  color: 'Color',
  dimension: 'CGFloat',
  duration: 'TimeInterval',
  number: 'Double',
  fontWeight: 'Double',
  fontFamily: 'String',
  shadow: '[WerewolfShadowLayer]',
  cubicBezier: 'WerewolfEasing',
};

const SWIFT_KEYWORDS = new Set([
  'Any', 'Self', 'Type', 'as', 'associatedtype', 'break', 'case', 'catch', 'class', 'continue', 'default', 'defer', 'deinit', 'do', 'else',
  'enum', 'extension', 'fallthrough', 'false', 'fileprivate', 'for', 'func', 'guard', 'if', 'import', 'in', 'init', 'inout', 'internal',
  'is', 'let', 'nil', 'open', 'operator', 'private', 'protocol', 'public', 'repeat', 'rethrows', 'return', 'self', 'static', 'struct',
  'subscript', 'super', 'switch', 'throw', 'throws', 'true', 'try', 'typealias', 'var', 'where', 'while',
]);

const STATE_CONDITIONS = {
  disabled: '!isEnabled',
  hover: 'isHovered',
  pressed: 'isPressed',
  'focus-visible': 'isFocused',
};
// The order a state's value wins in, as the web's variant order has it: pressed (active:) after focus-visible after
// hover, so a focused field keeps its focus border under the pointer.
const STATE_WEIGHT = { disabled: 0, invalid: 1, pressed: 1, 'focus-visible': 2, hover: 3 };

const ANY_TOKEN = new Proxy({}, {
  has: () => true,
  get: () => 1,
  getOwnPropertyDescriptor: () => ({ value: 1, enumerable: true, configurable: true, writable: true }),
});

function unsupported(message) {
  return Object.assign(new Error(message), { unsupported: true });
}

export function emitSwift(ir, options = {}) {
  return exposeInvalid(emitSwiftFile(ir, options));
}

// A control's invalid state reaches VoiceOver as custom content, as aria-invalid does on the web: each public view that
// takes `invalid` ends its body with werewolfInvalid, which reaches the elements inside it.
function exposeInvalid(file) {
  if (!/\blet invalid: Bool\b/.test(file.content)) return file;
  const lines = file.content.split('\n');
  for (let start = 0; start < lines.length; start += 1) {
    if (!/^public struct Werewolf\w*: View \{$/.test(lines[start])) continue;
    let end = start + 1;
    while (end < lines.length && lines[end] !== '}') end += 1;
    if (!lines.slice(start, end).some((line) => /^ {4}(?:private )?let invalid: Bool$/.test(line))) continue;
    const open = lines.findIndex((line, index) => index > start && index < end && line === '    public var body: some View {');
    if (open < 0) continue;
    let close = open + 1;
    while (close < end && lines[close] !== '    }') close += 1;
    const statements = lines.slice(open + 1, close).filter((line) => /^ {8}[^ .)}\]]/.test(line));
    const last = statements.at(-1) ?? '';
    if (/^ {8}(?:if|switch|let|var|return)\b/.test(last)) throw new Error(`${file.path}: the body does not end in one view, so werewolfInvalid has nowhere to go.`);
    const tail = lines[close - 1].match(/^( *)([.)}\]])?/);
    const pad = tail[2] && tail[1].length > 8 ? tail[1] : '        ';
    lines.splice(close, 0, `${pad}.werewolfInvalid(invalid)`);
    start = end + 1;
  }
  return { ...file, content: lines.join('\n') };
}

function emitSwiftFile(ir, { version } = {}) {
  if (typeof version !== 'string' || version.length === 0) throw new TypeError('emitSwift needs a version string.');
  if (!ir?.structure?.root) throw new Error(`${ir?.name}: the IR has no structure; the Swift emitter draws the structure tree.`);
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
  const model = buildModel(withoutPressStates(ir));
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  emitEnums(writer, model);
  if (model.toggle) emitToggleView(writer, model);
  else if (model.present) emitPresentView(writer, model);
  else emitView(writer, model);
  if (model.pressable) emitButtonStyle(writer, model);
  emitRendering(writer, model);
  if (model.toggle) emitToggleStyle(writer, model);
  emitHelpers(writer, writer.toString());
  return { path: `${model.typeName}.swift`, content: writer.toString() };
}

function buttonGroupSizeCase(value) {
  return swiftEnumCase(value);
}

function buttonGroupVariantCase(value) {
  return swiftEnumCase(value);
}

function emitButtonGroup(source, version) {
  const model = buildModel(withoutPressStates(source));
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  emitEnums(writer, model);
  const members = storedMembers(model);
  const generics = model.slots.map(slot => `${pascal(slot)}Content: View`);
  writer.block(`public struct ${model.typeName}<${generics.join(', ')}>: View {`, () => {
    for (const member of members) writer.line(`private let ${member.name}: ${member.type}`);
    for (const slot of model.slots) writer.line(`private let ${slot}: ${pascal(slot)}Content`);
    writer.blank();
    emitInit(writer, model, members, { first: [], skip: [], implied: {} });
    writer.blank();
    writer.block('public var body: some View {', () => {
      const args = members.map(member => `${member.name}: ${member.name}`);
      args.push('isPressed: false');
      for (const slot of model.slots) args.push(`${slot}: ${slot}`);
      writer.line(`${model.typeName}Rendering(${args.join(', ')})`);
      if (model.ir.itemsRole === 'item') writer.indent(() => writer.line('.werewolfHitArea()'));
    });
  });
  writer.blank();
  writer.block(`private struct ${model.typeName}Rendering<${generics.join(', ')}>: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.blank();
    for (const member of members) writer.line(`let ${member.name}: ${member.type}`);
    writer.line('let isPressed: Bool');
    for (const slot of model.slots) writer.line(`let ${slot}: ${pascal(slot)}Content`);
    writer.blank();
    writer.block('var body: some View {', () => {
      writer.line('let isVertical = orientation == .vertical');
      writer.line('let rootShape = WerewolfRoundedRectangle(cornerRadius: attached ? (rootBorderRadius ?? t.radiusElement) : 0, theme: t)');
      writer.block('Group {', () => {
        writer.block('if isVertical {', () => {
          writer.block('VStack(alignment: .center, spacing: attached ? 0 : (columnGap ?? 0)) {', () => {
            writer.line('children');
          });
          writer.line('.fixedSize(horizontal: !fullWidth, vertical: false)');
        }, '} else {');
        writer.indent(() => {
          writer.block('HStack(alignment: .center, spacing: attached ? 0 : (rowGap ?? 0)) {', () => {
            writer.line('children');
          });
          writer.line('.fixedSize(horizontal: false, vertical: true)');
        });
        writer.line('}');
      });
      writer.line('.frame(maxWidth: fullWidth ? .infinity : nil)');
      writer.line('.werewolfButtonGroupSeams(attached && variant == .secondary, isVertical: isVertical)');
      writer.line('.applying(attached ? rootShape : nil) { $0.clipShape($1) }');
      writer.line('.werewolfSeatHairline(rootShape, active: attached && variant == .secondary, theme: t)');
      writer.line('.applying(attached ? rootBoxShadow : nil) { $0.applyingShadows($1) }');
      writer.line('.werewolfButtonGroupFocusRing(attached, cornerRadius: rootBorderRadius ?? t.radiusElement)');
      writer.line('.environment(\\.werewolfButtonGroup, WerewolfButtonGroupContext(attached: attached, isVertical: isVertical, fillsWidth: fullWidth, size: groupSize, variant: groupVariant))');
    });
    writer.blank();
    writer.block('private var groupSize: WerewolfGroupButtonSize {', () => {
      writer.line('switch size {');
      for (const v of model.ir.props.size?.values ?? []) {
        const c = buttonGroupSizeCase(v);
        writer.line(`case .${c}: return .${c}`);
      }
      writer.line('}');
    });
    writer.blank();
    writer.block('private var groupVariant: WerewolfGroupButtonVariant {', () => {
      writer.line('switch variant {');
      for (const v of model.ir.props.variant?.values ?? []) {
        const c = buttonGroupVariantCase(v);
        writer.line(`case .${c}: return .${c}`);
      }
      writer.line('}');
    });
    emitGroups(writer, { ...model, groups: model.groups.filter(g => g.part !== 'separator') });
  });
  writer.blank();
  writer.block('public struct WerewolfButtonGroupSeparator: View {', () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.werewolfButtonGroup) private var group');
    writer.blank();
    writer.line('public init() {}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line('let isVertical = group?.isVertical ?? false');
      writer.line('Rectangle()');
      writer.indent(() => {
        writer.line('.fill(separatorBorderColor ?? .clear)');
        writer.line('.frame(width: isVertical ? nil : separatorBorderInlineStartWidth, height: isVertical ? separatorBorderInlineStartWidth : nil)');
        writer.line('.frame(maxWidth: isVertical ? .infinity : nil, maxHeight: isVertical ? nil : .infinity)');
        writer.line('.accessibilityHidden(true)');
      });
    });
    emitGroups(writer, { ...model, groups: model.groups.filter(g => g.part === 'separator') });
  });
  emitHelpers(writer, writer.toString());
  return { path: `${model.typeName}.swift`, content: writer.toString() };
}

function emitRecords(source, version) {
  const model = buildModel(source);
  const records = recordsOf(source);
  const { body, empty, bar } = records.parts;
  const type = model.typeName;
  const bodySlot = records.slots.body;
  const emptySlot = records.slots.empty;
  const barSlot = records.slots.bar;
  const generic = name => (name === 'content' ? 'Content' : `${pascal(name)}Content`);
  const pendingLabelKey = stringKeyFor(String(source.props[records.pendingLabel]?.default ?? 'Loading')) ?? 'loading';
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  const params = (withBar) => [
    `${records.label}: String`,
    `${records.pending}: Bool = ${source.props[records.pending]?.default === true}`,
    `${records.pendingLabel}: String? = nil`,
    `${records.empty}: Bool = ${source.props[records.empty]?.default === true}`,
    `${records.selecting}: Bool = ${source.props[records.selecting]?.default === true}`,
    `@ViewBuilder ${emptySlot}: () -> ${generic(emptySlot)}`,
    ...(withBar ? [`@ViewBuilder ${barSlot}: () -> ${generic(barSlot)}`] : []),
    `@ViewBuilder ${bodySlot}: () -> ${generic(bodySlot)}`,
  ];
  const generics = [bodySlot, emptySlot, barSlot].map(name => `${generic(name)}: View`);
  writer.block(`public struct ${type}<${generics.join(', ')}>: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.line('@Environment(\\.werewolfBottomInset) private var bottomInset');
    writer.line('@State private var barSize: CGSize = .zero');
    writer.blank();
    writer.line(`private let ${records.label}: String`);
    writer.line(`private let ${records.pending}: Bool`);
    writer.line(`private let ${records.pendingLabel}: String?`);
    writer.line(`private let ${records.empty}: Bool`);
    writer.line(`private let ${records.selecting}: Bool`);
    writer.line(`private let ${emptySlot}: ${generic(emptySlot)}`);
    writer.line(`private let ${barSlot}: ${generic(barSlot)}?`);
    writer.line(`private let ${bodySlot}: ${generic(bodySlot)}`);
    writer.blank();
    writer.block('public init(', () => {
      params(true).forEach((param, index, all) => writer.line(`${param}${index < all.length - 1 ? ',' : ''}`));
    }, ') {');
    writer.indent(() => {
      for (const name of [records.label, records.pending, records.pendingLabel, records.empty, records.selecting]) writer.line(`self.${name} = ${name}`);
      writer.line(`self.${emptySlot} = ${emptySlot}()`);
      writer.line(`self.${barSlot} = ${barSlot}()`);
      writer.line(`self.${bodySlot} = ${bodySlot}()`);
    });
    writer.line('}');
    writer.blank();
    writer.line(`private var showsBar: Bool { ${records.selecting} && ${barSlot} != nil }`);
    writer.blank();
    const margin = has(model, bar, 'gap') ? `(${value(bar, 'gap')} ?? 0)` : '0';
    writer.block('public var body: some View {', () => {
      writer.block('ZStack(alignment: .bottom) {', () => {
        writer.block('ScrollView {', () => {
          writer.block('VStack(spacing: 0) {', () => {
            writer.block(`if ${records.empty} {`, () => {
              writer.line(emptySlot);
              writer.indent(() => {
                for (const modifier of partModifiers(model, empty)) writer.line(modifier);
                writer.line('.multilineTextAlignment(.center)');
                writer.line('.fixedSize(horizontal: false, vertical: true)');
                writer.line('.frame(maxWidth: .infinity)');
              });
            }, '} else {');
            writer.indent(() => writer.line(bodySlot));
            writer.line('}');
          });
          writer.indent(() => {
            writer.line(`.padding(.bottom, showsBar ? barSize.height + bottomInset + ${margin} + ${margin} : 0)`);
            writer.line(`.werewolfPending(${records.pending}, label: ${records.pendingLabel} ?? strings.${pendingLabelKey})`);
          });
        });
        writer.block(`if ${records.selecting}, let ${barSlot} {`, () => {
          writer.block(`WerewolfFlowLayout(spacing: ${has(model, bar, 'gap') ? `${value(bar, 'gap')} ?? 0` : '0'}) {`, () => writer.line(barSlot));
          writer.indent(() => {
            for (const modifier of partModifiers(model, bar, { filled: true })) writer.line(modifier);
            writer.line('.werewolfMeasure($barSize)');
            writer.line(`.padding(.horizontal, ${margin})`);
            writer.line(`.padding(.bottom, bottomInset + ${margin})`);
            writer.line('.transition(.move(edge: .bottom).combined(with: .opacity))');
          });
        });
      });
      writer.indent(() => {
        for (const modifier of partModifiers(model, 'root')) writer.line(modifier);
        writer.line('.werewolfBarArrival(showsBar)');
        writer.line('.accessibilityElement(children: .contain)');
        writer.line(`.accessibilityLabel(${records.label})`);
        writer.line(`.accessibilityValue(${records.pending} ? (${records.pendingLabel} ?? strings.${pendingLabelKey}) : "")`);
      });
    });
    emitGroups(writer, model);
    emitShapes(writer, model);
  });
  writer.blank();
  writer.block(`extension ${type} where ${generic(barSlot)} == EmptyView {`, () => {
    writer.block('public init(', () => {
      const plain = params(false);
      plain.forEach((param, index) => writer.line(`${param}${index < plain.length - 1 ? ',' : ''}`));
    }, ') {');
    writer.indent(() => {
      for (const name of [records.label, records.pending, records.pendingLabel, records.empty, records.selecting]) writer.line(`self.${name} = ${name}`);
      writer.line(`self.${emptySlot} = ${emptySlot}()`);
      writer.line(`self.${barSlot} = nil`);
      writer.line(`self.${bodySlot} = ${bodySlot}()`);
    });
    writer.line('}');
  });
  const text = writer.toString();
  if (text.includes('.applying(') || text.includes('.applyingShadows(')) emitHelpers(writer, text);
  return { path: `${type}.swift`, content: writer.toString() };
}

function emitRate(ir, version) {
  const rate = rateOf(ir);
  const typeName = publicType(ir.name);
  const sizeType = `${typeName}Size`;
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  writer.block(`public enum ${sizeType} {`, () => {
    for (const v of ir.props?.[rate.size]?.values ?? ['sm', 'md', 'lg']) {
      writer.line(`case ${swiftEnumCase(v)}`);
    }
  });
  writer.blank();
  writer.block(`public struct ${typeName}: View {`, () => {
    writer.line(`private let ${rate.prop}: Int?`);
    writer.line(`private let ${rate.fallback}: Int`);
    writer.line(`private let ${rate.event}: ((Int) -> Void)?`);
    writer.line(`private let ${rate.max}: Int`);
    writer.line(`private let ${rate.size}: ${sizeType}`);
    writer.line(`private let ${rate.readOnly}: Bool`);
    writer.line(`private let ${rate.disabled}: Bool`);
    writer.line(`private let ${rate.label}: String`);
    writer.blank();
    writer.block('public init(', () => {
      writer.line(`${rate.prop}: Int? = nil,`);
      writer.line(`${rate.fallback}: Int = ${Number(ir.props?.[rate.fallback]?.default ?? 0)},`);
      writer.line(`${rate.event}: ((Int) -> Void)? = nil,`);
      writer.line(`${rate.max}: Int = ${Number(ir.props?.[rate.max]?.default ?? 5)},`);
      writer.line(`${rate.size}: ${sizeType} = .${swiftEnumCase(String(ir.props?.[rate.size]?.default ?? 'md'))},`);
      writer.line(`${rate.readOnly}: Bool = false,`);
      writer.line(`${rate.disabled}: Bool = false,`);
      writer.line(`${rate.label}: String = ""`);
    }, ') {');
    writer.indent(() => {
      writer.line(`self.${rate.prop} = ${rate.prop}`);
      writer.line(`self.${rate.fallback} = ${rate.fallback}`);
      writer.line(`self.${rate.event} = ${rate.event}`);
      writer.line(`self.${rate.max} = ${rate.max}`);
      writer.line(`self.${rate.size} = ${rate.size}`);
      writer.line(`self.${rate.readOnly} = ${rate.readOnly}`);
      writer.line(`self.${rate.disabled} = ${rate.disabled}`);
      writer.line(`self.${rate.label} = ${rate.label}`);
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line(`WerewolfRatingControl(value: ${rate.prop}, defaultValue: ${rate.fallback}, onValueChange: ${rate.event}, maxCount: ${rate.max}, size: sizeStep, readOnly: ${rate.readOnly}, disabled: ${rate.disabled}, label: ${rate.label})`);
      writer.line('    .werewolfHitArea()');
    });
    writer.blank();
    writer.block('private var sizeStep: WerewolfRatingStyleSize {', () => {
      writer.line(`switch ${rate.size} {`);
      writer.line('case .sm: return .sm');
      writer.line('case .md: return .md');
      writer.line('case .lg: return .lg');
      writer.line('}');
    });
  });
  writer.blank();
  return { path: `${typeName}.swift`, content: writer.toString() };
}
function emitNavigate(ir, version) {
  const nav = navigateOf(ir);
  const typeName = publicType(ir.name);
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  writer.block(`public struct ${typeName}: View {`, () => {
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.blank();
    writer.line(`private let ${nav.items}: [WerewolfBreadcrumbItem]`);
    writer.line(`private let ${nav.label}: String?`);
    writer.line(`private let ${nav.maxItems}: Int?`);
    writer.blank();
    writer.block('public init(', () => {
      writer.line(`${nav.items}: [WerewolfBreadcrumbItem],`);
      writer.line(`${nav.label}: String? = nil,`);
      writer.line(`${nav.maxItems}: Int? = nil`);
    }, ') {');
    writer.indent(() => {
      writer.line(`self.${nav.items} = ${nav.items}`);
      writer.line(`self.${nav.label} = ${nav.label}`);
      writer.line(`self.${nav.maxItems} = ${nav.maxItems}`);
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line(`WerewolfBreadcrumbControl(items: ${nav.items}, label: ${nav.label} ?? strings.breadcrumb, maxItems: ${nav.maxItems})`);
    });
  });
  writer.blank();
  return { path: `${typeName}.swift`, content: writer.toString() };
}

function emitPaginate(ir, version) {
  const pag = paginateOf(ir);
  const typeName = publicType(ir.name);
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  writer.block(`public struct ${typeName}: View {`, () => {
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.blank();
    writer.line(`private let ${pag.page}: Int`);
    writer.line(`private let ${pag.pageCount}: Int`);
    writer.line(`private let ${pag.siblingCount}: Int`);
    writer.line(`private let ${pag.label}: String?`);
    writer.line(`private let ${pag.previousLabel}: String?`);
    writer.line(`private let ${pag.nextLabel}: String?`);
    writer.line(`private let ${pag.event}: ((Int) -> Void)?`);
    writer.blank();
    writer.block('public init(', () => {
      writer.line(`${pag.page}: Int,`);
      writer.line(`${pag.pageCount}: Int,`);
      writer.line(`${pag.siblingCount}: Int = 1,`);
      writer.line(`${pag.label}: String? = nil,`);
      writer.line(`${pag.previousLabel}: String? = nil,`);
      writer.line(`${pag.nextLabel}: String? = nil,`);
      writer.line(`${pag.event}: ((Int) -> Void)? = nil`);
    }, ') {');
    writer.indent(() => {
      writer.line(`self.${pag.page} = ${pag.page}`);
      writer.line(`self.${pag.pageCount} = ${pag.pageCount}`);
      writer.line(`self.${pag.siblingCount} = ${pag.siblingCount}`);
      writer.line(`self.${pag.label} = ${pag.label}`);
      writer.line(`self.${pag.previousLabel} = ${pag.previousLabel}`);
      writer.line(`self.${pag.nextLabel} = ${pag.nextLabel}`);
      writer.line(`self.${pag.event} = ${pag.event}`);
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line(`WerewolfPaginationControl(page: ${pag.page}, pageCount: ${pag.pageCount}, siblingCount: ${pag.siblingCount}, label: ${pag.label} ?? strings.pagination, previousLabel: ${pag.previousLabel} ?? strings.previous, nextLabel: ${pag.nextLabel} ?? strings.next, onPageChange: ${pag.event})`);
    });
  });
  writer.blank();
  return { path: `${typeName}.swift`, content: writer.toString() };
}

function emitSort(ir, version) {
  const sort = sortOf(ir);
  const typeName = publicType(ir.name);
  const sizeType = `${typeName}Size`;
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  writer.block(`public enum ${sizeType}: String, CaseIterable, Sendable {`, () => {
    writer.line('case sm');
    writer.line('case md');
  });
  writer.blank();
  writer.block(`public struct ${typeName}: View {`, () => {
    writer.line(`private let ${sort.label}: String`);
    writer.line(`private let ${sort.items}: [WerewolfSortableItem]`);
    writer.line(`private let ${sort.prop}: [String]?`);
    writer.line(`private let ${sort.default}: [String]?`);
    writer.line(`private let ${sort.size}: ${sizeType}`);
    writer.line(`private let ${sort.disabled}: Bool`);
    writer.line(`private let ${sort.event}: (([String]) -> Void)?`);
    writer.blank();
    writer.block('public init(', () => {
      writer.line(`${sort.label}: String,`);
      writer.line(`${sort.items}: [WerewolfSortableItem],`);
      writer.line(`${sort.prop}: [String]? = nil,`);
      writer.line(`${sort.default}: [String]? = nil,`);
      writer.line(`${sort.size}: ${sizeType} = .md,`);
      writer.line(`${sort.disabled}: Bool = false,`);
      writer.line(`${sort.event}: (([String]) -> Void)? = nil`);
    }, ') {');
    writer.indent(() => {
      writer.line(`self.${sort.label} = ${sort.label}`);
      writer.line(`self.${sort.items} = ${sort.items}`);
      writer.line(`self.${sort.prop} = ${sort.prop}`);
      writer.line(`self.${sort.default} = ${sort.default}`);
      writer.line(`self.${sort.size} = ${sort.size}`);
      writer.line(`self.${sort.disabled} = ${sort.disabled}`);
      writer.line(`self.${sort.event} = ${sort.event}`);
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line(`WerewolfSortableListControl(items: ${sort.items}, value: ${sort.prop}, defaultValue: ${sort.default}, onValueChange: ${sort.event}, size: ${sort.size} == .sm ? .sm : .md, disabled: ${sort.disabled}, label: ${sort.label})`);
    });
  });
  writer.blank();
  return { path: `${typeName}.swift`, content: writer.toString() };
}

function emitTokenize(ir, version) {
  const tok = tokenizeOf(ir);
  const typeName = publicType(ir.name);
  const sizeType = `${typeName}Size`;
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  writer.block(`public enum ${sizeType} {`, () => {
    for (const s of ir.props?.[tok.size]?.values ?? ['sm', 'md', 'lg', 'xl']) {
      writer.line(`case ${swiftEnumCase(s)}`);
    }
  });
  writer.blank();
  writer.block(`public struct ${typeName}: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.werewolfIcons) private var werewolfIcons');
    writer.line(`private let ${tok.label}: String`);
    writer.line(`private let ${tok.prop}: [String]?`);
    writer.line(`private let ${tok.default}: [String]`);
    writer.line(`private let ${tok.event}: (([String]) -> Void)?`);
    writer.line(`private let ${tok.placeholder}: String`);
    writer.line(`private let ${tok.size}: ${sizeType}`);
    writer.line(`private let ${tok.max}: Int?`);
    writer.line(`private let ${tok.disabled}: Bool`);
    writer.line(`private let ${tok.invalid}: Bool`);
    writer.blank();
    writer.block('public init(', () => {
      writer.line(`${tok.label}: String = "",`);
      writer.line(`${tok.prop}: [String]? = nil,`);
      writer.line(`${tok.default}: [String] = [],`);
      writer.line(`${tok.event}: (([String]) -> Void)? = nil,`);
      writer.line(`${tok.placeholder}: String = "",`);
      writer.line(`${tok.size}: ${sizeType} = .${swiftEnumCase(String(ir.props?.[tok.size]?.default ?? 'md'))},`);
      writer.line(`${tok.max}: Int? = nil,`);
      writer.line(`${tok.disabled}: Bool = false,`);
      writer.line(`${tok.invalid}: Bool = false`);
    }, ') {');
    writer.indent(() => {
      for (const field of [tok.label, tok.prop, tok.default, tok.event, tok.placeholder, tok.size, tok.max, tok.disabled, tok.invalid]) {
        writer.line(`self.${field} = ${field}`);
      }
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.block('WerewolfTokenizerControl(', () => {
        writer.line(`label: ${tok.label},`);
        writer.line(`value: ${tok.prop},`);
        writer.line(`defaultValue: ${tok.default},`);
        writer.line(`onValueChange: ${tok.event},`);
        writer.line(`placeholder: ${tok.placeholder},`);
        writer.line('size: sizeStep,');
        writer.line(`maxCount: ${tok.max},`);
        writer.line(`disabled: ${tok.disabled},`);
        writer.line(`invalid: ${tok.invalid}`);
      }, ') { token, onRemove, isDisabled in');
      writer.indent(() => {
        writer.block('WerewolfToken(color: .gray) {', () => {
          writer.line('WerewolfTokenizerChipContent(label: token, canRemove: !isDisabled, onRemove: onRemove)');
        });
      });
      writer.line('}');
      writer.line('.werewolfHitArea()');
    });
    writer.blank();
    writer.block('private var sizeStep: WerewolfTokenizerSizeStep {', () => {
      writer.line(`switch ${tok.size} {`);
      writer.line('// werewolf:size=sm');
      writer.line('case .sm: return .sm');
      writer.line('// werewolf:size=md');
      writer.line('case .md: return .md');
      writer.line('// werewolf:size=lg');
      writer.line('case .lg: return .lg');
      writer.line('// werewolf:size=xl');
      writer.line('case .xl: return .xl');
      writer.line('}');
    });
  });
  writer.blank();
  return { path: `${typeName}.swift`, content: writer.toString() };
}

function emitColor(ir, version) {
  const color = colorOf(ir);
  const typeName = publicType(ir.name);
  const variantType = `${typeName}Variant`;
  const sizeType = `${typeName}Size`;
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  writer.block(`public enum ${variantType} {`, () => {
    for (const v of ir.props?.[color.variant]?.values ?? ['input', 'swatch', 'inline']) {
      writer.line(`case ${swiftEnumCase(v)}`);
    }
  });
  writer.blank();
  writer.block(`public enum ${sizeType} {`, () => {
    for (const s of ir.props?.[color.size]?.values ?? ['sm', 'md', 'lg', 'xl']) {
      writer.line(`case ${swiftEnumCase(s)}`);
    }
  });
  writer.blank();
  writer.block(`public struct ${typeName}: View {`, () => {
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.blank();
    writer.line(`private let ${color.label}: String`);
    writer.line(`private let ${color.prop}: String?`);
    writer.line(`private let ${color.default}: String`);
    writer.line(`private let ${color.event}: ((String) -> Void)?`);
    writer.line(`private let ${color.commit}: ((String) -> Void)?`);
    writer.line(`private let ${color.open}: Bool?`);
    writer.line(`private let ${color.defaultOpen}: Bool`);
    writer.line(`private let ${color.onOpenChange}: ((Bool) -> Void)?`);
    writer.line(`private let ${color.variant}: ${variantType}`);
    writer.line(`private let ${color.size}: ${sizeType}`);
    writer.line(`private let ${color.triggerLabel}: String?`);
    writer.line(`private let ${color.swatches}: [String]`);
    writer.line(`private let ${color.showHexField}: Bool`);
    writer.line(`private let ${color.areaLabel}: String?`);
    writer.line(`private let ${color.hueLabel}: String?`);
    writer.line(`private let ${color.hexLabel}: String?`);
    writer.line(`private let ${color.hexPlaceholder}: String?`);
    writer.line(`private let ${color.hexError}: String?`);
    writer.line(`private let ${color.title}: String?`);
    writer.line(`private let ${color.disabled}: Bool`);
    writer.line(`private let ${color.invalid}: Bool`);
    writer.blank();
    writer.block('public init(', () => {
      writer.line(`${color.label}: String = "",`);
      writer.line(`${color.prop}: String? = nil,`);
      writer.line(`${color.default}: String = "",`);
      writer.line(`${color.event}: ((String) -> Void)? = nil,`);
      writer.line(`${color.commit}: ((String) -> Void)? = nil,`);
      writer.line(`${color.open}: Bool? = nil,`);
      writer.line(`${color.defaultOpen}: Bool = false,`);
      writer.line(`${color.onOpenChange}: ((Bool) -> Void)? = nil,`);
      writer.line(`${color.variant}: ${variantType} = .${swiftEnumCase(String(ir.props?.[color.variant]?.default ?? 'input'))},`);
      writer.line(`${color.size}: ${sizeType} = .${swiftEnumCase(String(ir.props?.[color.size]?.default ?? 'md'))},`);
      writer.line(`${color.triggerLabel}: String? = nil,`);
      writer.line(`${color.swatches}: [String] = [],`);
      writer.line(`${color.showHexField}: Bool = true,`);
      writer.line(`${color.areaLabel}: String? = nil,`);
      writer.line(`${color.hueLabel}: String? = nil,`);
      writer.line(`${color.hexLabel}: String? = nil,`);
      writer.line(`${color.hexPlaceholder}: String? = nil,`);
      writer.line(`${color.hexError}: String? = nil,`);
      writer.line(`${color.title}: String? = nil,`);
      writer.line(`${color.disabled}: Bool = false,`);
      writer.line(`${color.invalid}: Bool = false`);
    }, ') {');
    writer.indent(() => {
      for (const field of [
        color.label, color.prop, color.default, color.event, color.commit,
        color.open, color.defaultOpen, color.onOpenChange, color.variant, color.size,
        color.triggerLabel, color.swatches, color.showHexField, color.areaLabel, color.hueLabel,
        color.hexLabel, color.hexPlaceholder, color.hexError, color.title, color.disabled, color.invalid,
      ]) {
        writer.line(`self.${field} = ${field}`);
      }
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.block('WerewolfColorPickerControl(', () => {
        writer.line(`label: ${color.label},`);
        writer.line(`value: ${color.prop},`);
        writer.line(`defaultValue: ${color.default},`);
        writer.line(`onValueChange: ${color.event},`);
        writer.line(`onValueCommit: ${color.commit},`);
        writer.line(`open: ${color.open},`);
        writer.line(`defaultOpen: ${color.defaultOpen},`);
        writer.line(`onOpenChange: ${color.onOpenChange},`);
        writer.line('mode: mode,');
        writer.line('size: sizeStep,');
        writer.line(`triggerLabel: ${color.triggerLabel},`);
        writer.line(`swatches: ${color.swatches},`);
        writer.line(`showHexField: ${color.showHexField},`);
        writer.line(`areaLabel: ${color.areaLabel} ?? strings.colorArea,`);
        writer.line(`hueLabel: ${color.hueLabel} ?? strings.colorHue,`);
        writer.line(`hexLabel: ${color.hexLabel} ?? strings.colorHex,`);
        writer.line(`hexPlaceholder: ${color.hexPlaceholder},`);
        writer.line(`hexError: ${color.hexError},`);
        writer.line(`title: ${color.title},`);
        writer.line(`disabled: ${color.disabled},`);
        writer.line(`invalid: ${color.invalid}`);
      }, ')');
      writer.line('.werewolfHitArea()');
    });
    writer.blank();
    writer.block('private var mode: WerewolfColorPickerMode {', () => {
      writer.line(`switch ${color.variant} {`);
      writer.line('// werewolf:variant=input');
      writer.line('case .input: return .input');
      writer.line('// werewolf:variant=swatch');
      writer.line('case .swatch: return .swatch');
      writer.line('// werewolf:variant=inline');
      writer.line('case .inline: return .inline');
      writer.line('}');
    });
    writer.blank();
    writer.block('private var sizeStep: WerewolfColorPickerSizeStep {', () => {
      writer.line(`switch ${color.size} {`);
      writer.line('// werewolf:size=sm');
      writer.line('case .sm: return .sm');
      writer.line('// werewolf:size=md');
      writer.line('case .md: return .md');
      writer.line('// werewolf:size=lg');
      writer.line('case .lg: return .lg');
      writer.line('// werewolf:size=xl');
      writer.line('case .xl: return .xl');
      writer.line('}');
    });
  });
  writer.blank();
  return { path: `${typeName}.swift`, content: writer.toString() };
}

function emitRange(source, version) {
  const range = rangeOf(source);
  const model = buildModel(source);
  const { prop, fallback, event, commit, min, max, step, variant, steps, label, haptics } = range;
  const stepsCase = `.${swiftEnumCase(steps)}`;
  const variantDefault = `.${swiftEnumCase(String(source.props[variant].default ?? source.props[variant].values[0]))}`;
  const defaultValue = source.props[fallback]?.default ?? 0;
  const minDefault = source.props[min]?.default ?? 0;
  const maxDefault = source.props[max]?.default ?? 100;
  const stepDefault = source.props[step]?.default ?? 1;
  const hapticsDefault = source.props[haptics]?.default === false ? 'false' : 'true';
  const arg = (part, property, fallbackValue) => (has(model, part, property) ? `${value(part, property)} ?? ${fallbackValue}` : fallbackValue);
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  for (const name of [variant]) {
    writer.block(`public enum ${enumTypeName(model, name)} {`, () => {
      for (const entry of source.props[name].values) {
        const caseName = swiftEnumCase(entry);
        writer.line(`case ${SWIFT_KEYWORDS.has(caseName) ? `\`${caseName}\`` : caseName}`);
      }
    });
    writer.blank();
  }
  writer.block(`public struct ${model.typeName}: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.isEnabled) private var isEnabled');
    writer.line('@FocusState private var isFocused: Bool');
    writer.line('@State private var current: Double');
    writer.blank();
    writer.line(`private let ${label}: String`);
    writer.line(`private let ${prop}: Double?`);
    writer.line(`private let ${event}: ((Double) -> Void)?`);
    if (commit) writer.line(`private let ${commit}: ((Double) -> Void)?`);
    writer.line(`private let ${min}: Double`);
    writer.line(`private let ${max}: Double`);
    writer.line(`private let ${step}: Double`);
    writer.line(`private let ${variant}: ${enumTypeName(model, variant)}`);
    if (haptics) writer.line(`private let ${haptics}: Bool`);
    writer.blank();
    writer.block('public init(', () => {
      writer.line(`${label}: String,`);
      writer.line(`${prop}: Double? = nil,`);
      writer.line(`${fallback}: Double = ${defaultValue},`);
      writer.line(`${event}: ((Double) -> Void)? = nil,`);
      if (commit) writer.line(`${commit}: ((Double) -> Void)? = nil,`);
      writer.line(`${min}: Double = ${minDefault},`);
      writer.line(`${max}: Double = ${maxDefault},`);
      writer.line(`${step}: Double = ${stepDefault},`);
      writer.line(`${variant}: ${enumTypeName(model, variant)} = ${variantDefault}${haptics ? ',' : ''}`);
      if (haptics) writer.line(`${haptics}: Bool = ${hapticsDefault}`);
    }, ') {');
    writer.indent(() => {
      writer.line(`self.${label} = ${label}`);
      writer.line(`self.${prop} = ${prop}`);
      writer.line(`self._current = State(initialValue: ${fallback})`);
      writer.line(`self.${event} = ${event}`);
      if (commit) writer.line(`self.${commit} = ${commit}`);
      writer.line(`self.${min} = ${min}`);
      writer.line(`self.${max} = ${max}`);
      writer.line(`self.${step} = ${step}`);
      writer.line(`self.${variant} = ${variant}`);
      if (haptics) writer.line(`self.${haptics} = ${haptics}`);
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line('WerewolfSliderControl(');
      writer.indent(() => {
        writer.line(`label: ${label},`);
        writer.line('value: resolved,');
        writer.line(`lower: ${min},`);
        writer.line(`upper: ${max},`);
        writer.line(`step: ${step},`);
        writer.line(`snaps: ${variant} == ${stepsCase},`);
        writer.line(`haptics: ${haptics ?? 'false'},`);
        writer.line('focused: isFocused,');
        writer.line('style: style,');
        writer.line('onChange: change,');
        writer.line('onCommit: commit');
      });
      writer.line(')');
      writer.line('.keyboardFocus($isFocused)');
      writer.line('.werewolfHitArea()');
    });
    writer.blank();
    writer.block('private var resolved: Double {', () => {
      writer.line(`WerewolfRange.clamp(${prop} ?? current, min: ${min}, max: ${max})`);
    });
    writer.blank();
    writer.block('private func change(_ next: Double) {', () => {
      writer.line(`if ${prop} == nil { current = next }`);
      writer.line(`${event}?(next)`);
    });
    writer.blank();
    writer.block('private func commit(_ next: Double) {', () => {
      writer.line(commit ? `${commit}?(next)` : '_ = next');
    });
    writer.blank();
    writer.block('private var style: WerewolfSliderStyle {', () => {
      writer.line('WerewolfSliderStyle(');
      writer.indent(() => {
        const rest = 'rangeColor ?? rangeBackgroundColor ?? .clear';
        writer.line(`trackColor: ${arg('track', 'background-color', '.clear')},`);
        writer.line(`rangeColor: ${rest},`);
        writer.line(`trackHeight: ${arg('track', 'height', '0')},`);
        writer.line(`trackBorderWidth: ${arg('track', 'border-width', '0')},`);
        writer.line(`trackInsetShadow: ${arg('track', 'inset-shadow', '[]')},`);
        writer.line(`thumbColor: ${arg('thumb', 'background-color', '.clear')},`);
        writer.line(`thumbBorderColor: ${arg('thumb', 'border-color', '.clear')},`);
        writer.line(`thumbBorderWidth: ${arg('thumb', 'border-width', '0')},`);
        writer.line(`thumbRadius: ${arg('thumb', 'border-radius', '0')},`);
        writer.line(`thumbShadow: ${arg('thumb', 'box-shadow', '[]')},`);
        writer.line(`thumbWidth: ${arg('thumb', 'width', '0')},`);
        writer.line(`thumbHeight: ${arg('thumb', 'height', '0')},`);
        writer.line(`focusColor: ${has(model, 'thumb', 'outline-color') ? value('thumb', 'outline-color') : 'nil'},`);
        writer.line(`gripColor: ${arg('grip', 'color', '.clear')},`);
        writer.line(`gripWidth: ${arg('grip', 'width', '0')},`);
        writer.line(`gripHeight: ${arg('grip', 'height', '0')},`);
        writer.line(`tickColor: ${arg('indicator', 'color', '.clear')},`);
        writer.line(`tickActiveColor: ${rest},`);
        writer.line(`tickWidth: ${arg('indicator', 'width', '0')},`);
        writer.line(`tickHeight: ${arg('indicator', 'height', '0')},`);
        writer.line(`tickGap: ${arg('indicator', 'gap', '0')},`);
        writer.line('bubble: WerewolfSliderBubbleStyle(');
        writer.indent(() => {
          writer.line(`background: ${arg('value', 'background-color', '.clear')},`);
          writer.line(`foreground: ${arg('value', 'color', '.clear')},`);
          writer.line(`radius: ${arg('value', 'border-radius', '0')},`);
          writer.line(`shadow: ${arg('value', 'box-shadow', '[]')},`);
          writer.line(`role: ${fontRole(model, 'value')},`);
          writer.line(`fontSize: ${arg('value', 'font-size', '0')},`);
          writer.line(`horizontalPadding: ${arg('value', 'padding-inline', '0')},`);
          writer.line(`verticalPadding: ${arg('value', 'padding-block', '0')},`);
          writer.line(`gap: ${arg('value', 'gap', '0')}`);
        });
        writer.line(')');
      });
      writer.line(')');
    });
    emitGroups(writer, model);
  });
  writer.blank();
  const text = writer.toString();
  if (text.includes('.keyboardFocus(')) emitHelpers(writer, text);
  return { path: `${model.typeName}.swift`, content: writer.toString() };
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
  return tokenReference(binding.token, { platform: 'swift', type: binding.type });
}

function emitCalendar(source, version) {
  const model = buildModel(source);
  const modeEnum = enumTypeName(model, 'mode');
  const modeDefault = `.${swiftEnumCase(String(source.props.mode?.default ?? 'single'))}`;
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  writer.block(`public enum ${modeEnum} {`, () => {
    for (const entry of source.props.mode.values) {
      writer.line(`case ${swiftEnumCase(entry)}`);
    }
  });
  writer.blank();
  writer.block(`public struct ${model.typeName}: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.line('@Environment(\\.isEnabled) private var isEnabled');
    writer.line('@State private var current: WerewolfDatePickerValue?');
    writer.line('@State private var latch = WerewolfControlLatch()');
    writer.blank();
    writer.line(`private let mode: ${modeEnum}`);
    writer.line('private let value: WerewolfDatePickerValue?');
    writer.line('private let onValueChange: ((WerewolfDatePickerValue?) -> Void)?');
    writer.line('private let minDate: String?');
    writer.line('private let maxDate: String?');
    writer.line('private let weekStartsOn: Int?');
    writer.line('private let rangeStartLabel: String?');
    writer.line('private let rangeEndLabel: String?');
    writer.blank();
    writer.block('public init(', () => {
      writer.line(`mode: ${modeEnum} = ${modeDefault},`);
      writer.line('value: WerewolfDatePickerValue? = nil,');
      writer.line('defaultValue: WerewolfDatePickerValue? = nil,');
      writer.line('onValueChange: ((WerewolfDatePickerValue?) -> Void)? = nil,');
      writer.line('minDate: String? = nil,');
      writer.line('maxDate: String? = nil,');
      writer.line('weekStartsOn: Int? = nil,');
      writer.line('rangeStartLabel: String? = nil,');
      writer.line('rangeEndLabel: String? = nil');
    }, ') {');
    writer.indent(() => {
      writer.line('self.mode = mode');
      writer.line('self.value = value');
      writer.line('self._current = State(initialValue: defaultValue)');
      writer.line('self.onValueChange = onValueChange');
      writer.line('self.minDate = minDate');
      writer.line('self.maxDate = maxDate');
      writer.line('self.weekStartsOn = weekStartsOn');
      writer.line('self.rangeStartLabel = rangeStartLabel');
      writer.line('self.rangeEndLabel = rangeEndLabel');
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line('WerewolfCalendarGrid(');
      writer.indent(() => {
        writer.line('isRange: mode == .range,');
        writer.line('value: latch.see(value != nil) ? value : current,');
        writer.line('minDate: minDate,');
        writer.line('maxDate: maxDate,');
        writer.line('weekStartsOn: weekStartsOn,');
        writer.line('rangeStartLabel: rangeStartLabel ?? strings.rangeStart,');
        writer.line('rangeEndLabel: rangeEndLabel ?? strings.rangeEnd,');
        writer.line('style: style,');
        writer.line('onChange: change');
      });
      writer.line(')');
      writer.line('.werewolfPressScale(false)');
      writer.line('.werewolfHitArea()');
    });
    writer.blank();
    writer.block('private func change(_ next: WerewolfDatePickerValue?) {', () => {
      writer.line('if !latch.see(value != nil) { current = next }');
      writer.line('onValueChange?(next)');
    });
    writer.blank();
    writer.block('private var style: WerewolfCalendarStyle {', () => {
      writer.line('WerewolfCalendarStyle(');
      writer.indent(() => {
        writer.line(`rootFontFamily: ${calendarToken(source, 'default', 'root', 'font-family', 't.fontFamilySans')},`);
        writer.line(`rootColor: ${calendarToken(source, 'default', 'root', 'color', 't.colorTextPrimary')},`);
        writer.line(`rootPadding: ${calendarToken(source, 'default', 'root', 'padding', 't.spacingMd')},`);
        writer.line(`labelFontSize: ${calendarToken(source, 'default', 'label', 'font-size', 't.fontSizeSm')},`);
        writer.line(`labelFontWeight: ${calendarToken(source, 'default', 'label', 'font-weight', 't.fontWeightMedium')},`);
        writer.line(`labelHeight: ${calendarToken(source, 'default', 'label', 'height', 't.sizeElementMd')},`);
        writer.line(`headFontSize: ${calendarToken(source, 'default', 'head', 'font-size', 't.fontSizeXs')},`);
        writer.line(`headFontWeight: ${calendarToken(source, 'default', 'head', 'font-weight', 't.fontWeightMedium')},`);
        writer.line(`headColor: ${calendarToken(source, 'default', 'head', 'color', 't.colorTextSecondary')},`);
        writer.line(`itemHeight: ${calendarToken(source, 'default', 'item', 'height', 't.sizeElementMd')},`);
        writer.line(`itemBorderWidth: ${calendarToken(source, 'default', 'item', 'border-width', 't.borderWidth')},`);
        writer.line(`itemRadius: ${calendarToken(source, 'default', 'item', 'border-radius', 't.radiusElement')},`);
        writer.line(`itemFontSize: ${calendarToken(source, 'default', 'item', 'font-size', 't.fontSizeSm')},`);
        writer.line(`itemFontWeight: ${calendarToken(source, 'default', 'item', 'font-weight', 't.fontWeightMedium')},`);
        writer.line(`itemHoverOverlay: ${calendarToken(source, 'hover', 'item', 'overlay', 't.colorOverlayHover')},`);
        writer.line(`itemPressedOverlay: ${calendarToken(source, 'pressed', 'item', 'overlay', 't.colorOverlayPressed')},`);
        writer.line(`itemDisabledColor: ${calendarToken(source, 'disabled', 'item', 'color', 't.colorTextDisabled')},`);
        writer.line(`selectedBackgroundColor: ${calendarToken(source, 'selected', 'item', 'background-color', 't.colorAccent')},`);
        writer.line(`selectedColor: ${calendarToken(source, 'selected', 'item', 'color', 't.colorTextOnAccent')},`);
        writer.line(`iconColor: ${calendarToken(source, 'default', 'icon', 'color', 't.colorIconSecondary')},`);
        writer.line(`rangeBackgroundColor: ${calendarToken(source, 'default', 'range', 'background-color', 't.colorAccentMuted')},`);
        writer.line(`rangeColor: ${calendarToken(source, 'default', 'range', 'color', 't.colorTextOnMuted')},`);
        writer.line(`focusRingColor: ${calendarToken(source, 'focus-visible', 'item', 'outline-color', 't.colorFocusRing')},`);
        writer.line(`focusRingWidth: ${calendarToken(source, 'focus-visible', 'item', 'outline-width', 't.outlineWidthFocusRing')},`);
        writer.line(`focusRingOffset: ${calendarToken(source, 'focus-visible', 'item', 'outline-offset', 't.outlineOffsetFocusRing')},`);
        writer.line(`itemTransitionDuration: ${calendarToken(source, 'default', 'item', 'transition-duration', 't.durationFast')},`);
        writer.line(`itemTransitionEasing: ${calendarToken(source, 'default', 'item', 'transition-timing-function', 't.easeStandard')},`);
        writer.line(`itemScalePressed: ${calendarToken(source, 'pressed', 'item', 'scale', 't.scalePressed')}`);
      });
      writer.line(')');
    });
  });
  writer.blank();
  return { path: `${model.typeName}.swift`, content: writer.toString() };
}

function emojiPickerToken(source, state, part, property, fallback) {
  const combination = source.combinations.find((entry) => entry.state === state);
  const binding = combination?.bindings.findLast((entry) => entry.part === part && entry.property === property);
  if (!binding?.token) return fallback;
  return tokenReference(binding.token, { platform: 'swift', type: binding.type });
}

function emitMessageActions(source, version) {
  const model = buildModel(source);
  const pinnedDefault = source.props?.pinned?.default === true ? 'true' : 'false';
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  writer.block(`public struct ${model.typeName}<Content: View>: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.blank();
    writer.line('private let onReact: ((String) -> Void)?');
    writer.line('private let quickReactions: [String]');
    writer.line('private let frequentEmoji: [String]?');
    writer.line('private let onReply: (() -> Void)?');
    writer.line('private let onForward: (() -> Void)?');
    writer.line('private let pinned: Bool');
    writer.line('private let onPinnedChange: ((Bool) -> Void)?');
    writer.line('private let onSelect: (() -> Void)?');
    writer.line('private let sections: [WerewolfMenuSection]');
    writer.line('private let disabled: Bool');
    writer.line('private let labels: WerewolfMessageActionsLabels?');
    writer.line('private let content: Content');
    writer.blank();
    writer.block('public init(', () => {
      writer.line('onReact: ((String) -> Void)? = nil,');
      writer.line('quickReactions: [String] = WerewolfMessageActionsDefaults.quickReactions,');
      writer.line('frequentEmoji: [String]? = nil,');
      writer.line('onReply: (() -> Void)? = nil,');
      writer.line('onForward: (() -> Void)? = nil,');
      writer.line(`pinned: Bool = ${pinnedDefault},`);
      writer.line('onPinnedChange: ((Bool) -> Void)? = nil,');
      writer.line('onSelect: (() -> Void)? = nil,');
      writer.line('sections: [WerewolfMenuSection] = [],');
      writer.line('disabled: Bool = false,');
      writer.line('labels: WerewolfMessageActionsLabels? = nil,');
      writer.line('@ViewBuilder content: () -> Content');
    }, ') {');
    writer.indent(() => {
      writer.line('self.onReact = onReact');
      writer.line('self.quickReactions = quickReactions');
      writer.line('self.frequentEmoji = frequentEmoji');
      writer.line('self.onReply = onReply');
      writer.line('self.onForward = onForward');
      writer.line('self.pinned = pinned');
      writer.line('self.onPinnedChange = onPinnedChange');
      writer.line('self.onSelect = onSelect');
      writer.line('self.sections = sections');
      writer.line('self.disabled = disabled');
      writer.line('self.labels = labels');
      writer.line('self.content = content()');
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line('let resolvedLabels = labels ?? WerewolfMessageActionsLabels(strings: strings)');
      writer.line('WerewolfMessageActionsView(');
      writer.indent(() => {
        writer.line('onReact: onReact,');
        writer.line('quickReactions: quickReactions,');
        writer.line('frequentEmoji: frequentEmoji,');
        writer.line('onReply: onReply,');
        writer.line('onForward: onForward,');
        writer.line('pinned: pinned,');
        writer.line('onPinnedChange: onPinnedChange,');
        writer.line('onSelect: onSelect,');
        writer.line('sections: sections,');
        writer.line('disabled: disabled,');
        writer.line('labels: resolvedLabels,');
        writer.line('style: style,');
        writer.line('pickerSheet: { isPresented, onPick in');
        writer.indent(() => {
          writer.line('WerewolfSheet(isPresented: isPresented, title: resolvedLabels.emojiPicker.picker) {');
          writer.indent(() => {
            writer.line('WerewolfEmojiPicker(');
            writer.indent(() => {
              writer.line('onEmojiSelect: onPick,');
              writer.line('frequent: frequentEmoji ?? quickReactions,');
              writer.line('autoFocus: true,');
              writer.line('labels: resolvedLabels.emojiPicker');
            });
            writer.line(')');
          });
          writer.line('}');
        });
        writer.line('},');
        writer.line('content: content');
      });
      writer.line(')');
      writer.line('.werewolfHitArea()');
      writer.line('.werewolfPressScale(false)');
    });
    writer.blank();
    writer.block('private var style: WerewolfMessageActionsStyle {', () => {
      writer.line('WerewolfMessageActionsStyle(');
      writer.indent(() => {
        writer.line(`rootFontFamily: ${calendarToken(source, 'default', 'root', 'font-family', 't.fontFamilySans')},`);
        writer.line(`rootGap: ${calendarToken(source, 'default', 'root', 'gap', 't.spacing2xs')},`);
        writer.line(`rootRadius: ${calendarToken(source, 'default', 'root', 'border-radius', 't.radiusElement')},`);
        writer.line(`rootBackgroundColor: ${calendarToken(source, 'default', 'root', 'background-color', 't.colorBackgroundRaised')},`);
        writer.line(`rootPadding: ${calendarToken(source, 'default', 'root', 'padding', 't.spacing2xs')},`);
        writer.line(`rootShadow: ${calendarToken(source, 'default', 'root', 'box-shadow', 't.shadowMed')},`);
        writer.line(`rootRingColor: ${calendarToken(source, 'default', 'root', 'ring-color', 't.colorBorder')},`);
        writer.line(`reactionRadius: ${calendarToken(source, 'default', 'reaction', 'border-radius', 't.radiusElement')},`);
        writer.line(`reactionFontSize: ${calendarToken(source, 'default', 'reaction', 'font-size', 't.fontSizeXl')},`);
        writer.line(`reactionHoverOverlay: ${calendarToken(source, 'hover', 'reaction', 'overlay', 't.colorOverlayHover')},`);
        writer.line(`reactionPressedOverlay: ${calendarToken(source, 'pressed', 'reaction', 'overlay', 't.colorOverlayPressed')},`);
        writer.line(`reactionScalePressed: ${calendarToken(source, 'pressed', 'reaction', 'scale', 't.scalePressed')},`);
        writer.line(`reactionTransitionDuration: ${calendarToken(source, 'default', 'reaction', 'transition-duration', 't.durationFast')},`);
        writer.line(`reactionTransitionEasing: ${calendarToken(source, 'default', 'reaction', 'transition-timing-function', 't.easeStandard')},`);
        writer.line(`focusRingColor: ${calendarToken(source, 'focus-visible', 'reaction', 'outline-color', 't.colorFocusRing')},`);
        writer.line(`focusRingWidth: ${calendarToken(source, 'focus-visible', 'reaction', 'outline-width', 't.outlineWidthFocusRing')},`);
        writer.line(`focusRingOffset: ${calendarToken(source, 'focus-visible', 'reaction', 'outline-offset', 't.outlineOffsetFocusRing')}`);
      });
      writer.line(')');
    });
  });
  writer.blank();
  return { path: `${model.typeName}.swift`, content: writer.toString() };
}

function emitEmojiPicker(source, version) {
  const model = buildModel(source);
  const columnsDefault = Number(source.props?.columns?.default ?? 8);
  const autoFocusDefault = source.props?.autoFocus?.default === true;
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  writer.block(`public struct ${model.typeName}: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.blank();
    writer.line('private let onEmojiSelect: ((String) -> Void)?');
    writer.line('private let frequent: [String]');
    writer.line('private let categories: [WerewolfEmojiCategory]');
    writer.line('private let columns: Int');
    writer.line('private let autoFocus: Bool');
    writer.line('private let labels: WerewolfEmojiPickerLabels?');
    writer.blank();
    writer.block('public init(', () => {
      writer.line('onEmojiSelect: ((String) -> Void)? = nil,');
      writer.line('frequent: [String] = [],');
      writer.line('categories: [WerewolfEmojiCategory] = WerewolfEmojiData.categories,');
      writer.line(`columns: Int = ${columnsDefault},`);
      writer.line(`autoFocus: Bool = ${autoFocusDefault},`);
      writer.line('labels: WerewolfEmojiPickerLabels? = nil');
    }, ') {');
    writer.indent(() => {
      writer.line('self.onEmojiSelect = onEmojiSelect');
      writer.line('self.frequent = frequent');
      writer.line('self.categories = categories');
      writer.line('self.columns = columns');
      writer.line('self.autoFocus = autoFocus');
      writer.line('self.labels = labels');
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line('WerewolfEmojiPickerView(');
      writer.indent(() => {
        writer.line('frequent: frequent,');
        writer.line('categories: categories,');
        writer.line('columns: columns,');
        writer.line('autoFocus: autoFocus,');
        writer.line('labels: labels ?? WerewolfEmojiPickerLabels(strings: strings),');
        writer.line('style: style,');
        writer.line('onEmojiSelect: onEmojiSelect');
      });
      writer.line(')');
      writer.line('.werewolfPressScale(false)');
    });
    writer.blank();
    writer.block('private var style: WerewolfEmojiPickerStyle {', () => {
      writer.line('WerewolfEmojiPickerStyle(');
      writer.indent(() => {
        writer.line(`rootFontFamily: ${calendarToken(source, 'default', 'root', 'font-family', 't.fontFamilySans')},`);
        writer.line(`rootGap: ${calendarToken(source, 'default', 'root', 'gap', 't.spacingSm')},`);
        writer.line(`navGap: ${calendarToken(source, 'default', 'nav', 'gap', 't.spacing2xs')},`);
        writer.line(`categoryRadius: ${calendarToken(source, 'default', 'category', 'border-radius', 't.radiusElement')},`);
        writer.line(`categoryColor: ${calendarToken(source, 'default', 'category', 'color', 't.colorIconSecondary')},`);
        writer.line(`categoryCurrentBackgroundColor: ${emojiPickerToken(source, 'current', 'category', 'background-color', 't.colorAccentMuted')},`);
        writer.line(`categoryCurrentColor: ${emojiPickerToken(source, 'current', 'category', 'color', 't.colorIconAccent')},`);
        writer.line(`categoryHoverOverlay: ${calendarToken(source, 'hover', 'category', 'overlay', 't.colorOverlayHover')},`);
        writer.line(`categoryPressedOverlay: ${calendarToken(source, 'pressed', 'category', 'overlay', 't.colorOverlayPressed')},`);
        writer.line(`viewportRadius: ${calendarToken(source, 'default', 'viewport', 'border-radius', 't.radiusContainer')},`);
        writer.line(`sectionGap: ${calendarToken(source, 'default', 'section', 'gap', 't.spacingXs')},`);
        writer.line(`sectionPaddingBottom: ${calendarToken(source, 'default', 'section', 'padding-bottom', 't.spacingSm')},`);
        writer.line(`headingFontSize: ${calendarToken(source, 'default', 'heading', 'font-size', 't.fontSizeXs')},`);
        writer.line(`headingFontWeight: ${calendarToken(source, 'default', 'heading', 'font-weight', 't.fontWeightMedium')},`);
        writer.line(`headingColor: ${calendarToken(source, 'default', 'heading', 'color', 't.colorTextSecondary')},`);
        writer.line(`itemRadius: ${calendarToken(source, 'default', 'item', 'border-radius', 't.radiusElement')},`);
        writer.line(`itemFontSize: ${calendarToken(source, 'default', 'item', 'font-size', 't.fontSizeXl')},`);
        writer.line(`itemHoverOverlay: ${calendarToken(source, 'hover', 'item', 'overlay', 't.colorOverlayHover')},`);
        writer.line(`itemPressedOverlay: ${calendarToken(source, 'pressed', 'item', 'overlay', 't.colorOverlayPressed')},`);
        writer.line(`itemScalePressed: ${calendarToken(source, 'pressed', 'item', 'scale', 't.scalePressed')},`);
        writer.line(`itemTransitionDuration: ${calendarToken(source, 'default', 'item', 'transition-duration', 't.durationFast')},`);
        writer.line(`itemTransitionEasing: ${calendarToken(source, 'default', 'item', 'transition-timing-function', 't.easeStandard')},`);
        writer.line(`focusRingColor: ${calendarToken(source, 'focus-visible', 'item', 'outline-color', 't.colorFocusRing')},`);
        writer.line(`focusRingWidth: ${calendarToken(source, 'focus-visible', 'item', 'outline-width', 't.outlineWidthFocusRing')},`);
        writer.line(`focusRingOffset: ${calendarToken(source, 'focus-visible', 'item', 'outline-offset', 't.outlineOffsetFocusRing')},`);
        writer.line(`emptyFontSize: ${calendarToken(source, 'default', 'empty', 'font-size', 't.fontSizeSm')},`);
        writer.line(`emptyColor: ${calendarToken(source, 'default', 'empty', 'color', 't.colorTextSecondary')}`);
      });
      writer.line(')');
    });
  });
  writer.blank();
  return { path: `${model.typeName}.swift`, content: writer.toString() };
}

function emitTip(ir, version) {
  const tip = tipOf(ir);
  const typeName = publicType(ir.name);
  const sideDefault = `.${swiftEnumCase(String(ir.props?.[tip.side]?.default ?? 'top'))}`;
  const alignDefault = `.${swiftEnumCase(String(ir.props?.[tip.align]?.default ?? 'center'))}`;
  const disabledDefault = ir.props?.[tip.disabled]?.default === true ? 'true' : 'false';
  const hasOpen = Boolean(tip.open);
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  writer.block(`public struct ${typeName}<TriggerContent: View>: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var theme');
    writer.line(`private let ${tip.content}: String`);
    writer.line(`private let ${tip.side}: WerewolfOverlaySide`);
    writer.line(`private let ${tip.align}: WerewolfOverlayAlign`);
    writer.line(`private let ${tip.disabled}: Bool`);
    if (hasOpen) writer.line('private let isPresented: Binding<Bool>?');
    writer.line('private let trigger: TriggerContent');
    writer.blank();
    writer.block('public init(', () => {
      writer.line(`_ ${tip.content}: String,`);
      writer.line(`${tip.side}: WerewolfOverlaySide = ${sideDefault},`);
      writer.line(`${tip.align}: WerewolfOverlayAlign = ${alignDefault},`);
      writer.line(`${tip.disabled}: Bool = ${disabledDefault},`);
      if (hasOpen) writer.line('isPresented: Binding<Bool>? = nil,');
      writer.line('@ViewBuilder trigger: () -> TriggerContent');
    }, ') {');
    writer.indent(() => {
      writer.line(`self.${tip.content} = ${tip.content}`);
      writer.line(`self.${tip.side} = ${tip.side}`);
      writer.line(`self.${tip.align} = ${tip.align}`);
      writer.line(`self.${tip.disabled} = ${tip.disabled}`);
      if (hasOpen) writer.line('self.isPresented = isPresented');
      writer.line('self.trigger = trigger()');
    });
    writer.line('}');
    writer.blank();
    writer.block('private var rootBackgroundColor: Color {', () => {
      writer.line('let t = theme');
      writer.line('// werewolf:property=root.background-color');
      writer.line('return t.colorBackgroundInverse');
    });
    writer.blank();
    writer.block('private var rootColor: Color {', () => {
      writer.line('let t = theme');
      writer.line('// werewolf:property=root.color');
      writer.line('return t.colorTextInverse');
    });
    writer.blank();
    writer.block('private var rootBorderWidth: CGFloat {', () => {
      writer.line('let t = theme');
      writer.line('// werewolf:property=root.border-width');
      writer.line('return t.borderWidth');
    });
    writer.blank();
    writer.block('private var rootBorderRadius: CGFloat {', () => {
      writer.line('let t = theme');
      writer.line('// werewolf:property=root.border-radius');
      writer.line('return t.radiusElement');
    });
    writer.blank();
    writer.block('private var rootBoxShadow: [WerewolfShadowLayer] {', () => {
      writer.line('let t = theme');
      writer.line('// werewolf:property=root.box-shadow');
      writer.line('return t.shadowMed');
    });
    writer.blank();
    writer.block('private var rootFontFamily: String {', () => {
      writer.line('let t = theme');
      writer.line('// werewolf:property=root.font-family');
      writer.line('return t.fontFamilySans');
    });
    writer.blank();
    writer.block('private var rootFontSize: CGFloat {', () => {
      writer.line('let t = theme');
      writer.line('// werewolf:property=root.font-size');
      writer.line('return t.fontSizeSm');
    });
    writer.blank();
    writer.block('private var rootPaddingInline: CGFloat {', () => {
      writer.line('let t = theme');
      writer.line('// werewolf:property=root.padding-inline');
      writer.line('return t.spacingSm');
    });
    writer.blank();
    writer.block('private var rootPaddingBlock: CGFloat {', () => {
      writer.line('let t = theme');
      writer.line('// werewolf:property=root.padding-block');
      writer.line('return t.spacingXs');
    });
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line('let t = theme');
      writer.line('trigger');
      writer.indent(() => {
        const args = [
          tip.content,
          `${tip.side}: ${tip.side}`,
          `${tip.align}: ${tip.align}`,
          `${tip.disabled}: ${tip.disabled}`,
        ];
        if (hasOpen) args.push('isPresented: isPresented');
        writer.block(`.werewolfTip(${args.join(', ')}) {`, () => {
          writer.line(`WerewolfTooltipLabel(${tip.content}, fontFamily: rootFontFamily, fontSize: rootFontSize)`);
          writer.indent(() => {
            writer.line('.foregroundStyle(rootColor)');
            writer.line('.padding(.horizontal, rootPaddingInline)');
            writer.line('.padding(.vertical, rootPaddingBlock)');
            writer.line('.werewolfInsetShadow(rootBoxShadow, in: WerewolfRoundedRectangle(cornerRadius: rootBorderRadius, theme: t), edge: rootBorderWidth)');
            writer.line('.background(WerewolfRoundedRectangle(cornerRadius: rootBorderRadius, theme: t).fill(rootBackgroundColor))');
            writer.line('.overlay { WerewolfRoundedRectangle(cornerRadius: rootBorderRadius, theme: t).strokeBorder(Color.clear, lineWidth: rootBorderWidth) }');
            writer.line('.applyingShadows(rootBoxShadow)');
          });
        }, '}');
      });
    });
  });
  emitHelpers(writer, writer.toString());
  return { path: `${typeName}.swift`, content: writer.toString() };
}

function emitBar(source, version) {
  const { select, group, item } = splitSelect(source);
  const groupModel = buildModel(group);
  const itemModel = buildModel(item);
  const dot = barDot(source);
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  emitBarContext(writer, groupModel, dot);
  emitBarGroup(writer, groupModel, select, dot);
  emitBarRendering(writer, groupModel, select);
  emitBarItem(writer, itemModel, select, dot);
  emitBarItemRendering(writer, itemModel, select, dot);
  emitBarItemStyle(writer, itemModel, select, dot);
  const text = writer.toString();
  if (text.includes('.applying(') || text.includes('applyingShadows')) emitHelpers(writer, text);
  return { path: `${groupModel.typeName}.swift`, content: writer.toString() };
}

// An item dot (something new, no number) named through the bar's dotLabel. A count above zero wins over it.
function barDot(ir) {
  return ir.props?.dot?.type === 'boolean' && ir.props?.dotLabel?.type === 'function';
}

function emitBarContext(writer, model, dot) {
  const name = `${model.typeName}Selection`;
  writer.block(`fileprivate struct ${name} {`, () => {
    writer.line('let value: String?');
    writer.line('let select: (String) -> Void');
    writer.line('let showLabels: Bool');
    writer.line('let countLabel: (String, Int) -> String');
    if (dot) writer.line('let dotLabel: (String) -> String');
  });
  writer.blank();
  writer.block(`private struct ${model.typeName}Key: EnvironmentKey {`, () => {
    writer.line(`static let defaultValue = ${name}(value: nil, select: { _ in }, showLabels: true, countLabel: { label, _ in label }${dot ? ', dotLabel: { label in label }' : ''})`);
  });
  writer.blank();
  writer.block('private extension EnvironmentValues {', () => {
    writer.block(`var ${selectEnvironment(model)}: ${name} {`, () => {
      writer.line(`get { self[${model.typeName}Key.self] }`);
      writer.line(`set { self[${model.typeName}Key.self] = newValue }`);
    });
  });
  writer.blank();
}

function emitBarGroup(writer, model, select, dot) {
  const slot = model.slots[0] ?? 'children';
  const generic = `${pascal(slot)}Content`;
  const count = '(String, Int) -> String';
  writer.block(`public struct ${model.typeName}<${generic}: View>: View {`, () => {
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.blank();
    writer.line('private let label: String?');
    writer.line(`private let ${select.prop}: String?`);
    writer.line(`private let ${select.event}: (String) -> Void`);
    writer.line('private let showLabels: Bool');
    writer.line(`private let countLabel: (${count})?`);
    if (dot) writer.line('private let dotLabel: ((String) -> String)?');
    writer.line(`private let ${slot}: ${generic}`);
    writer.blank();
    writer.block('public init(', () => {
      writer.line('label: String? = nil,');
      writer.line(`${select.prop}: String?,`);
      writer.line(`${select.event}: @escaping (String) -> Void,`);
      writer.line('showLabels: Bool = true,');
      writer.line(`countLabel: (${count})? = nil,`);
      if (dot) writer.line('dotLabel: ((String) -> String)? = nil,');
      writer.line(`@ViewBuilder ${slot}: () -> ${generic}`);
    }, ') {');
    writer.indent(() => {
      writer.line('self.label = label');
      writer.line(`self.${select.prop} = ${select.prop}`);
      writer.line(`self.${select.event} = ${select.event}`);
      writer.line('self.showLabels = showLabels');
      writer.line('self.countLabel = countLabel');
      if (dot) writer.line('self.dotLabel = dotLabel');
      writer.line(`self.${slot} = ${slot}()`);
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line('let resolvedCountLabel = countLabel ?? { itemLabel, count in strings.format(strings.bottomNavCount, ["label": itemLabel, "count": "\\(count)"]) }');
      if (dot) writer.line('let resolvedDotLabel = dotLabel ?? { itemLabel in strings.format(strings.bottomNavDot, ["label": itemLabel]) }');
      writer.line(`${model.typeName}Rendering(label: label ?? strings.bottomNav, ${select.prop}: ${select.prop}, ${slot}: ${slot})`);
      writer.indent(() => {
        writer.line(`.environment(\\.${selectEnvironment(model)}, ${model.typeName}Selection(value: ${select.prop}, select: ${select.event}, showLabels: showLabels, countLabel: resolvedCountLabel${dot ? ', dotLabel: resolvedDotLabel' : ''}))`);
      });
    });
  });
  writer.blank();
}

function emitBarRendering(writer, model, select) {
  const slot = model.slots[0] ?? 'children';
  const generic = `${pascal(slot)}Content`;
  writer.block(`private struct ${model.typeName}Rendering<${generic}: View>: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('private let motion = WerewolfMotion()');
    writer.blank();
    writer.line('let label: String');
    writer.line(`let ${select.prop}: String?`);
    writer.line(`let ${slot}: ${generic}`);
    writer.blank();
    const hasListShadow = model.groups.some((group) => group.part === 'list' && group.property === 'box-shadow');
    const indicatorFill = model.groups.some((group) => group.part === 'indicator' && group.property === 'background-color')
      ? 'indicatorBackgroundColor'
      : model.groups.some((group) => group.part === 'indicator' && group.property === 'overlay')
        ? 'indicatorOverlay'
        : null;
    const hasListPadding = model.groups.some((group) => group.part === 'list' && group.property === 'padding');
    const hasListPaddingInline = model.groups.some((group) => group.part === 'list' && group.property === 'padding-inline');
    const hasListPaddingBlock = model.groups.some((group) => group.part === 'list' && group.property === 'padding-block');
    const indicatorArgs = hasListPaddingInline && hasListPaddingBlock
      ? ', overhang: max(0, (listPaddingInline ?? 0) - (listPaddingBlock ?? 0)), inset: listPaddingBlock ?? 0'
      : '';
    writer.block('var body: some View {', () => {
      writer.block(`HStack(alignment: .center, spacing: listGap ?? 0) {`, () => writer.line(slot));
      if (hasListPadding) writer.line('.applying(listPadding) { $0.padding($1) }');
      if (hasListPaddingInline) writer.line('.applying(listPaddingInline) { $0.padding(.horizontal, $1) }');
      if (hasListPaddingBlock) writer.line('.applying(listPaddingBlock) { $0.padding(.vertical, $1) }');
      writer.line(`.werewolfSelectionIndicator(selected: ${select.prop}, fill: ${indicatorFill ? `${indicatorFill} ?? .clear` : '.clear'}, in: indicatorShape, animation: indicatorAnimation${indicatorArgs})`);
      writer.line('.werewolfRequireBarItems()');
      if (hasListShadow) writer.line('.werewolfInsetShadow(listBoxShadow ?? [], in: listShape)');
      writer.line('.werewolfGlass(in: listShape, fill: listBackgroundColor ?? .clear)');
      if (hasListShadow) writer.line('.applying(listBoxShadow) { $0.applyingShadows($1) }');
      writer.line('.werewolfBarWidth()');
      writer.line('.accessibilityElement(children: .contain)');
      writer.line('.accessibilityLabel(label)');
      writer.line('.werewolfMeasuredBottomInset(margin: listMarginBottom ?? 0)');
      writer.line('.applying(listMarginBottom) { $0.padding(.bottom, $1) }');
    });
    writer.blank();
    writer.block('private var indicatorAnimation: Animation? {', () => {
      writer.line('indicatorTransitionTimingFunction.flatMap { easing in indicatorTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }');
    });
    emitGroups(writer, model);
    emitShapes(writer, model);
  });
  writer.blank();
}

function emitBarItem(writer, model, select, dot) {
  const environment = selectEnvironment(model);
  const key = select.itemProp;
  writer.block(`public struct ${model.typeName}: View {`, () => {
    writer.line(`@Environment(\\.${environment}) private var navigation`);
    writer.line('@State private var isHovered = false');
    writer.line('@FocusState private var isFocused: Bool');
    writer.line(`private let ${key}: String`);
    writer.line('private let icon: AnyView');
    writer.line('private let activeIcon: AnyView');
    writer.line('private let label: String');
    writer.line('private let count: Int');
    if (dot) writer.line('private let dot: Bool');
    writer.blank();
    writer.block('public init(', () => {
      writer.line(`${key}: String,`);
      writer.line('icon: AnyView,');
      writer.line('activeIcon: AnyView,');
      writer.line('label: String,');
      writer.line(dot ? 'count: Int = 0,' : 'count: Int = 0');
      if (dot) writer.line('dot: Bool = false');
    }, ') {');
    writer.indent(() => {
      writer.line(`self.${key} = ${key}`);
      writer.line('self.icon = icon');
      writer.line('self.activeIcon = activeIcon');
      writer.line('self.label = label');
      writer.line('self.count = count');
      if (dot) writer.line('self.dot = dot');
    });
    writer.line('}');
    writer.blank();
    writer.line(`private var selected: Bool { navigation.value == ${key} }`);
    writer.blank();
    writer.block('private var accessibleName: String {', () => {
      writer.line(dot ? 'count > 0 ? navigation.countLabel(label, count) : dot ? navigation.dotLabel(label) : label' : 'count > 0 ? navigation.countLabel(label, count) : label');
    });
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.block(`Button(action: { navigation.select(${key}) }) {`, () => writer.line('EmptyView()'));
      writer.line(`.buttonStyle(${model.typeName}ButtonStyle(${key}: ${key}, selected: selected, isHovered: isHovered, isFocused: isFocused, icon: icon, activeIcon: activeIcon, label: label, count: count, ${dot ? 'dot: dot, ' : ''}showLabels: navigation.showLabels))`);
      writer.line('.onHover { isHovered = $0 }');
      writer.line('.focused($isFocused)');
      writer.line('.accessibilityLabel(accessibleName)');
      writer.line('.accessibilityAddTraits(selected ? .isSelected : [])');
    });
  });
  writer.blank();
}

function emitBarItemRendering(writer, model, select, dot) {
  const key = select.itemProp;
  writer.block(`private struct ${model.typeName}Rendering: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('private let motion = WerewolfMotion()');
    writer.blank();
    writer.line(`let ${key}: String`);
    writer.line('let selected: Bool');
    writer.line('let isPressed: Bool');
    writer.line('let isHovered: Bool');
    writer.line('let isFocused: Bool');
    writer.line('let icon: AnyView');
    writer.line('let activeIcon: AnyView');
    writer.line('let label: String');
    writer.line('let count: Int');
    if (dot) writer.line('let dot: Bool');
    writer.line('let showLabels: Bool');
    writer.blank();
    writer.block('var body: some View {', () => {
      writer.block('VStack(alignment: .center, spacing: itemGap ?? 0) {', () => {
        writer.block('ZStack(alignment: .topTrailing) {', () => {
          writer.line('(selected ? activeIcon : icon)');
          writer.indent(() => {
            writer.line('.applying(iconColor) { $0.foregroundStyle($1) }');
            writer.line('.werewolfIconFrame()');
            writer.line('.accessibilityHidden(true)');
          });
          if (dot) {
            writer.block('if count == 0 && dot {', () => {
              writer.line('Circle()');
              writer.indent(() => {
                writer.line('.fill(dotBackgroundColor ?? .clear)');
                writer.line('.frame(width: dotWidth ?? 0, height: dotHeight ?? 0)');
                writer.line('.offset(x: t.spacing2xs, y: -t.spacing2xs)');
                writer.line('.accessibilityHidden(true)');
              });
            });
          }
        });
        // An overlay takes no room, and hung from the icon's start side a wider count grows away from the icon.
        writer.block('.overlay(alignment: .topLeading) {', () => {
          writer.block('if count > 0 {', () => {
            writer.line('Text(String(count))');
            writer.indent(() => {
              writer.line('.applying(labelFontSize) { $0.werewolfFont(.sans, size: $1, weight: labelFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }');
              writer.line('.applying(badgeColor) { $0.foregroundStyle($1) }');
              writer.line('.applying(badgePaddingInline) { $0.padding(.horizontal, $1) }');
              writer.line('.frame(minWidth: badgeMinWidth ?? 0, minHeight: badgeMinHeight ?? 0)');
              writer.line('.background(badgeShape.fill(badgeBackgroundColor ?? .clear))');
              writer.line('.fixedSize()');
              writer.line('.offset(x: t.spacingXs * 3, y: -t.spacingXs * 2)');
              writer.line('.accessibilityHidden(true)');
            });
          });
        });
        writer.block('if showLabels {', () => {
          writer.line('Text(label)');
          writer.indent(() => {
            writer.line('.lineLimit(1)');
            writer.line('.applying(labelFontSize) { $0.werewolfFont(.sans, size: $1, weight: labelFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }');
            writer.line('.applying(labelColor) { $0.foregroundStyle($1) }');
            writer.line('.accessibilityHidden(true)');
          });
        });
      });
      writer.line('.dynamicTypeSize(...DynamicTypeSize.xxxLarge)');
      writer.line('.applying(itemPaddingInline) { $0.padding(.horizontal, $1) }');
      writer.line('.applying(itemPaddingBlock) { $0.padding(.vertical, $1) }');
      writer.line('.frame(maxWidth: .infinity)');
      writer.line('.applying(itemMinHeight) { $0.frame(minHeight: $1) }');
      writer.line('.werewolfPressScale(itemScale != nil)');
      writer.line('.werewolfFocusRing(itemOutlineColor != nil, in: itemShape)');
      writer.line('.animation(itemTransitionTimingFunction.flatMap { easing in itemTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)');
      writer.line(`.werewolfIndicatorBounds(${key})`);
    });
    writer.blank();
    writer.block('private var stateKey: [Bool] {', () => writer.line('[isPressed, isHovered, isFocused, selected]'));
    emitGroups(writer, model);
    emitShapes(writer, model);
  });
  writer.blank();
}

function emitBarItemStyle(writer, model, select, dot) {
  const key = select.itemProp;
  writer.block(`private struct ${model.typeName}ButtonStyle: ButtonStyle {`, () => {
    writer.line(`let ${key}: String`);
    writer.line('let selected: Bool');
    writer.line('let isHovered: Bool');
    writer.line('let isFocused: Bool');
    writer.line('let icon: AnyView');
    writer.line('let activeIcon: AnyView');
    writer.line('let label: String');
    writer.line('let count: Int');
    if (dot) writer.line('let dot: Bool');
    writer.line('let showLabels: Bool');
    writer.blank();
    writer.block('func makeBody(configuration: Configuration) -> some View {', () => {
      writer.line(`${model.typeName}Rendering(${key}: ${key}, selected: selected, isPressed: configuration.isPressed, isHovered: isHovered, isFocused: isFocused, icon: icon, activeIcon: activeIcon, label: label, count: count, ${dot ? 'dot: dot, ' : ''}showLabels: showLabels)`);
      writer.indent(() => writer.line('.werewolfHitArea()'));
    });
  });
}

function emitSelect(source, version) {
  const { select, group, item } = splitSelect(source);
  const groupModel = buildModel(group);
  const itemModel = buildModel(item);
  const baselineMarkOffset = slidesMark(groupModel) && has(groupModel, 'list', 'padding-bottom') && has(groupModel, 'list', 'border-bottom-width');
  groupModel.baselineMarkOffset = baselineMarkOffset;
  itemModel.baselineMarkOffset = baselineMarkOffset;
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  emitEnums(writer, groupModel);
  emitSelectContext(writer, groupModel);
  emitSelectGroupView(writer, groupModel, select);
  emitRendering(writer, groupModel);
  emitSelectItemView(writer, itemModel, select);
  emitRendering(writer, itemModel);
  emitToggleStyle(writer, itemModel);
  emitHelpers(writer, writer.toString());
  return { path: `${groupModel.typeName}.swift`, content: writer.toString() };
}

function discloseEnvironment(model) {
  return `werewolf${pascal(model.ir.discloseBase ?? model.ir.name)}`;
}

function emitDisclose(source, version) {
  const { disclose, group, item } = splitDisclose(source);
  const groupModel = buildModel(group);
  const itemModel = buildModel(item);
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  emitEnums(writer, groupModel);
  emitDiscloseContext(writer, groupModel);
  emitDiscloseGroupView(writer, groupModel, disclose);
  emitDiscloseItemView(writer, itemModel, disclose);
  emitDiscloseItemRendering(writer, itemModel, disclose);
  const text = writer.toString();
  if (text.includes('.applying(') || text.includes('.keyboardFocus(') || text.includes('.werewolfToggleTrait(')) emitHelpers(writer, text);
  return { path: `${groupModel.typeName}.swift`, content: writer.toString() };
}

function emitDiscloseContext(writer, model) {
  const name = `${model.typeName}Selection`;
  writer.block(`fileprivate struct ${name} {`, () => {
    writer.line('let value: String?');
    writer.line('let toggle: (String) -> Void');
    writer.line('let enabled: Bool');
  });
  writer.blank();
  writer.block(`private struct ${model.typeName}Key: EnvironmentKey {`, () => {
    writer.line(`static let defaultValue = ${name}(value: nil, toggle: { _ in }, enabled: true)`);
  });
  writer.blank();
  writer.block('private extension EnvironmentValues {', () => {
    writer.block(`var ${discloseEnvironment(model)}: ${name} {`, () => {
      writer.line(`get { self[${model.typeName}Key.self] }`);
      writer.line(`set { self[${model.typeName}Key.self] = newValue }`);
    });
  });
  writer.blank();
}

function emitDiscloseGroupView(writer, model, disclose) {
  const environment = discloseEnvironment(model);
  const slotName = model.slots[0] ?? 'item';
  const slotType = `${pascal(slotName)}Content`;
  const collapsible = disclose.collapsible;
  const fallback = disclose.fallback ?? 'defaultValue';
  writer.block(`public struct ${model.typeName}<${slotType}: View>: View {`, () => {
    writer.line('@Environment(\\.isEnabled) private var isEnabled');
    writer.line(`@State private var stored${pascal(disclose.prop)}: String?`);
    writer.line(`private let ${disclose.prop}: String?`);
    writer.line(`private let ${disclose.event}: ((String) -> Void)?`);
    if (collapsible) writer.line(`private let ${collapsible}: Bool`);
    writer.line('private let disabled: Bool');
    writer.line(`private let ${slotName}: ${slotType}`);
    writer.blank();
    const forms = [
      { required: [`${disclose.prop}: String?`, `${disclose.event}: @escaping (String) -> Void`], seed: 'nil', controlled: true },
      { required: [], leading: `${fallback}: String? = nil`, seed: fallback, controlled: false },
    ];
    forms.forEach((form, index) => {
      if (index > 0) writer.blank();
      const params = [...form.required];
      if (form.leading) params.push(form.leading);
      if (collapsible) params.push(`${collapsible}: Bool = true`);
      params.push('disabled: Bool = false');
      params.push(`@ViewBuilder ${slotName}: () -> ${slotType}`);
      writer.block('public init(', () => {
        params.forEach((param, position) => writer.line(`${param}${position < params.length - 1 ? ',' : ''}`));
      }, ') {');
      writer.indent(() => {
        writer.line(`self.${disclose.prop} = ${form.controlled ? disclose.prop : 'nil'}`);
        writer.line(`self.${disclose.event} = ${form.controlled ? disclose.event : 'nil'}`);
        writer.line(`self._stored${pascal(disclose.prop)} = State(initialValue: ${form.seed})`);
        if (collapsible) writer.line(`self.${collapsible} = ${collapsible}`);
        writer.line('self.disabled = disabled');
        writer.line(`self.${slotName} = ${slotName}()`);
      });
      writer.line('}');
    });
    writer.blank();
    writer.block(`private var resolved${pascal(disclose.prop)}: String? {`, () => {
      writer.line(`if ${disclose.event} != nil { return ${disclose.prop} }`);
      writer.line(`return stored${pascal(disclose.prop)}`);
    });
    writer.blank();
    writer.block('private func toggle(_ picked: String) {', () => {
      writer.block(`if picked == resolved${pascal(disclose.prop)} {`, () => {
        if (collapsible) writer.line(`guard ${collapsible} else { return }`);
        writer.line(`if let ${disclose.event} { ${disclose.event}("") }`);
        writer.line(`else { stored${pascal(disclose.prop)} = nil }`);
      }, '} else {');
      writer.indent(() => {
        writer.line(`if let ${disclose.event} { ${disclose.event}(picked) }`);
        writer.line(`else { stored${pascal(disclose.prop)} = picked }`);
      });
      writer.line('}');
    });
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.block('VStack(alignment: .leading, spacing: 0) {', () => {
        writer.line(slotName);
      });
      writer.indent(() => {
        writer.line('.frame(maxWidth: .infinity, alignment: .leading)');
        writer.line('.disabled(disabled)');
        writer.line(`.environment(\\.${environment}, ${model.typeName}Selection(value: resolved${pascal(disclose.prop)}, toggle: toggle, enabled: !disabled && isEnabled))`);
        writer.line('.accessibilityElement(children: .contain)');
      });
    });
  });
  writer.blank();
}

function emitDiscloseItemView(writer, model, disclose) {
  const environment = discloseEnvironment(model);
  writer.block(`public struct ${model.typeName}<ContentContent: View>: View {`, () => {
    writer.line(`@Environment(\\.${environment}) private var selection`);
    writer.line('@Environment(\\.isEnabled) private var isEnabled');
    writer.line(`private let ${disclose.prop}: String`);
    writer.line('private let title: String');
    writer.line('private let disabled: Bool');
    writer.line('private let content: ContentContent');
    writer.blank();
    writer.block('public init(', () => {
      writer.line(`${disclose.prop}: String,`);
      writer.line('title: String,');
      writer.line('disabled: Bool = false,');
      writer.line('@ViewBuilder content: () -> ContentContent');
    }, ') {');
    writer.indent(() => {
      writer.line(`self.${disclose.prop} = ${disclose.prop}`);
      writer.line('self.title = title');
      writer.line('self.disabled = disabled');
      writer.line('self.content = content()');
    });
    writer.line('}');
    writer.blank();
    writer.line(`private var open: Bool { selection.value == ${disclose.prop} }`);
    writer.line('private var effectiveDisabled: Bool { disabled || !selection.enabled || !isEnabled }');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line(`${model.typeName}Rendering(open: open, title: title, content: content, onToggle: { selection.toggle(${disclose.prop}) })`);
      writer.indent(() => writer.line('.disabled(effectiveDisabled)'));
    });
  });
  writer.blank();
}

function emitDiscloseItemRendering(writer, model, disclose) {
  const trigger = disclose.trigger;
  const contentPart = disclose.content;
  const iconPart = disclose.indicator;
  const hasGroup = (part, property) => model.groups.some((group) => group.part === part && group.property === property);
  writer.block(`private struct ${model.typeName}Rendering<ContentContent: View>: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.werewolfIcons) private var werewolfIcons');
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.line('@Environment(\\.isEnabled) private var isEnabled');
    writer.line('@FocusState private var isFocused: Bool');
    writer.line('private let motion = WerewolfMotion()');
    writer.blank();
    writer.line('let open: Bool');
    writer.line('let title: String');
    writer.line('let content: ContentContent');
    writer.line('let onToggle: () -> Void');
    writer.blank();
    writer.block('var body: some View {', () => {
      writer.block('VStack(alignment: .leading, spacing: 0) {', () => {
        writer.block('Button(action: {', () => {
          writer.block('withAnimation(open ? contentExitAnimation : contentAnimation) {', () => {
            writer.line('onToggle()');
          });
        }, '}) {');
        writer.indent(() => {
          writer.block(`HStack(alignment: .center, spacing: ${hasGroup(trigger, 'gap') ? `${trigger}Gap ?? 0` : '0'}) {`, () => {
            writer.line('Text(title)');
            writer.indent(() => {
              if (hasGroup(trigger, 'font-size')) {
                const weightExpr = hasGroup(trigger, 'font-weight')
                  ? `${trigger}FontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular`
                  : '.regular';
                writer.line(`.applying(${trigger}FontSize) { $0.werewolfFont(.sans, size: $1, weight: ${weightExpr}) }`);
              }
              if (hasGroup(trigger, 'color')) writer.line(`.applying(${trigger}Color) { $0.foregroundStyle($1) }`);
              writer.line('.frame(maxWidth: .infinity, alignment: .leading)');
              writer.line('.fixedSize(horizontal: false, vertical: true)');
            });
            if (iconPart) {
              writer.line('werewolfIcons.chevronDown');
              writer.indent(() => {
                writer.line('.resizable()');
                writer.line('.scaledToFit()');
                writer.line('.werewolfIconMdFrame()');
                if (hasGroup(iconPart, 'color')) writer.line(`.applying(${iconPart}Color) { $0.foregroundStyle($1) }`);
                writer.line('.werewolfHalfTurn(open, animation: iconAnimation)');
                writer.line('.accessibilityHidden(true)');
              });
            }
          });
          if (hasGroup(trigger, 'padding-block')) writer.line(`.applying(${trigger}PaddingBlock) { $0.padding(.vertical, $1) }`);
          if (hasGroup(trigger, 'min-height')) writer.line(`.applying(${trigger}MinHeight) { $0.frame(minHeight: $1) }`);
          writer.line('.contentShape(Rectangle())');
          writer.line('.werewolfHitArea()');
          if (hasGroup(trigger, 'outline-color')) writer.line(`.werewolfFocusRing(${trigger}OutlineColor != nil, in: ${trigger}Shape)`);
        });
        writer.line('}');
        writer.line('.buttonStyle(.plain)');
        writer.line('.focused($isFocused)');
        writer.line('.accessibilityAddTraits(.isHeader)');
        writer.line('.accessibilityValue(Text(open ? strings.expanded : strings.collapsed))');
        writer.block('if open {', () => {
          writer.block('VStack(alignment: .leading, spacing: 0) {', () => {
            writer.line('content');
            writer.indent(() => {
              if (hasGroup(contentPart, 'font-size')) {
                writer.line(`.applying(${contentPart}FontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }`);
              }
              if (hasGroup(contentPart, 'color')) writer.line(`.applying(${contentPart}Color) { $0.foregroundStyle($1) }`);
              writer.line('.frame(maxWidth: .infinity, alignment: .leading)');
              writer.line('.fixedSize(horizontal: false, vertical: true)');
              if (hasGroup('body', 'padding-bottom')) writer.line('.applying(bodyPaddingBottom) { $0.padding(.bottom, $1) }');
            });
          });
          writer.indent(() => {
            writer.line('.clipped()');
            writer.line('.transition(motion.reduced ? .opacity : .opacity.combined(with: .move(edge: .top)))');
          });
        });
      });
      if (hasGroup('item', 'border-bottom-width') && hasGroup('item', 'border-color')) {
        writer.line('.overlay(alignment: .bottom) { Rectangle().fill(itemBorderColor ?? .clear).frame(height: itemBorderBottomWidth ?? 0) }');
      }
    });
    writer.blank();
    writer.block('private var iconAnimation: Animation? {', () => {
      if (iconPart && hasGroup(iconPart, 'transition-timing-function') && hasGroup(iconPart, 'transition-duration')) {
        writer.line(`${iconPart}TransitionTimingFunction.flatMap { easing in ${iconPart}TransitionDuration.flatMap { motion.animation(easing, duration: $0) } }`);
      } else {
        writer.line('nil');
      }
    });
    writer.blank();
    writer.block('private var contentAnimation: Animation? {', () => {
      if (hasGroup(contentPart, 'transition-timing-function') && hasGroup(contentPart, 'transition-duration')) {
        writer.line(`${contentPart}TransitionTimingFunction.flatMap { easing in ${contentPart}TransitionDuration.flatMap { motion.animation(easing, duration: $0) } }`);
      } else {
        writer.line('nil');
      }
    });
    writer.blank();
    writer.block('private var contentExitAnimation: Animation? {', () => {
      if (hasGroup(contentPart, 'transition-duration')) {
        writer.line(`${contentPart}TransitionDuration.flatMap { motion.exitAnimation(duration: $0, theme: t) }`);
      } else {
        writer.line('nil');
      }
    });
    emitGroups(writer, model);
    emitShapes(writer, model);
  });
  writer.blank();
}

function emitDatePicker(source, version) {
  const { trigger } = splitDatePicker(source);
  const triggerModel = buildModel(trigger);
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  emitEnums(writer, triggerModel);
  emitDatePickerView(writer, triggerModel, source);
  emitView(writer, triggerModel);
  emitButtonStyle(writer, triggerModel);
  emitRendering(writer, triggerModel);
  const text = writer.toString();
  if (text.includes('.applying(') || text.includes('.keyboardFocus(')) emitHelpers(writer, text);
  return { path: `${publicType(source.name)}.swift`, content: writer.toString() };
}

function emitDatePickerView(writer, triggerModel, source) {
  const type = publicType(source.name);
  const sizeDefault = swiftEnumCase(String(source.props.size.default ?? source.props.size.values[0]));
  const modeDefault = `.${swiftEnumCase(String(source.props.mode?.default ?? 'single'))}`;
  writer.block(`public struct ${type}: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.line('@Environment(\\.isEnabled) private var isEnabled');
    writer.line('@State private var isOpen = false');
    writer.line('@State private var draftValue: WerewolfDatePickerValue?');
    writer.blank();
    for (const line of [
      'invalid: Bool',
      'maxDate: String?',
      'minDate: String?',
      'mode: WerewolfCalendarMode',
      'onValueChange: ((WerewolfDatePickerValue?) -> Void)?',
      'placeholder: String?',
      'rangeEndLabel: String?',
      'rangeStartLabel: String?',
      'sheetTitle: String',
      `size: ${type}Size`,
      'value: WerewolfDatePickerValue?',
      'weekStartsOn: Int?',
    ]) writer.line(`private let ${line}`);
    writer.blank();
    writer.block('public init(', () => {
      const params = [
        'sheetTitle: String',
        `mode: WerewolfCalendarMode = ${modeDefault}`,
        'value: WerewolfDatePickerValue? = nil',
        'onValueChange: ((WerewolfDatePickerValue?) -> Void)? = nil',
        'minDate: String? = nil',
        'maxDate: String? = nil',
        'weekStartsOn: Int? = nil',
        'placeholder: String? = nil',
        `size: ${type}Size = .${sizeDefault}`,
        'rangeStartLabel: String? = nil',
        'rangeEndLabel: String? = nil',
        'invalid: Bool = false',
      ];
      params.forEach((param, index) => writer.line(`${param}${index < params.length - 1 ? ',' : ''}`));
    }, ') {');
    writer.indent(() => {
      for (const name of ['invalid', 'maxDate', 'minDate', 'mode', 'onValueChange', 'placeholder', 'rangeEndLabel', 'rangeStartLabel', 'sheetTitle', 'size', 'value', 'weekStartsOn']) {
        writer.line(`self.${name} = ${name}`);
      }
    });
    writer.line('}');
    writer.blank();
    writer.block('private var displayValue: String? {', () => {
      writer.line('WerewolfCalendarMath.displayText(for: value)');
    });
    writer.blank();
    writer.block('private var isCompleteRange: Bool {', () => {
      writer.line('if case let .range(_, to) = draftValue { return to != nil }');
      writer.line('return false');
    });
    writer.blank();
    writer.block('private var openBinding: Binding<Bool> {', () => {
      writer.block('Binding(', () => {
        writer.line('get: { isOpen && isEnabled },');
        writer.block('set: { next in', () => {
          writer.line('guard isEnabled || !next else { return }');
          writer.block('if next {', () => {
            writer.line('draftValue = value');
          });
          writer.line('isOpen = next');
        });
      }, ')');
    });
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line('let resolvedPlaceholder = placeholder ?? strings.pickDate');
      writer.line(`${triggerModel.typeName}(valueText: displayValue ?? resolvedPlaceholder, invalid: invalid, placeholder: displayValue == nil, size: size, action: { openBinding.wrappedValue = true })`);
      writer.indent(() => {
        writer.block('.background {', () => {
          writer.block('WerewolfSheet(', () => {
            writer.line('isPresented: openBinding,');
            writer.line('title: sheetTitle.isEmpty ? resolvedPlaceholder : sheetTitle,');
            writer.line('footer: mode == .range ? AnyView(');
            writer.indent(() => {
              writer.block('HStack(spacing: t.spacingSm) {', () => {
                writer.block('WerewolfButton(fullWidth: true, variant: .secondary, action: {', () => {
                  writer.line('draftValue = nil');
                  writer.line('onValueChange?(nil)');
                  writer.line('isOpen = false');
                }, '}) {');
                writer.indent(() => writer.line('Text(strings.clear)'));
                writer.line('}');
                writer.block('WerewolfButton(fullWidth: true, action: {', () => {
                  writer.block('if isCompleteRange {', () => {
                    writer.line('onValueChange?(draftValue)');
                    writer.line('isOpen = false');
                  });
                }, '}) {');
                writer.indent(() => writer.line('Text(strings.done)'));
                writer.line('}');
                writer.line('.disabled(!isCompleteRange)');
              });
            });
            writer.line(') : nil,');
            writer.line('size: .lg');
          }, ') {');
          writer.indent(() => {
            writer.line('WerewolfCalendar(');
            writer.indent(() => {
              writer.line('mode: mode,');
              writer.line('value: mode == .range ? draftValue : value,');
              writer.block('onValueChange: { next in', () => {
                writer.block('if mode == .range {', () => {
                  writer.line('draftValue = next');
                }, '} else {');
                writer.indent(() => {
                  writer.line('onValueChange?(next)');
                  writer.line('if next != nil { isOpen = false }');
                });
                writer.line('}');
              }, '},');
              writer.line('minDate: minDate,');
              writer.line('maxDate: maxDate,');
              writer.line('weekStartsOn: weekStartsOn,');
              writer.line('rangeStartLabel: rangeStartLabel,');
              writer.line('rangeEndLabel: rangeEndLabel');
            });
            writer.line(')');
            writer.line('.frame(maxWidth: .infinity)');
          });
          writer.line('}');
        });
      });
    });
  });
  writer.blank();
}

function emitTimePicker(source, version) {
  const { trigger } = splitTimePicker(source);
  const triggerModel = buildModel(trigger);
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  emitEnums(writer, triggerModel);
  emitTimePickerView(writer, triggerModel, source);
  emitView(writer, triggerModel);
  emitButtonStyle(writer, triggerModel);
  emitRendering(writer, triggerModel);
  const text = writer.toString();
  if (text.includes('.applying(') || text.includes('.keyboardFocus(')) emitHelpers(writer, text);
  return { path: `${publicType(source.name)}.swift`, content: writer.toString() };
}

function emitTimePickerView(writer, triggerModel, source) {
  const type = publicType(source.name);
  const sizeDefault = swiftEnumCase(String(source.props.size.default ?? source.props.size.values[0]));
  writer.block(`public enum ${type}MinuteStep {`, () => {
    for (const name of ['one', 'five', 'fifteen', 'thirty']) writer.line(`case ${name}`);
    writer.blank();
    writer.block('fileprivate var stepValue: WerewolfTimeStep {', () => {
      writer.line('switch self {');
      for (const name of ['one', 'five', 'fifteen', 'thirty']) writer.line(`case .${name}: return .${name}`);
      writer.line('}');
    });
  });
  writer.blank();
  writer.block(`public struct ${type}: View {`, () => {
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.line('@Environment(\\.isEnabled) private var isEnabled');
    writer.line('@State private var isOpen = false');
    writer.line('@State private var draftDate = Date()');
    writer.blank();
    for (const line of [
      'hourLabel: String?',
      'invalid: Bool',
      'minuteLabel: String?',
      `minuteStep: ${type}MinuteStep`,
      'onValueChange: ((String) -> Void)?',
      'placeholder: String?',
      'sheetTitle: String',
      `size: ${type}Size`,
      'value: String?',
    ]) writer.line(`private let ${line}`);
    writer.blank();
    writer.block('public init(', () => {
      const params = [
        'sheetTitle: String',
        'value: String? = nil',
        'onValueChange: ((String) -> Void)? = nil',
        `minuteStep: ${type}MinuteStep = .five`,
        'placeholder: String? = nil',
        `size: ${type}Size = .${sizeDefault}`,
        'hourLabel: String? = nil',
        'minuteLabel: String? = nil',
        'invalid: Bool = false',
      ];
      params.forEach((param, index) => writer.line(`${param}${index < params.length - 1 ? ',' : ''}`));
    }, ') {');
    writer.indent(() => {
      for (const name of ['hourLabel', 'invalid', 'minuteLabel', 'minuteStep', 'onValueChange', 'placeholder', 'sheetTitle', 'size', 'value']) {
        writer.line(`self.${name} = ${name}`);
      }
    });
    writer.line('}');
    writer.blank();
    writer.block('private var displayValue: String? {', () => {
      writer.line('WerewolfTimeMath.displayText(for: value)');
    });
    writer.blank();
    writer.block('private var openBinding: Binding<Bool> {', () => {
      writer.block('Binding(', () => {
        writer.line('get: { isOpen && isEnabled },');
        writer.block('set: { next in', () => {
          writer.line('guard isEnabled || !next else { return }');
          writer.block('if next {', () => {
            writer.line('draftDate = WerewolfTimeMath.initialDraft(value: value, step: minuteStep.stepValue)');
          });
          writer.line('isOpen = next');
        });
      }, ')');
    });
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line('let resolvedPlaceholder = placeholder ?? strings.pickTime');
      writer.line('let resolvedHourLabel = hourLabel ?? strings.hours');
      writer.line('let resolvedMinuteLabel = minuteLabel ?? strings.minutes');
      writer.line(`${triggerModel.typeName}(valueText: displayValue ?? resolvedPlaceholder, invalid: invalid, placeholder: displayValue == nil, size: size, action: { openBinding.wrappedValue = true })`);
      writer.indent(() => {
        writer.block('.background {', () => {
          writer.block('WerewolfSheet(', () => {
            writer.line('isPresented: openBinding,');
            writer.line('title: sheetTitle.isEmpty ? resolvedPlaceholder : sheetTitle,');
            writer.block('footer: AnyView(', () => {
              writer.block('WerewolfButton(fullWidth: true, action: {', () => {
                writer.line('onValueChange?(WerewolfTimeMath.formatted24Hour(from: draftDate, step: minuteStep.stepValue))');
                writer.line('isOpen = false');
              }, '}) {');
              writer.indent(() => writer.line('Text(strings.done)'));
              writer.line('}');
            }, '),');
            writer.line('size: .sm');
          }, ') {');
          writer.indent(() => {
            writer.line('WerewolfTimeWheel(');
            writer.indent(() => {
              writer.line('selection: $draftDate,');
              writer.line('minuteStep: minuteStep.stepValue,');
              writer.line('accessibilityLabel: "\\(resolvedHourLabel), \\(resolvedMinuteLabel)"');
            });
            writer.line(')');
            writer.line('.frame(maxWidth: .infinity)');
          });
          writer.line('}');
        });
      });
    });
  });
  writer.blank();
}

function emitPicker(source, version) {
  const { trigger, mark } = splitPicker(source);
  const triggerModel = buildModel(trigger);
  const markModel = buildModel(mark);
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  emitEnums(writer, triggerModel);
  emitPickerView(writer, triggerModel, source);
  emitView(writer, triggerModel);
  emitButtonStyle(writer, triggerModel);
  emitRendering(writer, triggerModel);
  emitRendering(writer, markModel);
  const text = writer.toString();
  if (text.includes('.applying(') || text.includes('.keyboardFocus(')) emitHelpers(writer, text);
  return { path: `${publicType(source.name)}.swift`, content: writer.toString() };
}

function emitPickerView(writer, triggerModel, source) {
  const picker = pickerOf(source);
  const searchable = Boolean(picker?.searchable);
  const type = publicType(source.name);
  const sizes = source.props.sheetSize.values.map(String);
  const sizeType = `${type}SheetSize`;
  const sizeDefault = swiftEnumCase(String(source.props.sheetSize.default ?? sizes[0]));
  writer.block(`public struct ${type}Option: Hashable, Identifiable {`, () => {
    writer.line('public let value: String');
    writer.line('public let label: String');
    if (searchable) writer.line('public let disabled: Bool');
    writer.blank();
    writer.block(
      searchable
        ? 'public init(value: String, label: String, disabled: Bool = false) {'
        : 'public init(value: String, label: String) {',
      () => {
        writer.line('self.value = value');
        writer.line('self.label = label');
        if (searchable) writer.line('self.disabled = disabled');
      },
    );
    writer.blank();
    writer.line('public var id: String { value }');
  });
  writer.blank();
  writer.block(`public enum ${sizeType} {`, () => {
    for (const value of sizes) writer.line(`case ${swiftEnumCase(value)}`);
  });
  writer.blank();
  writer.block(`public struct ${type}: View {`, () => {
    writer.line('@Environment(\\.isEnabled) private var isEnabled');
    if (searchable) writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@State private var storedOpen: Bool');
    if (searchable) writer.line('@State private var storedQuery = ""');
    writer.blank();
    const fields = [
      ...(searchable ? ['emptyText: String'] : []),
      'invalid: Bool', 'leadingIcon: AnyView?', 'onOpenChange: ((Bool) -> Void)?',
      ...(searchable ? ['onQueryChange: ((String) -> Void)?'] : []),
      'onValueChange: (String) -> Void', 'open: Bool?',
      `options: [${type}Option]`, 'placeholder: String',
      ...(searchable ? ['query: String?'] : []),
      `sheetSize: ${sizeType}`, 'sheetTitle: String', `size: ${type}Size`, 'value: String',
    ];
    for (const line of fields) writer.line(`private let ${line}`);
    writer.blank();
    writer.block('public init(', () => {
      const params = [
        `options: [${type}Option]`,
        'sheetTitle: String',
        ...(searchable ? ['emptyText: String'] : []),
        'value: String = ""',
        'onValueChange: @escaping (String) -> Void = { _ in }',
        ...(searchable ? ['query: String? = nil', 'onQueryChange: ((String) -> Void)? = nil'] : []),
        'placeholder: String = ""',
        'leadingIcon: AnyView? = nil',
        'invalid: Bool = false',
        `size: ${type}Size = .${swiftEnumCase(String(source.props.size.default ?? source.props.size.values[0]))}`,
        `sheetSize: ${sizeType} = .${sizeDefault}`,
        'open: Bool? = nil',
        'defaultOpen: Bool = false',
        'onOpenChange: ((Bool) -> Void)? = nil',
      ];
      params.forEach((param, index) => writer.line(`${param}${index < params.length - 1 ? ',' : ''}`));
    }, ') {');
    writer.indent(() => {
      const assign = [
        ...(searchable ? ['emptyText'] : []),
        'invalid', 'leadingIcon', 'onOpenChange',
        ...(searchable ? ['onQueryChange'] : []),
        'onValueChange', 'open', 'options', 'placeholder',
        ...(searchable ? ['query'] : []),
        'sheetSize', 'sheetTitle', 'size', 'value',
      ];
      for (const name of assign) writer.line(`self.${name} = ${name}`);
      writer.line('self._storedOpen = State(initialValue: defaultOpen)');
    });
    writer.line('}');
    writer.blank();
    writer.block(`private var picked: ${type}Option? {`, () => writer.line('options.first { $0.value == value }'));
    writer.blank();
    if (searchable) {
      writer.block('private var activeQuery: String {', () => writer.line('query ?? storedQuery'));
      writer.blank();
      writer.block('private func setQuery(_ next: String) {', () => {
        writer.line('storedQuery = next');
        writer.line('onQueryChange?(next)');
      });
      writer.blank();
      writer.block(`private var filteredOptions: [${type}Option] {`, () => {
        writer.line('if onQueryChange != nil || activeQuery.isEmpty { return options }');
        writer.line('return options.filter { $0.label.localizedCaseInsensitiveContains(activeQuery) }');
      });
      writer.blank();
    }
    writer.block('private var isOpen: Bool {', () => writer.line('(open ?? storedOpen) && isEnabled'));
    writer.blank();
    writer.block('private func setOpen(_ next: Bool) {', () => {
      writer.line('guard isEnabled || !next else { return }');
      writer.line('storedOpen = next');
      if (searchable) writer.line('if !next { storedQuery = "" }');
      writer.line('onOpenChange?(next)');
    });
    writer.blank();
    writer.block('private var openBinding: Binding<Bool> {', () => writer.line('Binding(get: { isOpen }, set: { setOpen($0) })'));
    writer.blank();
    writer.block('private var sheetSizeValue: WerewolfSheetSize {', () => {
      writer.line('switch sheetSize {');
      for (const value of sizes) writer.line(`case .${swiftEnumCase(value)}: return .${swiftEnumCase(value)}`);
      writer.line('}');
    });
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line(`${triggerModel.typeName}(valueText: picked?.label ?? placeholder, invalid: invalid, leadingIcon: leadingIcon, placeholder: picked == nil, size: size, action: { setOpen(true) })`);
      writer.indent(() => {
        writer.block('.background {', () => {
          writer.block('WerewolfSheet(isPresented: openBinding, title: sheetTitle, size: sheetSizeValue) {', () => {
            const emitList = (sourceVar) => {
              writer.block('WerewolfList(label: sheetTitle, variant: .grouped) {', () => {
                writer.block(`ForEach(${sourceVar}) { option in`, () => {
                  writer.block('WerewolfListItem(', () => {
                    writer.line('action: {');
                    writer.indent(() => {
                      writer.line('onValueChange(option.value)');
                      writer.line('setOpen(false)');
                    });
                    writer.line('},');
                    writer.line('selected: option.value == value,');
                    writer.line(`trailing: option.value == value ? AnyView(${type}IndicatorRendering(isPressed: false)) : nil`);
                  }, ') {');
                  writer.indent(() => writer.line('Text(option.label)'));
                  writer.line(searchable ? '}.disabled(option.disabled)' : '}');
                });
              });
            };
            if (searchable) {
              writer.block('VStack(alignment: .leading, spacing: t.spacingMd) {', () => {
                writer.line('WerewolfInput(value: activeQuery, onValueChange: { setQuery($0) }, placeholder: placeholder, clearable: true, onClear: { setQuery("") })');
                writer.block('if filteredOptions.isEmpty {', () => {
                  writer.line('WerewolfEmptyState(title: AnyView(Text(emptyText)))');
                  writer.line('    .frame(maxWidth: .infinity)');
                }, '} else {');
                writer.indent(() => emitList('filteredOptions'));
                writer.line('}');
              });
            } else {
              emitList('options');
            }
          });
        });
      });
    });
  });
  writer.blank();
}

function emitStep(source, version) {
  const { step, group, decrement, increment } = splitStep(source);
  const groupModel = buildModel(group);
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  emitEnums(writer, groupModel);
  emitStepView(writer, groupModel, step);
  emitRendering(writer, groupModel);
  for (const button of [decrement, increment]) {
    const model = buildModel(button);
    emitView(writer, model);
    emitButtonStyle(writer, model);
    emitRendering(writer, model);
  }
  const text = writer.toString();
  if (text.includes('.applying(') || text.includes('.keyboardFocus(') || text.includes('.werewolfToggleTrait(')) emitHelpers(writer, text);
  return { path: `${groupModel.typeName}.swift`, content: writer.toString() };
}

function emitPage(source, version) {
  const page = pageOf(source);
  const model = buildModel(source);
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  const slot = pascal(page.slot);
  const defaultFallback = source.props[page.fallback]?.default ?? 0;
  const defaultLoop = source.props[page.loop]?.default === true;
  const containerModel = { ...model, groups: model.groups.filter((group) => group.part !== page.icon) };
  const iconModel = { ...model, groups: model.groups.filter((group) => group.part === page.icon) };
  const viewportRadius = varName(page.viewport, 'border-radius');
  const pillFill = varName(page.pill, 'background-color');
  const pillRadius = varName(page.pill, 'border-radius');
  const pillPaddingInline = varName(page.pill, 'padding-inline');
  const pillPaddingBlock = varName(page.pill, 'padding-block');
  const pillShadow = varName(page.pill, 'box-shadow');
  const dotRadius = varName(page.dot, 'border-radius');
  const iconColor = varName(page.icon, 'color');

  writer.block(`public struct ${model.typeName}<${slot}Content: View>: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line(`@State private var internalIndex: Int = ${defaultFallback}`);
    writer.line('@State private var requestToken: Int = 0');
    writer.line('@State private var requestedIndex: Int = 0');
    writer.blank();
    writer.line(`private let ${page.count}: Int`);
    writer.line(`private let ${page.label}: String`);
    writer.line(`private let ${page.prop}: Int?`);
    writer.line(`private let ${page.fallback ?? 'defaultIndex'}: Int`);
    writer.line(`private let ${page.event}: ((Int) -> Void)?`);
    writer.line(`private let ${page.loop}: Bool`);
    writer.line(`private let ${page.slot}: (Int) -> ${slot}Content`);
    writer.blank();
    writer.block('public init(', () => {
      writer.line(`${page.count}: Int,`);
      writer.line(`${page.label}: String,`);
      writer.line(`${page.prop}: Int? = nil,`);
      writer.line(`${page.fallback ?? 'defaultIndex'}: Int = ${defaultFallback},`);
      writer.line(`${page.event}: ((Int) -> Void)? = nil,`);
      writer.line(`${page.loop}: Bool = ${defaultLoop},`);
      writer.line(`@ViewBuilder ${page.slot}: @escaping (Int) -> ${slot}Content`);
    }, ') {');
    writer.indent(() => {
      writer.line(`self.${page.count} = ${page.count}`);
      writer.line(`self.${page.label} = ${page.label}`);
      writer.line(`self.${page.prop} = ${page.prop}`);
      writer.line(`self.${page.fallback ?? 'defaultIndex'} = ${page.fallback ?? 'defaultIndex'}`);
      writer.line(`self.${page.event} = ${page.event}`);
      writer.line(`self.${page.loop} = ${page.loop}`);
      writer.line(`self.${page.slot} = ${page.slot}`);
      writer.line(`self._internalIndex = State(initialValue: ${page.fallback ?? 'defaultIndex'})`);
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.block('ZStack(alignment: .bottom) {', () => {
        writer.block('Group {', () => {
          writer.block(`if ${page.count} <= 0 {`, () => {
            writer.line('Color.clear');
          }, `} else if ${page.count} == 1 {`);
          writer.indent(() => writer.line(`${page.slot}(0)`));
          writer.line('} else {');
          writer.indent(() => {
            writer.line(`WerewolfCarouselPager(${page.count}: ${page.count}, currentIndex: shown, ${page.loop}: ${page.loop}, requestToken: requestToken, requestedIndex: requestedIndex, onIndexChange: { commit($0, animated: false) }, ${page.slot}: ${page.slot})`);
          });
          writer.line('}');
        });
        writer.line(`.clipShape(WerewolfRoundedRectangle(cornerRadius: ${viewportRadius} ?? 0, theme: t))`);
        writer.block(`if ${page.count} > 1 {`, () => {
          writer.block('HStack(spacing: 0) {', () => {
            writer.block(`ForEach(0..<${page.count}, id: \\.self) { dotIndex in`, () => {
              writer.line(`${model.typeName}Dot(current: dotIndex == shown, count: ${page.count}, dotIndex: dotIndex, dotRadius: ${dotRadius} ?? 0) {`);
              writer.indent(() => writer.line('commit(dotIndex, animated: true)'));
              writer.line('}');
            });
          });
          writer.line(`.padding(.horizontal, ${pillPaddingInline} ?? 0)`);
          writer.line(`.padding(.vertical, ${pillPaddingBlock} ?? 0)`);
          writer.line(`.werewolfGlass(in: WerewolfRoundedRectangle(cornerRadius: ${pillRadius} ?? 0, theme: t), fill: ${pillFill} ?? .clear)`);
          writer.line('.compositingGroup()');
          writer.line(`.applyingShadows(${pillShadow} ?? [])`);
          writer.line('.padding(.bottom, t.spacingSm)');
        });
      });
      writer.line('.accessibilityElement(children: .contain)');
      writer.line(`.accessibilityLabel(${page.label})`);
    });
    writer.blank();
    writer.block('private var shown: Int {', () => {
      writer.line(`guard ${page.count} > 0 else { return 0 }`);
      writer.line(`let raw = ${page.prop} ?? internalIndex`);
      writer.line(`if ${page.loop} { return ((raw % ${page.count}) + ${page.count}) % ${page.count} }`);
      writer.line(`return Swift.min(Swift.max(raw, 0), ${page.count} - 1)`);
    });
    writer.blank();
    writer.block('private func commit(_ next: Int, animated: Bool) {', () => {
      writer.line(`guard ${page.count} > 0 else { return }`);
      writer.line('let previous = shown');
      writer.line(`let value = ${page.loop} ? ((next % ${page.count}) + ${page.count}) % ${page.count} : Swift.min(Swift.max(next, 0), ${page.count} - 1)`);
      writer.block(`if ${page.prop} == nil {`, () => {
        writer.line('internalIndex = value');
      });
      writer.block('if animated {', () => {
        writer.line('requestedIndex = value');
        writer.line('requestToken += 1');
      });
      writer.block('if value != previous {', () => {
        writer.line(`${page.event}?(value)`);
      });
    });
    emitGroups(writer, containerModel);
  });
  writer.blank();
  writer.block(`private struct ${model.typeName}Dot: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.line('let current: Bool');
    writer.line('let count: Int');
    writer.line('let dotIndex: Int');
    writer.line('let dotRadius: CGFloat');
    writer.line('let onSelect: () -> Void');
    writer.blank();
    writer.block('var body: some View {', () => {
      writer.block('Button(action: onSelect) {', () => {
        writer.line('WerewolfRoundedRectangle(cornerRadius: dotRadius, theme: t)');
        writer.indent(() => {
          writer.line(`.fill(${iconColor} ?? .clear)`);
          writer.line('.frame(width: t.spacingSm, height: t.spacingSm)');
          writer.line('.frame(width: t.spacingSm + t.spacingSm, height: t.spacingSm + t.spacingSm)');
          writer.line('.contentShape(WerewolfRoundedRectangle(cornerRadius: dotRadius, theme: t))');
        });
      });
      writer.line('.buttonStyle(.plain)');
      writer.line('.accessibilityLabel(strings.format(strings.slideOf, ["current": "\\(dotIndex + 1)", "total": "\\(count)"]))');
      writer.line('.accessibilityAddTraits(current ? [.isSelected] : [])');
    });
    emitGroups(writer, iconModel);
  });
  writer.blank();
  const text = writer.toString();
  if (text.includes('.applying(') || text.includes('.applyingShadows(')) emitHelpers(writer, text);
  return { path: `${model.typeName}.swift`, content: writer.toString() };
}

function emitStack(source, version) {
  const model = buildModel(source);
  const { stack } = model;
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  emitEnums(writer, model);
  const slot = pascal(stack.slot);
  const press = stack.press;
  const members = model.props
    .filter(([name, prop]) => prop.type === 'enum' || (prop.type === 'string' && name !== stack.label))
    .map(([name, prop]) => (prop.type === 'enum'
      ? { name, type: enumTypeName(model, name), default: `.${swiftEnumCase(String(prop.default ?? prop.values[0]))}` }
      : { name, type: 'String', default: JSON.stringify(String(prop.default ?? '')) }));
  const front = [
    { name: stack.count, type: 'Int', required: true },
    { name: stack.label, type: 'String', default: '""' },
    { name: stack.max, type: 'Int', default: String(source.props[stack.max]?.default ?? 0) },
  ];
  const all = [...front, ...members].sort((left, right) => (right.required === true) - (left.required === true));
  writer.block(`public struct ${model.typeName}<${slot}Content: View>: View {`, () => {
    if (press) writer.line('@FocusState private var isFocused: Bool');
    for (const member of all) writer.line(`private let ${member.name}: ${member.type}`);
    if (press) writer.line(`private let ${swiftProp(press)}: (() -> Void)?`);
    writer.line(`private let ${stack.slot}: (Int) -> ${slot}Content`);
    writer.blank();
    writer.block('public init(', () => {
      const params = all.map(member => (member.required ? `${member.name}: ${member.type}` : `${member.name}: ${member.type} = ${member.default}`));
      if (press) params.push(`${swiftProp(press)}: (() -> Void)? = nil`);
      params.push(`@ViewBuilder ${stack.slot}: @escaping (Int) -> ${slot}Content`);
      params.forEach((param, index) => writer.line(`${param}${index < params.length - 1 ? ',' : ''}`));
    }, ') {');
    writer.indent(() => {
      for (const member of all) writer.line(`self.${member.name} = ${member.name}`);
      if (press) writer.line(`self.${swiftProp(press)} = ${swiftProp(press)}`);
      writer.line(`self.${stack.slot} = ${stack.slot}`);
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      const args = [...all.filter(member => member.name !== stack.label).map(member => `${member.name}: ${member.name}`), `${stack.slot}: ${stack.slot}`].join(', ');
      const rendering = `${model.typeName}Rendering(${args})`;
      if (press) {
        writer.block(`if let ${swiftProp(press)} {`, () => {
          writer.block(`Button(action: ${swiftProp(press)}) {`, () => writer.line(rendering));
          writer.line(`.buttonStyle(${model.typeName}ButtonStyle(isFocused: isFocused))`);
          writer.line('.focused($isFocused)');
          writer.line(`.applying(${stack.label}.isEmpty ? nil : ${stack.label}) { $0.accessibilityLabel($1) }`);
        }, '} else {');
        writer.indent(() => emitStackStatic(writer, stack, rendering));
        writer.line('}');
      } else {
        emitStackStatic(writer, stack, rendering);
      }
    });
  });
  writer.blank();
  if (press) {
    writer.block(`private struct ${model.typeName}ButtonStyle: ButtonStyle {`, () => {
      writer.line('let isFocused: Bool');
      writer.blank();
      writer.block('func makeBody(configuration: Configuration) -> some View {', () => {
        writer.line('configuration.label');
        writer.indent(() => {
          writer.line('.werewolfFocusRing(isFocused, in: Capsule())');
          writer.line('.werewolfHitArea()');
          writer.line('.werewolfPressScale(configuration.isPressed)');
        });
      });
    });
    writer.blank();
  }
  writer.block(`private struct ${model.typeName}Rendering<${slot}Content: View>: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.blank();
    for (const member of all.filter(candidate => candidate.name !== stack.label)) writer.line(`let ${member.name}: ${member.type}`);
    writer.line(`let ${stack.slot}: (Int) -> ${slot}Content`);
    writer.blank();
    writer.block('var body: some View {', () => {
      const root = model.ir.structure.root.part ?? 'root';
      writer.block(`HStack(alignment: .center, spacing: ${has(model, root, 'gap') ? `${value(root, 'gap')} ?? 0` : '0'}) {`, () => {
        writer.block('ForEach(0..<shownCount, id: \\.self) { index in', () => {
          writer.line(`${stack.slot}(index)`);
          writer.indent(() => {
            for (const modifier of partModifiers(model, stack.item)) writer.line(modifier);
            writer.line('.zIndex(Double(shownCount - index))');
          });
        });
        writer.block('if overflow > 0 {', () => {
          writer.line('Text("+\\(overflow)")');
          writer.indent(() => {
            writer.line('.monospacedDigit()');
            writer.line('.lineLimit(1)');
            for (const modifier of partModifiers(model, stack.more)) writer.line(modifier);
            writer.line(`.clipShape(${camel(stack.more)}Shape)`);
            for (const modifier of partModifiers(model, stack.item)) writer.line(modifier);
          });
        });
      });
    });
    writer.blank();
    writer.block('private var shownCount: Int {', () => writer.line(`Swift.max(0, Swift.min(Swift.max(1, ${stack.max}), ${stack.count}))`));
    writer.blank();
    writer.block('private var overflow: Int {', () => writer.line(`Swift.max(0, ${stack.count} - shownCount)`));
    emitGroups(writer, model);
    emitShapes(writer, model);
  });
  writer.blank();
  const text = writer.toString();
  if (text.includes('.applying(') || text.includes('.applyingShadows(')) emitHelpers(writer, text);
  return { path: `${model.typeName}.swift`, content: writer.toString() };
}

function emitStackStatic(writer, stack, rendering) {
  writer.line(rendering);
  writer.indent(() => {
    writer.line('.accessibilityElement(children: .ignore)');
    writer.line(`.accessibilityLabel(${stack.label})`);
    writer.line(`.accessibilityHidden(${stack.label}.isEmpty)`);
    writer.line('.accessibilityAddTraits(.isImage)');
  });
}

function emitCluster(source, version) {
  const model = buildModel(source);
  const { cluster } = model;
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  emitEnums(writer, model);
  const slot = pascal(cluster.slot);
  const members = model.props
    .filter(([name, prop]) => prop.type === 'enum' || (prop.type === 'string' && name !== cluster.label))
    .map(([name, prop]) => (prop.type === 'enum'
      ? { name, type: enumTypeName(model, name), default: `.${swiftEnumCase(String(prop.default ?? prop.values[0]))}` }
      : { name, type: 'String', default: JSON.stringify(String(prop.default ?? '')) }));
  const labelRequired = source.props?.[cluster.label]?.required === true;
  const front = [
    { name: cluster.count, type: 'Int', required: true },
    { name: cluster.label, type: 'String', required: labelRequired, default: '""' },
  ];
  const all = [...front, ...members].sort((left, right) => (right.required === true) - (left.required === true));
  writer.block(`public struct ${model.typeName}<${slot}Content: View>: View {`, () => {
    for (const member of all) writer.line(`private let ${member.name}: ${member.type}`);
    writer.line(`private let ${cluster.slot}: (Int) -> ${slot}Content`);
    writer.blank();
    writer.block('public init(', () => {
      const params = all.map(member => (member.required ? `${member.name}: ${member.type}` : `${member.name}: ${member.type} = ${member.default}`));
      params.push(`@ViewBuilder ${cluster.slot}: @escaping (Int) -> ${slot}Content`);
      params.forEach((param, index) => writer.line(`${param}${index < params.length - 1 ? ',' : ''}`));
    }, ') {');
    writer.indent(() => {
      for (const member of all) writer.line(`self.${member.name} = ${member.name}`);
      writer.line(`self.${cluster.slot} = ${cluster.slot}`);
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      const args = [...all.filter(member => member.name !== cluster.label).map(member => `${member.name}: ${member.name}`), `${cluster.slot}: ${cluster.slot}`].join(', ');
      const rendering = `${model.typeName}Rendering(${args})`;
      emitStackStatic(writer, cluster, rendering);
    });
  });
  writer.blank();
  writer.block(`private struct ${model.typeName}Rendering<${slot}Content: View>: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.blank();
    for (const member of all.filter(candidate => candidate.name !== cluster.label)) writer.line(`let ${member.name}: ${member.type}`);
    writer.line(`let ${cluster.slot}: (Int) -> ${slot}Content`);
    writer.blank();
    writer.block('var body: some View {', () => {
      const root = model.ir.structure.root.part ?? 'root';
      const rootSize = has(model, root, 'width') ? `${value(root, 'width')} ?? t.spacing2xl` : 't.spacing2xl';
      const hasSm = source.props?.size?.values?.includes('sm');
      const hasLg = source.props?.size?.values?.includes('lg');
      const showText = hasSm ? 'size != .sm' : 'true';
      const showPlus = hasLg ? 'size == .lg' : 'true';
      writer.block(`WerewolfCluster(count: ${cluster.count}, rootSize: ${rootSize}, ringWidth: t.spacing2xs, ringColor: t.colorBackgroundPage, showText: ${showText}) { index in`, () => {
        writer.line(`${cluster.slot}(index)`);
      }, '} more: { rest in');
      writer.indent(() => {
        writer.line(`Text(werewolfClusterMoreText(rest, showText: ${showText}, showPlus: ${showPlus}))`);
        writer.indent(() => {
          writer.line('.monospacedDigit()');
          writer.line('.lineLimit(1)');
          writer.line('.frame(maxWidth: .infinity, maxHeight: .infinity)');
          for (const modifier of partModifiers(model, cluster.more)) writer.line(modifier);
        });
      });
      writer.line('}');
      if (has(model, root, 'font-weight') && !has(model, root, 'font-size')) {
        writer.indent(() => writer.line(`.applying(${value(root, 'font-weight')}) { $0.werewolfFont(${fontRole(model, root)}, weight: WerewolfFonts.weight(forToken: $1)) }`));
      }
    });
    emitGroups(writer, model);
    emitShapes(writer, model);
  });
  writer.blank();
  const text = writer.toString();
  if (text.includes('.applying(') || text.includes('.applyingShadows(')) emitHelpers(writer, text);
  return { path: `${model.typeName}.swift`, content: writer.toString() };
}

function emitCells(source, version) {
  const model = buildModel(withoutPressStates(source));
  const { cells } = model;
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  emitEnums(writer, model);
  const lengthDefault = Number(source.props?.[cells.length]?.default ?? 6);
  const members = [
    { name: cells.prop, type: 'String', required: true },
    { name: cells.event, type: '(String) -> Void', escaping: true, required: true },
    ...(cells.complete ? [{ name: cells.complete, type: '((String) -> Void)?', default: 'nil' }] : []),
    { name: cells.length, type: 'Int', default: String(lengthDefault) },
  ];
  for (const [name, prop] of model.props) {
    if (name === cells.prop || name === cells.event || name === cells.complete || name === cells.length) continue;
    if (prop.type === 'enum') {
      members.push({ name, type: enumTypeName(model, name), default: `.${swiftEnumCase(String(prop.default ?? prop.values[0]))}` });
    } else if (prop.type === 'boolean') {
      members.push({ name, type: 'Bool', default: prop.default ? 'true' : 'false' });
    }
  }
  writer.block(`public struct ${model.typeName}: View {`, () => {
    for (const member of members) writer.line(`private let ${member.name}: ${member.type}`);
    writer.blank();
    writer.block('public init(', () => {
      const params = members.map((member) => {
        if (member.required) return `${member.name}: ${member.escaping ? `@escaping ${member.type}` : member.type}`;
        return `${member.name}: ${member.type} = ${member.default}`;
      });
      params.forEach((param, index) => writer.line(`${param}${index < params.length - 1 ? ',' : ''}`));
    }, ') {');
    writer.indent(() => {
      for (const member of members) writer.line(`self.${member.name} = ${member.name}`);
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      const args = members.map((member) => `${member.name}: ${member.name}`).join(', ');
      writer.line(`${model.typeName}Rendering(${args})`);
    });
  });
  writer.blank();
  const root = model.ir.structure.root.part ?? 'root';
  const group = cells.group;
  const cell = cells.cell;
  const caret = cells.caret;
  const separator = cells.separator;
  const field = cells.field;
  const hasGroup = (part, property) => model.groups.some((entry) => entry.part === part && entry.property === property);
  const propVar = (part, property) => `${camel(part)}${pascal(property)}`;
  const patternType = cells.pattern ? enumTypeName(model, cells.pattern) : null;
  const variantType = cells.variant ? enumTypeName(model, cells.variant) : null;
  writer.block(`private struct ${model.typeName}Rendering: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.line('@Environment(\\.isEnabled) private var isEnabled');
    writer.line('@FocusState private var isFocused: Bool');
    writer.blank();
    for (const member of members) writer.line(`let ${member.name}: ${member.type}`);
    writer.blank();
    writer.block('private func filterCode(_ raw: String) -> String {', () => {
      if (patternType) {
        writer.block(`let filtered = ${cells.pattern} == .numeric`, () => {
          writer.line('? raw.filter { $0.isASCII && $0.isNumber }');
        }, '');
        writer.line(': raw.filter { $0.isASCII && ($0.isLetter || $0.isNumber) }');
      } else {
        writer.line('let filtered = raw.filter { $0.isASCII && $0.isNumber }');
      }
      writer.line(`return String(filtered.prefix(max(0, ${cells.length})))`);
    });
    writer.blank();
    writer.block('var body: some View {', () => {
      writer.line(`let current = filterCode(${cells.prop})`);
      writer.line('let characters = Array(current)');
      writer.line(`let count = max(0, ${cells.length})`);
      writer.line(`let activeIndex = isFocused && count > 0 ? min(characters.count, count - 1) : -1`);
      writer.line(`let caretIndex = isFocused && characters.count < count ? characters.count : -1`);
      writer.line('let splitAt = (count + 1) / 2');
      if (variantType) {
        writer.line(`let ranges: [Range<Int>] = ${cells.variant} == .split && count > 1 ? [0..<splitAt, splitAt..<count] : [0..<count]`);
      } else {
        writer.line('let ranges: [Range<Int>] = [0..<count]');
      }
      const rootGap = hasGroup(root, 'gap') ? `${propVar(root, 'gap')} ?? 0` : '0';
      const cellBorderWidth = hasGroup(cell, 'border-width') ? `${propVar(cell, 'border-width')} ?? 0` : '0';
      const cellRadius = hasGroup(cell, 'border-radius') ? `${propVar(cell, 'border-radius')} ?? 0` : '0';
      writer.block('ZStack {', () => {
        writer.block(`HStack(spacing: ${rootGap}) {`, () => {
          writer.block('ForEach(Array(ranges.enumerated()), id: \\.offset) { groupIndex, range in', () => {
            if (separator) {
              const sepColor = hasGroup(separator, 'border-color') ? `${propVar(separator, 'border-color')} ?? .clear` : 't.colorBorderStrong';
              const sepHeight = hasGroup(separator, 'border-top-width') ? `${propVar(separator, 'border-top-width')} ?? 0` : 't.borderWidth';
              writer.block('if groupIndex > 0 {', () => {
                writer.line(`Rectangle().fill(${sepColor}).frame(width: ${rootGap}, height: ${sepHeight})`);
              });
            }
            writer.block(`HStack(spacing: -(${cellBorderWidth})) {`, () => {
              writer.block('ForEach(range, id: \\.self) { index in', () => {
                writer.line('let isFirst = index == range.lowerBound');
                writer.line('let isLast = index == range.upperBound - 1');
                writer.line('let isActive = isFocused && index == activeIndex');
                writer.line(`let cellShape = UnevenRoundedRectangle(topLeadingRadius: isFirst ? (${cellRadius}) : 0, bottomLeadingRadius: isFirst ? (${cellRadius}) : 0, bottomTrailingRadius: isLast ? (${cellRadius}) : 0, topTrailingRadius: isLast ? (${cellRadius}) : 0)`);
                const cellBorder = hasGroup(cell, 'border-color') ? `${propVar(cell, 'border-color')} ?? .clear` : 't.colorBorderStrong';
                const invalidCond = model.props.some(([name]) => name === 'invalid') ? ' || invalid' : '';
                writer.line(`let borderPaint = isActive || !isEnabled${invalidCond} ? (${cellBorder}) : t.colorBorderStrong`);
                writer.block('ZStack {', () => {
                  writer.block('if index < characters.count {', () => {
                    writer.line('Text(String(characters[index]))');
                    writer.indent(() => {
                      writer.line('.monospacedDigit()');
                      if (hasGroup(cell, 'font-size')) writer.line(`.applying(${propVar(cell, 'font-size')}) { $0.werewolfFont(.sans, size: $1, weight: .regular) }`);
                      if (hasGroup(cell, 'color')) writer.line(`.applying(${propVar(cell, 'color')}) { $0.foregroundStyle($1) }`);
                    });
                  }, '} else if index == caretIndex {');
                  writer.indent(() => {
                    const caretColor = hasGroup(caret, 'background-color') ? `${propVar(caret, 'background-color')} ?? .clear` : 't.colorAccent';
                    const caretRadius = hasGroup(caret, 'border-radius') ? `${propVar(caret, 'border-radius')} ?? 0` : 't.radiusInner';
                    const caretHeight = hasGroup(cell, 'height') ? `(${propVar(cell, 'height')} ?? 0) / 2` : 't.sizeElementLg / 2';
                    writer.line(`RoundedRectangle(cornerRadius: ${caretRadius}).fill(${caretColor}).frame(width: (${cellBorderWidth}) * 2, height: ${caretHeight})`);
                  });
                  writer.line('}');
                });
                writer.indent(() => {
                  if (hasGroup(cell, 'width') && hasGroup(cell, 'height')) {
                    writer.line('.werewolfDynamicVerticalPadding()');
                    writer.line(`.frame(minWidth: ${propVar(cell, 'width')}, minHeight: ${propVar(cell, 'height')})`);
                  }
                  const cellBg = hasGroup(cell, 'background-color') ? `${propVar(cell, 'background-color')} ?? .clear` : 't.colorBackgroundRaised';
                  writer.line(`.background(isEnabled ? (${cellBg}) : .clear, in: cellShape)`);
                  writer.line(model.ir.disabledDashed?.includes(cell)
                    ? `.werewolfBorder(borderPaint, width: ${cellBorderWidth}, dashed: !isEnabled, in: cellShape)`
                    : `.overlay { cellShape.strokeBorder(borderPaint, lineWidth: ${cellBorderWidth}) }`);
                  if (hasGroup(cell, 'ring-color')) {
                    writer.line(hasGroup(cell, 'ring-width')
                      ? `.werewolfRing(isActive ? ${propVar(cell, 'ring-color')} : nil, width: ${propVar(cell, 'ring-width')}, in: cellShape)`
                      : `.werewolfFocusRing(isActive ? ${propVar(cell, 'ring-color')} : nil, in: cellShape)`);
                  }
                  writer.line('.zIndex(isActive ? 1 : 0)');
                });
              });
            });
            writer.indent(() => {
              if (hasGroup(group, 'border-radius')) {
                writer.line(`.background(Color.clear, in: RoundedRectangle(cornerRadius: ${propVar(group, 'border-radius')} ?? 0))`);
              }
              if (hasGroup(group, 'box-shadow')) {
                writer.line(`.applying(isEnabled ? ${propVar(group, 'box-shadow')} : nil) { $0.applyingShadows($1) }`);
              }
            });
          });
        });
        writer.indent(() => {
          writer.line('.accessibilityHidden(true)');
        });
        writer.line('TextField("", text: Binding(');
        writer.indent(() => {
          writer.line('get: { current },');
          writer.block('set: { raw in', () => {
            writer.line('let next = filterCode(raw)');
            writer.block('if next != current {', () => {
              writer.line(`${cells.event}(next)`);
              if (cells.complete) {
                writer.block(`if next.count == count && current.count < count {`, () => {
                  writer.line(`${cells.complete}?(next)`);
                });
              }
            });
          });
        });
        writer.line('))');
        writer.indent(() => {
          writer.line('.focused($isFocused)');
          writer.line('.textContentType(.oneTimeCode)');
          writer.line('.accessibilityLabel(strings.verificationCode)');
          if (patternType) {
            writer.line(`.keyboardType(${cells.pattern} == .numeric ? .numberPad : .asciiCapable)`);
          } else {
            writer.line('.keyboardType(.numberPad)');
          }
          writer.line('.textInputAutocapitalization(.never)');
          writer.line('.autocorrectionDisabled(true)');
          writer.line('.disabled(!isEnabled)');
          writer.line('.foregroundStyle(.clear)');
          writer.line('.tint(.clear)');
          if (field && hasGroup(field, 'font-size')) {
            writer.line(`.applying(${propVar(field, 'font-size')}) { $0.werewolfFont(.sans, size: $1, weight: .regular) }`);
          }
          writer.line('.frame(maxWidth: .infinity, maxHeight: .infinity)');
        });
      });
      writer.indent(() => {
        writer.line('.werewolfHitArea()');
      });
    });
    emitGroups(writer, model);
    emitShapes(writer, model);
  });
  writer.blank();
  const text = writer.toString();
  if (text.includes('.applying(') || text.includes('.applyingShadows(')) emitHelpers(writer, text);
  return { path: `${model.typeName}.swift`, content: writer.toString() };
}

function findNode(node, predicate) {
  if (!node) return null;
  if (predicate(node)) return node;
  for (const child of node.children ?? []) {
    const found = findNode(child, predicate);
    if (found) return found;
  }
  return null;
}

function emitAttachmentPreview(source, version) {
  const model = buildModel(source);
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  emitEnums(writer, model);
  const members = [
    { name: 'name', type: 'String', required: true },
    { name: 'type', type: 'String?', default: 'nil' },
    { name: 'sizeLabel', type: 'String?', default: 'nil' },
    { name: 'thumbnail', type: 'AnyView?', default: 'nil' },
    { name: 'progress', type: 'Double?', default: 'nil' },
    { name: 'indeterminate', type: 'Bool', default: 'false' },
    { name: 'error', type: 'String?', default: 'nil' },
    { name: 'removeLabel', type: 'String?', default: 'nil' },
    { name: 'uploadingLabel', type: 'String?', default: 'nil' },
    { name: 'onRemove', type: '(() -> Void)?', default: 'nil' },
    { name: 'action', type: '(() -> Void)?', default: 'nil' },
  ];
  writer.block(`public struct ${model.typeName}: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.werewolfIcons) private var werewolfIcons');
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.line('private let motion = WerewolfMotion()');
    writer.line('@State private var appeared = false');
    writer.blank();
    for (const member of members) writer.line(`private let ${member.name}: ${member.type}`);
    writer.blank();
    writer.block('public init(', () => {
      const params = members.map((member) => {
        if (member.required) return `${member.name}: ${member.type}`;
        const escaping = member.escaping ? '@escaping ' : '';
        return `${member.name}: ${escaping}${member.type} = ${member.default}`;
      });
      params.forEach((param, index) => writer.line(`${param}${index < params.length - 1 ? ',' : ''}`));
    }, ') {');
    writer.indent(() => {
      for (const member of members) writer.line(`self.${member.name} = ${member.name}`);
    });
    writer.line('}');
    writer.blank();
    writer.line('private var invalid: Bool { !(error?.isEmpty ?? true) }');
    writer.line('private var loading: Bool { (progress != nil || indeterminate) && !invalid }');
    writer.line('private var resolvedRemoveLabel: String { (removeLabel ?? strings.removeAttachment).replacingOccurrences(of: "{name}", with: name) }');
    writer.line('private var resolvedUploadingLabel: String { (uploadingLabel ?? strings.uploadingItem).replacingOccurrences(of: "{name}", with: name) }');
    writer.blank();
    writer.block('private var fileTypeIcon: Image {', () => {
      writer.line('let mime = (type ?? "").lowercased()');
      writer.line('let ext = name.lowercased().split(separator: ".").last.map(String.init) ?? ""');
      writer.line('if mime.hasPrefix("image/") { return werewolfIcons.photo }');
      writer.line('if mime.hasPrefix("video/") { return werewolfIcons.video }');
      writer.line('if mime.hasPrefix("audio/") { return werewolfIcons.music }');
      writer.line('if mime == "application/pdf" || ext == "pdf" { return werewolfIcons.filePdf }');
      writer.line('if mime.contains("zip") || mime.contains("compressed") || mime.contains("tar") || mime.contains("gzip") || ["zip", "gz", "tar", "rar", "7z"].contains(ext) { return werewolfIcons.fileZip }');
      writer.line('if mime.hasPrefix("text/") || ["txt", "md", "csv", "json", "doc", "docx"].contains(ext) { return werewolfIcons.fileText }');
      writer.line('return werewolfIcons.file');
    });
    writer.blank();
    writer.line('@ViewBuilder');
    writer.block('private var thumbnailView: some View {', () => {
      writer.block('ZStack {', () => {
        writer.block('if let thumbnail {', () => {
          writer.line('thumbnail');
          writer.indent(() => {
            writer.line(`.opacity(${value('image', 'opacity')} ?? 1)`);
            writer.line(`.animation(motion.animation(${value('image', 'transition-timing-function')} ?? t.easeStandard, duration: ${value('root', 'transition-duration')} ?? t.durationMedium), value: loading)`);
          });
        }, '} else {');
        writer.indent(() => {
          writer.line('fileTypeIcon');
          writer.indent(() => {
            writer.line('.resizable()');
            writer.line('.scaledToFit()');
            writer.line(`.frame(width: ${value('icon', 'width')} ?? t.sizeIconLg, height: ${value('icon', 'height')} ?? t.sizeIconLg)`);
            writer.line(`.foregroundStyle(${value('thumbnail', 'color')} ?? t.colorIconSecondary)`);
          });
        });
        writer.line('}');
      });
      writer.line(`.frame(width: ${value('thumbnail', 'width')} ?? (t.spacing2xl + t.spacingSm), height: ${value('thumbnail', 'height')} ?? (t.spacing2xl + t.spacingSm))`);
      writer.line(`.background(${value('thumbnail', 'background-color')} ?? t.colorBackgroundWell)`);
      writer.line('.clipShape(thumbnailShape)');
      writer.line('.accessibilityHidden(true)');
    });
    writer.blank();
    writer.line('@ViewBuilder');
    writer.block('private var bodyColumn: some View {', () => {
      writer.block(`VStack(alignment: .leading, spacing: ${value('body', 'gap')} ?? t.spacingXs) {`, () => {
        writer.line('Text(name)');
        writer.indent(() => {
          for (const modifier of partModifiers(model, 'name', { textOnly: true })) writer.line(modifier);
          writer.line('.lineLimit(1)');
          writer.line('.truncationMode(.tail)');
        });
        writer.block('if invalid, let error {', () => {
          writer.line('Text(error)');
          writer.indent(() => {
            for (const modifier of partModifiers(model, 'error', { textOnly: true })) writer.line(modifier);
            writer.line('.lineLimit(1)');
            writer.line('.truncationMode(.tail)');
          });
        }, '} else if loading {');
        writer.indent(() => {
          writer.line('WerewolfProgress(value: indeterminate ? nil : progress, size: .sm, variant: .bar)');
          writer.indent(() => {
            writer.line('.accessibilityLabel(resolvedUploadingLabel)');
          });
        });
        writer.line('} else if let sizeLabel, !sizeLabel.isEmpty {');
        writer.indent(() => {
          writer.line('Text(sizeLabel)');
          writer.indent(() => {
            for (const modifier of partModifiers(model, 'meta', { textOnly: true })) writer.line(modifier);
            writer.line('.lineLimit(1)');
            writer.line('.truncationMode(.tail)');
          });
        });
        writer.line('}');
      });
      writer.line('.frame(maxWidth: .infinity, alignment: .leading)');
    });
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.block(`let tile = HStack(alignment: .center, spacing: ${value('root', 'gap')} ?? t.spacingSm) {`, () => {
        writer.line('thumbnailView');
        writer.line('bodyColumn');
        writer.block('if let onRemove {', () => {
          writer.block('WerewolfButton(iconOnly: true, accessibilityLabel: resolvedRemoveLabel, size: .sm, variant: .ghost, action: onRemove) {', () => {
            writer.line('werewolfIcons.x');
            writer.indent(() => {
              writer.line('.resizable()');
              writer.line('.scaledToFit()');
              writer.line(`.frame(width: ${value('remove', 'width')} ?? t.sizeIconMd, height: ${value('remove', 'height')} ?? t.sizeIconMd)`);
            });
          });
        });
      });
      writer.line(`.padding(${value('root', 'padding')} ?? t.spacingSm)`);
      writer.line(`.frame(maxWidth: ${value('root', 'width')} ?? (t.spacing4xl * (1 + 1 + 1 + 1)), alignment: .leading)`);
      writer.line(`.werewolfInsetShadow(${value('root', 'box-shadow')} ?? [], in: rootShape, edge: ${value('root', 'border-width')} ?? t.borderWidth)`);
      writer.line(`.background(${value('root', 'background-color')} ?? t.colorBackgroundSurface, in: rootShape)`);
      writer.line(`.overlay(rootShape.strokeBorder(${value('root', 'border-color')} ?? Color.clear, lineWidth: ${value('root', 'border-width')} ?? t.borderWidth))`);
      writer.line(`.applyingShadows(${value('root', 'box-shadow')})`);
      writer.line('.opacity(appeared ? 1 : 0)');
      writer.line(`.animation(motion.animation(${value('root', 'transition-timing-function')} ?? t.easeEnter, duration: ${value('root', 'transition-duration')} ?? t.durationMedium), value: appeared)`);
      writer.line(`.animation(motion.animation(${value('root', 'transition-timing-function')} ?? t.easeEnter, duration: ${value('root', 'transition-duration')} ?? t.durationMedium), value: invalid)`);
      writer.line('.onAppear { appeared = true }');
      writer.blank();
      writer.block('return Group {', () => {
        writer.block('if let action {', () => {
          writer.line('tile');
          writer.indent(() => {
            writer.line('.contentShape(rootShape)');
            writer.line('.werewolfHitArea()');
            writer.line('.onTapGesture(perform: action)');
            writer.line('.accessibilityAddTraits(.isButton)');
            writer.line('.accessibilityAction(named: Text(name), action)');
          });
        }, '} else {');
        writer.indent(() => {
          writer.line('tile');
        });
        writer.line('}');
      });
    });
    emitGroups(writer, model);
    emitShapes(writer, model);
  });
  writer.blank();
  emitHelpers(writer, writer.toString());
  return { path: `${model.typeName}.swift`, content: writer.toString() };
}

function emitCode(source, version) {
  const model = buildModel(source);
  const codeBehavior = source.behavior.code;
  const copyButton = findNode(source.structure.root, (node) => Boolean(node.press));
  const copyIcon = copyButton ? (copyButton.children ?? []).find((child) => child.kind === 'icon') : null;
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  emitEnums(writer, model);
  const members = [
    { name: codeBehavior.prop, type: 'String', required: true },
    { name: 'language', type: 'String', default: '""' },
    { name: 'filename', type: 'String', default: '""' },
    ...model.props
      .filter(([, prop]) => prop.type === 'enum')
      .map(([name, prop]) => ({
        name,
        type: enumTypeName(model, name),
        default: `.${swiftEnumCase(String(prop.default ?? prop.values[0]))}`,
      })),
    ...(codeBehavior.lineNumbers ? [{ name: codeBehavior.lineNumbers, type: 'Bool', default: 'false' }] : []),
    ...(codeBehavior.startLine ? [{ name: codeBehavior.startLine, type: 'Int', default: String(source.props?.[codeBehavior.startLine]?.default ?? 1) }] : []),
    { name: 'showCopyButton', type: 'Bool', default: 'true' },
    { name: copyButton?.label ?? 'copyLabel', type: 'String?', default: 'nil' },
    { name: copyButton?.press ?? 'onCopy', type: '() -> Void', default: '{}', escaping: true },
  ];
  writer.block(`public struct ${model.typeName}: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    if (copyIcon) writer.line('@Environment(\\.werewolfIcons) private var werewolfIcons');
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.blank();
    for (const member of members) writer.line(`private let ${member.name}: ${member.type}`);
    writer.blank();
    writer.block('public init(', () => {
      const params = members.map((member) => {
        if (member.required) return `${member.name}: ${member.type}`;
        const escaping = member.escaping ? '@escaping ' : '';
        return `${member.name}: ${escaping}${member.type} = ${member.default}`;
      });
      params.forEach((param, index) => writer.line(`${param}${index < params.length - 1 ? ',' : ''}`));
    }, ') {');
    writer.indent(() => {
      for (const member of members) writer.line(`self.${member.name} = ${member.name}`);
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      const prop = codeBehavior.prop;
      const lineNumFlag = codeBehavior.lineNumbers ?? 'showLineNumbers';
      const startLineProp = codeBehavior.startLine ?? 'startLine';
      const linePart = codeBehavior.line;
      const lineNumPart = codeBehavior.lineNumber ?? 'lineNumber';
      const copyPress = copyButton?.press ?? 'onCopy';
      const copyLabel = `(${copyButton?.label ?? 'copyLabel'} ?? strings.copyCode)`;
      writer.line(`let trimmed = ${prop}.hasSuffix("\\n") ? String(${prop}.dropLast(1)) : ${prop}`);
      writer.line('let lines = trimmed.components(separatedBy: "\\n")');
      writer.line('let hasHeader = !filename.isEmpty || !language.isEmpty');
      writer.line(`let lastNumber = ${startLineProp} + max(0, lines.count - 1)`);
      writer.line('let numberTemplate = String(repeating: "0", count: String(lastNumber).count)');
      writer.block('return VStack(alignment: .leading, spacing: 0) {', () => {
        writer.block('if hasHeader {', () => {
          writer.block(`HStack(alignment: .center, spacing: ${value('header', 'gap')} ?? t.spacingSm) {`, () => {
            writer.block('if !filename.isEmpty {', () => {
              writer.line('Text(filename)');
              writer.indent(() => {
                for (const modifier of partModifiers(model, 'name', { textOnly: true })) writer.line(modifier);
                writer.line('.lineLimit(1)');
                writer.line('.truncationMode(.tail)');
              });
            });
            writer.block('if !language.isEmpty {', () => {
              writer.line('Text(language)');
              writer.indent(() => {
                for (const modifier of partModifiers(model, 'label', { textOnly: true })) writer.line(modifier);
                writer.line('.lineLimit(1)');
                writer.line('.layoutPriority(1)');
              });
            });
            writer.line('Spacer(minLength: 0)');
            writer.block('if showCopyButton && hasHeader {', () => {
              emitCodeCopyButton(writer, model, copyIcon, copyPress, copyLabel);
            });
          });
          writer.line(`.padding(.vertical, ${value('header', 'padding-block')} ?? 0)`);
          writer.line(`.padding(.leading, ${value(linePart, 'padding-inline')} ?? 0)`);
          const hasLgSize = model.props.some(([name, prop]) => name === 'size' && prop.type === 'enum' && prop.values?.includes('lg'));
          writer.line(`.padding(.trailing, showCopyButton ? ${hasLgSize ? '(size == .lg ? t.spacingSm : t.spacingXs)' : 't.spacingXs'} : (${value(linePart, 'padding-inline')} ?? 0))`);
          writer.block('.overlay(alignment: .bottom) {', () => {
            writer.line('Rectangle()');
            writer.indent(() => {
              writer.line(`.fill(${value('header', 'border-color')} ?? .clear)`);
              writer.line(`.frame(height: ${value('header', 'border-bottom-width')} ?? 0)`);
              writer.line('.accessibilityHidden(true)');
            });
          });
        });
        writer.block('ZStack(alignment: .topTrailing) {', () => {
          writer.block('ScrollView(.horizontal) {', () => {
            writer.block('VStack(alignment: .leading, spacing: 0) {', () => {
              writer.block('ForEach(Array(lines.enumerated()), id: \\.offset) { index, lineText in', () => {
                writer.block(`HStack(alignment: .firstTextBaseline, spacing: ${value(linePart, 'gap')} ?? 0) {`, () => {
                  writer.block(`if ${lineNumFlag} {`, () => {
                    writer.block('ZStack(alignment: .trailing) {', () => {
                      writer.line('Text(numberTemplate)');
                      writer.indent(() => {
                        writer.line('.hidden()');
                        writer.line('.accessibilityHidden(true)');
                      });
                      writer.line(`Text("\\(${startLineProp} + index)")`);
                    });
                    writer.indent(() => {
                      writer.line('.monospacedDigit()');
                      for (const modifier of partModifiers(model, lineNumPart, { textOnly: true })) writer.line(modifier);
                      writer.line('.accessibilityHidden(true)');
                    });
                  });
                  writer.line('Text(lineText.isEmpty ? " " : lineText)');
                  writer.indent(() => {
                    writer.line('.fixedSize(horizontal: true, vertical: false)');
                  });
                });
                writer.line(`.padding(.horizontal, ${value(linePart, 'padding-inline')} ?? 0)`);
              });
            });
            writer.line(`.padding(.vertical, ${value('content', 'padding-block')} ?? 0)`);
            writer.line('.padding(.trailing, !hasHeader && showCopyButton ? (t.sizeIconMd + t.spacingLg + t.spacingLg) : 0)');
            for (const modifier of partModifiers(model, 'root', { textOnly: true })) writer.line(modifier);
          });
          writer.block('if showCopyButton && !hasHeader {', () => {
            emitCodeCopyButton(writer, model, copyIcon, copyPress, copyLabel);
            writer.line('.padding(t.spacingXs)');
          });
        });
      });
      writer.line('.frame(maxWidth: .infinity, alignment: .leading)');
      for (const modifier of partModifiers(model, 'root', { filled: false })) writer.line(modifier);
    });
    emitGroups(writer, model);
    emitShapes(writer, model);
  });
  writer.blank();
  const text = writer.toString();
  if (text.includes('.applying(')) emitHelpers(writer, text);
  return { path: `${model.typeName}.swift`, content: writer.toString() };
}

function emitCodeCopyButton(writer, model, copyIcon, press, label) {
  writer.block(`Button(action: ${press}) {`, () => {
    if (copyIcon) emitIconNode(writer, model, copyIcon, copyIcon.part);
    writer.line('.werewolfHitArea()');
  });
  writer.line('.buttonStyle(.plain)');
  writer.line(`.accessibilityLabel(${label})`);
}

const STEP_FIRST = ['min', 'max', 'step'];

function stepMembers(model) {
  const hidden = new Set([model.step.prop, model.step.fallback, model.step.event].filter(Boolean));
  const rank = (name) => {
    const index = STEP_FIRST.indexOf(name);
    return index < 0 ? STEP_FIRST.length : index;
  };
  return storedMembers(model)
    .filter(member => !hidden.has(member.name))
    .sort((left, right) => rank(left.name) - rank(right.name) || (left.name < right.name ? -1 : 1));
}

function emitStepView(writer, model, step) {
  const members = stepMembers(model);
  const { prop, event, fallback } = step;
  const stepField = Boolean(model.field);
  const valueType = step.nullable ? 'Double?' : 'Double';
  const defaultLiteral = step.nullable ? 'nil' : String(model.ir.props[fallback ?? 'defaultValue']?.default ?? 0);
  const minOptional = model.ir.props[step.min]?.default === undefined;
  const needsStrings = members.some(member => member.stringKey);
  writer.block(`public struct ${model.typeName}: View {`, () => {
    if (needsStrings) writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.line(`@State private var stored${pascal(prop)}: ${valueType}`);
    writer.line('private let isControlled: Bool');
    writer.line(`private let ${prop}: ${valueType}`);
    writer.line(`private let ${event}: ((${valueType}) -> Void)?`);
    for (const member of members) writer.line(`private let ${member.name}: ${memberStoredType(member)}`);
    writer.blank();
    const forms = [
      { required: [`${prop}: ${valueType}`, `${event}: @escaping (${valueType}) -> Void`], controlled: true },
      { required: [`${fallback ?? 'defaultValue'}: ${valueType} = ${defaultLiteral}`, `${event}: ((${valueType}) -> Void)? = nil`], controlled: false },
    ];
    forms.forEach((form, index) => {
      if (index > 0) writer.blank();
      const params = [...form.required];
      for (const member of members) params.push(`${member.name}: ${member.escaping ? '@escaping ' : ''}${member.initType ?? member.type} = ${member.default}`);
      writer.block('public init(', () => {
        params.forEach((param, position) => writer.line(`${param}${position < params.length - 1 ? ',' : ''}`));
      }, ') {');
      writer.indent(() => {
        writer.line(`self.isControlled = ${form.controlled}`);
        writer.line(`self.${prop} = ${form.controlled ? prop : (step.nullable ? 'nil' : '0')}`);
        writer.line(`self.${event} = ${event}`);
        if (step.nullable) {
          if (form.controlled) {
            writer.line(`self._stored${pascal(prop)} = State(initialValue: ${prop})`);
          } else {
            const fb = fallback ?? 'defaultValue';
            writer.line(`let seededValue: Double? = ${fb}.map { raw in`);
            writer.indent(() => {
              writer.line(minOptional ? `let low = ${step.min}.map { Swift.max($0, raw) } ?? raw` : `let low = Swift.max(${step.min}, raw)`);
              writer.line(`return ${step.max}.map { Swift.min($0, low) } ?? low`);
            });
            writer.line('}');
            writer.line(`self._stored${pascal(prop)} = State(initialValue: seededValue)`);
          }
        } else {
          const seed = form.controlled ? prop : `Swift.max(${step.min}, ${step.max}.map { Swift.min(${fallback ?? 'defaultValue'}, $0) } ?? ${fallback ?? 'defaultValue'})`;
          writer.line(`self._stored${pascal(prop)} = State(initialValue: ${seed})`);
        }
        for (const member of members) writer.line(`self.${member.name} = ${member.name}`);
      });
      writer.line('}');
    });
    writer.blank();
    writer.block(`private var resolved${pascal(prop)}: ${valueType} {`, () => {
      writer.line(`isControlled ? ${prop} : stored${pascal(prop)}`);
    });
    writer.blank();
    writer.block('private func commit(_ direction: Double) {', () => {
      if (step.nullable || minOptional) {
        writer.line(minOptional ? `let origin = ${step.min} ?? 0` : `let origin = ${step.min}`);
        writer.line(`let base = resolved${pascal(prop)} ?? origin`);
        writer.line(`let moved = origin + ((base + direction * ${step.step} - origin) / ${step.step}).rounded() * ${step.step}`);
        writer.line(`let capped = ${step.max}.map { Swift.min(moved, $0) } ?? moved`);
        writer.line(minOptional ? `let next = ${step.min}.map { Swift.max(capped, $0) } ?? capped` : `let next = Swift.max(capped, ${step.min})`);
      } else {
        writer.line(`let moved = ${step.min} + ((resolved${pascal(prop)} + direction * ${step.step} - ${step.min}) / ${step.step}).rounded() * ${step.step}`);
        writer.line(`let capped = ${step.max}.map { Swift.min(moved, $0) } ?? moved`);
        writer.line(`let next = Swift.max(capped, ${step.min})`);
      }
      writer.line(`guard next != resolved${pascal(prop)} else { return }`);
      writer.line(`if !isControlled { stored${pascal(prop)} = next }`);
      writer.line(`${event}?(next)`);
    });
    if (stepField) {
      writer.blank();
      writer.block(`private func commitValue(_ next: ${valueType}) {`, () => {
        writer.line(`guard next != resolved${pascal(prop)} else { return }`);
        writer.line(`if !isControlled { stored${pascal(prop)} = next }`);
        writer.line(`${event}?(next)`);
      });
    }
    writer.blank();
    writer.block('public var body: some View {', () => {
      const args = renderingMembers(model).map(member => `${member.name}: ${memberResolvedExpr(member)}`);
      args.push(`current: resolved${pascal(prop)}`);
      if (step.nullable || minOptional) {
        args.push(`atMin: resolved${pascal(prop)}.flatMap { current in ${minOptional ? `${step.min}.map { current <= $0 }` : `current <= ${step.min}`} } ?? false`);
        args.push(`atMax: resolved${pascal(prop)}.flatMap { current in ${step.max}.map { current >= $0 } } ?? false`);
      } else {
        args.push(`atMin: resolved${pascal(prop)} <= ${step.min}`);
        args.push(`atMax: ${step.max}.map { resolved${pascal(prop)} >= $0 } ?? false`);
      }
      args.push('onStep: { commit($0) }');
      if (stepField) args.push('onCommitValue: { commitValue($0) }');
      writer.line(`${model.typeName}Rendering(${args.join(', ')})`);
      if (model.ir.itemsRole === 'item') writer.indent(() => writer.line('.werewolfHitArea()'));
    });
  });
  writer.blank();
}

function emitStepButton(writer, model, part) {
  const direction = part === model.step.decrement ? 'Decrement' : 'Increment';
  const label = part === model.step.decrement ? 'decrementLabel' : 'incrementLabel';
  const sign = part === model.step.decrement ? '-1' : '1';
  const limit = part === model.step.decrement ? 'atMin' : 'atMax';
  const draw = () => {
    writer.line(`${model.typeName}${direction}(size: size, ${swiftProp('onPress')}: { onStep(${sign}) })`);
    writer.indent(() => {
      if (model.field) writer.line('.frame(maxWidth: .infinity, maxHeight: .infinity)');
      writer.line(`.disabled(${limit})`);
      writer.line(`.accessibilityLabel(${label})`);
    });
  };
  if (model.field) draw();
  else writer.block('if !readOnly {', draw);
}

// The selected item's mark slides from the item selected before (structure `slides`): one matchedGeometryEffect id
// in a namespace that the group owns and hands to its items.
function slidesMark(model) {
  return model.ir.selectSlides === true || (model.ir.selectRole === 'item' && slideParts(model.ir.structure.root).size > 0);
}

function emitSelectContext(writer, model) {
  const name = `${model.typeName}Selection`;
  const inherited = model.ir.selectInherited ?? [];
  writer.block(`fileprivate struct ${name} {`, () => {
    writer.line('let value: String?');
    writer.line('let select: (String) -> Void');
    for (const prop of inherited) writer.line(`let ${prop}: ${inheritedType(model, prop)}`);
    if (slidesMark(model)) writer.line('let markNamespace: Namespace.ID?');
    if (model.baselineMarkOffset) writer.line('var markOffsetY: CGFloat');
  });
  writer.blank();
  writer.block(`private struct ${model.typeName}Key: EnvironmentKey {`, () => {
    const defaults = inherited.map(prop => `${prop}: ${inheritedDefault(model, prop)}`);
    const markDefaults = [...(slidesMark(model) ? ['markNamespace: nil'] : []), ...(model.baselineMarkOffset ? ['markOffsetY: 0'] : [])];
    writer.line(`static let defaultValue = ${name}(${['value: nil', 'select: { _ in }', ...defaults, ...markDefaults].join(', ')})`);
  });
  writer.blank();
  writer.block('private extension EnvironmentValues {', () => {
    writer.block(`var ${selectEnvironment(model)}: ${name} {`, () => {
      writer.line(`get { self[${model.typeName}Key.self] }`);
      writer.line(`set { self[${model.typeName}Key.self] = newValue }`);
    });
  });
  writer.blank();
}

// An inherited prop is an enum axis such as size, or a boolean that both the group and its items fill by.
function inheritedType(model, prop) {
  return model.ir.props[prop].type === 'boolean' ? 'Bool' : enumTypeName(model, prop);
}

function inheritedDefault(model, prop) {
  const definition = model.ir.props[prop];
  if (definition.type === 'boolean') return String(definition.default === true);
  return `.${swiftEnumCase(String(definition.default ?? definition.values[0]))}`;
}

function selectEnvironment(model) {
  return `werewolf${pascal(model.ir.selectBase ?? model.ir.name)}`;
}

function selectSkips(model) {
  const select = model.ir.behavior?.select;
  if (!select) return [];
  if (model.ir.selectRole === 'item') return [select.prop];
  return [select.prop, select.event, select.default].filter(Boolean);
}

function emitSelectGroupView(writer, model, select) {
  const skip = new Set(selectSkips(model));
  const members = storedMembers(model).filter(member => !skip.has(member.name));
  const generics = model.slots.map(slot => `${pascal(slot)}Content: View`);
  const environment = selectEnvironment(model);
  writer.block(`public struct ${model.typeName}<${generics.join(', ')}>: View {`, () => {
    writer.line(`@State private var stored${pascal(select.prop)}: String?`);
    if (slidesMark(model)) writer.line('@Namespace private var markNamespace');
    writer.line(`private let ${select.prop}: String?`);
    writer.line(`private let ${select.event}: ((String) -> Void)?`);
    for (const member of members) writer.line(`private let ${member.name}: ${member.type}`);
    for (const slot of model.slots) writer.line(`private let ${slot}: ${pascal(slot)}Content`);
    writer.blank();
    const forms = [
      { required: [`${select.prop}: String?`, `${select.event}: @escaping (String) -> Void`], seed: 'nil', controlled: true },
      { required: [], leading: `${select.fallback ?? 'defaultValue'}: String? = nil`, seed: select.fallback ?? 'defaultValue', controlled: false },
    ];
    forms.forEach((form, index) => {
      if (index > 0) writer.blank();
      const params = [...form.required];
      if (form.leading) params.push(form.leading);
      for (const member of members) params.push(`${member.name}: ${member.escaping ? '@escaping ' : ''}${member.initType ?? member.type} = ${member.default}`);
      for (const slot of model.slots) params.push(`@ViewBuilder ${slot}: () -> ${pascal(slot)}Content`);
      writer.block('public init(', () => {
        params.forEach((param, position) => writer.line(`${param}${position < params.length - 1 ? ',' : ''}`));
      }, ') {');
      writer.indent(() => {
        writer.line(`self.${select.prop} = ${form.controlled ? select.prop : 'nil'}`);
        writer.line(`self.${select.event} = ${form.controlled ? select.event : 'nil'}`);
        writer.line(`self._stored${pascal(select.prop)} = State(initialValue: ${form.seed})`);
        for (const member of members) writer.line(`self.${member.name} = ${member.name}`);
        for (const slot of model.slots) writer.line(`self.${slot} = ${slot}()`);
      });
      writer.line('}');
    });
    writer.blank();
    writer.block(`private var resolved${pascal(select.prop)}: String? {`, () => {
      writer.line(`if ${select.event} != nil { return ${select.prop} }`);
      writer.line(`return stored${pascal(select.prop)}`);
    });
    writer.blank();
    writer.block('private func select(_ picked: String) {', () => {
      if (select.clearable) {
        writer.line(`let next = picked == resolved${pascal(select.prop)} ? "" : picked`);
        writer.line(`if let ${select.event} { ${select.event}(next) }`);
        writer.line(`else { stored${pascal(select.prop)} = next.isEmpty ? nil : next }`);
      } else {
        writer.line(`if let ${select.event} { ${select.event}(picked) }`);
        writer.line(`else { stored${pascal(select.prop)} = picked }`);
      }
    });
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line(`${model.typeName}Rendering(${renderingArguments(model, members).join(', ')})`);
      writer.indent(() => {
        const inheritedArgs = (model.ir.selectInherited ?? []).map(prop => `, ${prop}: ${prop}`).join('') + (slidesMark(model) ? ', markNamespace: markNamespace' : '') + (model.baselineMarkOffset ? ', markOffsetY: 0' : '');
        writer.line(`.environment(\\.${environment}, ${model.typeName}Selection(value: resolved${pascal(select.prop)}, select: select${inheritedArgs}))`);
        writer.line('.accessibilityElement(children: .contain)');
      });
    });
  });
  writer.blank();
}

function emitSelectItemView(writer, model, select) {
  const skip = new Set(selectSkips(model));
  const inherited = new Set(model.ir.selectInherited ?? []);
  const overridable = model.ir.selectBase === 'toggle-group' ? inherited : new Set();
  const members = storedMembers(model).filter(member => !skip.has(member.name) && (!inherited.has(member.name) || overridable.has(member.name)) && member.name !== 'checked' && member.name !== model.toggleAtom);
  const slots = structureNodeSlots(model);
  const environment = selectEnvironment(model);
  const hasExternalFocus = externalFocus(model);
  writer.block(`public struct ${model.typeName}: View {`, () => {
    writer.line(`@Environment(\\.${environment}) private var selection`);
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    if (hasExternalFocus) writer.line('@FocusState private var isFocused: Bool');
    writer.line(`private let ${select.prop}: String`);
    for (const member of members) writer.line(`private let ${member.name}: ${overridable.has(member.name) ? `${member.type}?` : memberStoredType(member)}`);
    writer.blank();
    nodeForms(slots).forEach((form, index) => {
      if (index > 0) writer.blank();
      const generics = form.generic.map(name => `${pascal(name)}: View`);
      const header = generics.length ? `public init<${generics.join(', ')}>(` : 'public init(';
      const params = [`${select.prop}: String`];
      for (const name of form.generic) params.push(`${name}: ${pascal(name)}`);
      const slotNames = new Set([...form.generic, ...form.plain]);
      for (const member of members) {
        if (slotNames.has(member.name)) continue;
        if (overridable.has(member.name)) params.push(`${member.name}: ${member.type}? = nil`);
        else params.push(`${member.name}: ${member.initType ?? member.type} = ${member.default}`);
      }
      if (form.generic.length > 0) {
        for (const name of form.plain) {
          const member = members.find(item => item.name === name);
          params.push(`${name}: ${member.initType ?? member.type} = ${member.default}`);
        }
      }
      writer.block(header, () => {
        params.forEach((param, position) => writer.line(`${param}${position < params.length - 1 ? ',' : ''}`));
      }, ') {');
      writer.indent(() => {
        writer.line(`self.${select.prop} = ${select.prop}`);
        for (const member of members) {
          if (form.generic.includes(member.name)) writer.line(`self.${member.name} = AnyView(${member.name})`);
          else if (slotNames.has(member.name) && form.generic.length === 0) writer.line(`self.${member.name} = nil`);
          else writer.line(`self.${member.name} = ${member.name}`);
        }
      });
      writer.line('}');
    });
    writer.blank();
    writer.block('private var checked: Bool {', () => writer.line(`selection.${select.prop} == ${select.prop}`));
    writer.blank();
    writer.block('public var body: some View {', () => {
      const args = renderingMembers(model).map(member => overridable.has(member.name) ? `${member.name}: ${member.name} ?? selection.${member.name}` : inherited.has(member.name) ? `${member.name}: selection.${member.name}` : member.name === model.toggleAtom ? `${member.name}: checked` : `${member.name}: ${memberResolvedExpr(member)}`);
      if (hasExternalFocus) args.push('isFocused: isFocused');
      args.push(`onToggle: { selection.select(${select.prop}) }`);
      if (slidesMark(model)) args.push('markNamespace: selection.markNamespace');
      if (model.baselineMarkOffset) args.push('markOffsetY: selection.markOffsetY');
      writer.line(`Toggle(isOn: Binding(get: { checked }, set: { _ in selection.select(${select.prop}) })) {`);
      writer.indent(() => writer.line(`${model.typeName}Rendering(${args.join(', ')})`));
      writer.line('}');
      writer.line(`.toggleStyle(${model.typeName}ToggleStyle())`);
      if (hasExternalFocus) writer.line('.focused($isFocused)');
      writer.line('.accessibilityAddTraits(checked ? .isSelected : [])');
      writer.line('.accessibilityValue(Text(checked ? strings.selected : strings.notSelected))');
      // The other items stay above the moving mark, so it passes behind their labels.
      if (slidesMark(model)) writer.line('.zIndex(checked ? 0 : 1)');
    });
  });
  writer.blank();
}

function buildModel(ir) {
  for (const warning of behaviorWarnings(ir.behavior)) throw unsupported(`${ir.name}: ${warning}`);
  const prepared = withStateBooleans(ir, usedStates(ir));
  ir = prepared.ir;
  const toggle = ir.selectRole === 'item' ? { prop: 'checked', event: null, fallback: null, on: 'press' } : toggleOf(ir);
  const toggleAtom = toggle ? onAtom(toggle, usedStates(ir)) : null;
  const typeName = publicType(ir.name);
  const props = Object.entries(ir.props ?? {}).filter(([name]) => name !== 'disabled').sort(([left], [right]) => (left < right ? -1 : 1));
  const axes = Object.keys(ir.combinations[0] ?? {}).filter(key => key !== 'state' && key !== 'bindings').sort();
  const slots = [];
  collectSlots(ir.structure.root, ir, slots);
  const model = {
    ir,
    typeName,
    props,
    axes,
    slots,
    usedSlots: usedSlotNames(ir.structure.root),
    pressable: Boolean(ir.props?.onPress) && !(ir.staticRole === 'item' && ir.a11y?.native?.action?.event === 'onPress'),
    busy: ir.behavior?.busy?.when,
    clear: clearOf(ir),
    reveal: revealOf(ir),
    pulse: pulseOf(ir),
    field: hasKind(ir.structure.root, 'field'),
    multilineField: hasMultiline(ir.structure.root),
    addons: hasAddon(ir.structure.root),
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
    icons: hasKind(ir.structure.root, 'icon'),
    extraBooleans: prepared.added,
    iconOnlyInit: ir.props?.iconOnly?.type === 'boolean' && ir.props?.accessibilityLabel?.type === 'string',
    circle: circleShapeOf(ir),
    mark: markOf(ir),
    states: usedStates(ir),
    groups: buildGroups(ir),
  };
  model.emitted = emittedParts(ir);
  model.tracked = trackedStates(model);
  validateGroups(model);
  return model;
}

const ENVIRONMENT = new Set(['hover', 'pressed', 'focus-visible']);

// Button's shape: circle draws an icon-only root as a true circle. The labelled init has no shape, so a labelled
// circle does not compile.
function circleShapeOf(ir) {
  const shape = ir.props?.shape;
  return ir.props?.iconOnly?.type === 'boolean' && ir.props?.accessibilityLabel?.type === 'string' && shape?.type === 'enum' && (shape.values ?? []).includes('circle');
}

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

function usedSlotNames(node, found = new Set()) {
  if (node.slot) found.add(node.slot);
  for (const child of node.children ?? []) usedSlotNames(child, found);
  return found;
}

function isOptionalSlot(ir, slot) {
  return Boolean(ir.slots?.[slot]) && ir.slots[slot].required !== true;
}

function isNodeSlot(ir, slot) {
  return ir.props?.[slot]?.type === 'node' || isOptionalSlot(ir, slot);
}

function hasKind(node, kind) {
  if (!node) return false;
  if (node.kind === kind) return true;
  return (node.children ?? []).some(child => hasKind(child, kind));
}

function hasAddon(node) {
  if (!node) return false;
  if (node.slot === 'leadingText' || node.slot === 'trailingText') return true;
  return (node.children ?? []).some(hasAddon);
}

function collectSlots(node, ir, found) {
  if ((node.kind === 'text' || node.kind === 'slot') && node.slot && !isNodeSlot(ir, node.slot) && !found.includes(node.slot)) {
    const prop = ir.props?.[node.slot];
    if (!prop || prop.type === 'node') found.push(node.slot);
  }
  for (const child of node.children ?? []) collectSlots(child, ir, found);
}

function usedStates(ir) {
  const names = new Set();
  for (const combination of ir.combinations) {
    if (combination.state === 'default') continue;
    for (const atom of combination.state.split('+')) names.add(atom);
  }
  return names;
}

function atomCondition(atom, ir) {
  if (atom === 'invalid' && ir.behavior?.step && ir.stepRole === 'group' && hasKind(ir.structure?.root, 'field')) {
    return 'effectiveInvalid';
  }
  if (STATE_CONDITIONS[atom]) return STATE_CONDITIONS[atom];
  const name = camel(atom);
  if (ir.props?.[name]?.type !== 'boolean') {
    throw unsupported(`${ir.name}: state ${atom} needs a boolean prop named ${name}.`);
  }
  return name;
}

function stateRank(state) {
  const atoms = state.split('+');
  const weight = Math.min(...atoms.map(atom => STATE_WEIGHT[atom] ?? 4));
  const tier = atoms.includes('disabled') ? 0 : atoms.includes('invalid') ? 1 : 2;
  return [tier, -atoms.length, weight, state];
}

function compareStates(left, right) {
  const a = stateRank(left);
  const b = stateRank(right);
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || (a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : 0);
}

function propertyType(property) {
  return PROPERTIES[property];
}

function groupType(model, group) {
  if (group.types.size > 1) {
    throw new Error(`${model.ir.name}: ${group.part}.${group.property} mixes token types ${[...group.types].join(', ')}.`);
  }
  const [declared] = group.types;
  if (declared) {
    if (!SWIFT_TYPES[declared]) throw new Error(`${model.ir.name}: token type ${declared} has no Swift type.`);
    return SWIFT_TYPES[declared];
  }
  return propertyType(group.property);
}

function buildGroups(ir) {
  const order = partOrder(ir.structure.root);
  const groups = new Map();
  for (const combination of ir.combinations) {
    const selection = {};
    for (const key of Object.keys(combination)) {
      if (key !== 'state' && key !== 'bindings') selection[key] = combination[key];
    }
    for (const binding of combination.bindings) {
      if (binding.part === 'hitArea') continue;
      if (runtimeOwned(ir, binding, 'swift')) continue;
      if (!propertyType(binding.property)) {
        throw unsupported(`${ir.name}: binding property ${binding.property} is not supported by the Swift emitter yet.`);
      }
      const key = `${binding.part}\u0000${binding.property}`;
      if (!groups.has(key)) groups.set(key, { part: binding.part, property: binding.property, entries: new Map(), types: new Set() });
      if (binding.type) groups.get(key).types.add(binding.type);
      groups.get(key).entries.set(JSON.stringify([selection, combination.state]), codeFor(binding, selection, ir));
    }
  }
  return [...groups.values()].sort((left, right) => {
    const a = order.indexOf(left.part);
    const b = order.indexOf(right.part);
    const rankA = a < 0 ? order.length : a;
    const rankB = b < 0 ? order.length : b;
    return rankA - rankB || (left.part < right.part ? -1 : left.part > right.part ? 1 : 0) || (left.property < right.property ? -1 : 1);
  });
}

function partOrder(root) {
  const order = [];
  const visit = (node, isRoot) => {
    const isSlidingWrapper = isRoot && !node.part && node.axis === 'overlay' && node.children?.[0]?.slides;
  const part = node.part ?? (isRoot && !isSlidingWrapper ? 'root' : undefined);
    if (part && !order.includes(part)) order.push(part);
    for (const child of node.children ?? []) visit(child, false);
  };
  visit(root, true);
  if (root.part && !order.includes('root')) order.push('root');
  return order;
}

function codeFor(binding, selection, ir) {
  if (binding.expr) {
    const props = {};
    for (const [key, value] of Object.entries(selection)) props[key] = String(value);
    try {
      return emitExpression(binding.expr, { platform: 'swift', tokens: ANY_TOKEN, props });
    } catch (cause) {
      throw new Error(`${ir.name}: expression "${binding.expr}" cannot be emitted: ${cause.message}`);
    }
  }
  return tokenReference(binding.token, { platform: 'swift' });
}

function validateGroups(model) {
  const states = new Set(model.ir.combinations.map(combination => combination.state));
  for (const state of states) {
    if (state === 'default') continue;
    for (const atom of state.split('+')) atomCondition(atom, model.ir);
  }
}

function varName(part, property) {
  return `${camel(part)}${pascal(property)}`;
}

function selectionAxes(model, group) {
  return model.axes.filter(axis => {
    const values = new Set();
    for (const key of group.entries.keys()) values.add(JSON.parse(key)[0][axis]);
    return values.size > 1;
  });
}

function buildTree(entries, axes, order) {
  if (axes.length === 0) return stateNode(entries);
  const [axis, ...rest] = axes;
  const values = [...new Set(entries.map(entry => entry.selection[axis]))].sort((left, right) => order(axis, left) - order(axis, right));
  const children = values.map(value => ({ value, node: buildTree(entries.filter(entry => entry.selection[axis] === value), rest, order) }));
  const same = children.every(child => JSON.stringify(child.node) === JSON.stringify(children[0].node));
  return same ? children[0].node : { kind: 'switch', axis, cases: children };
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
    if (otherAtoms.every(atom => atoms.includes(atom)) && otherCode !== code) return true;
  }
  return false;
}

function stateNode(entries) {
  const byState = new Map(entries.map(entry => [entry.state, entry.code]));
  const base = byState.has('default') ? byState.get('default') : entries[0]?.code;
  const branches = [...byState.keys()].filter(state => state !== 'default' && (byState.get(state) !== base || stateCovers(state, byState))).sort(compareStates)
    .map(state => ({ state, code: byState.get(state) }));
  if (branches.length === 0) return { kind: 'leaf', code: base ?? null };
  return { kind: 'states', branches, base: base ?? null };
}

function groupTree(model, group) {
  const present = [...group.entries.entries()].map(([key, code]) => {
    const [selection, state] = JSON.parse(key);
    return { selection, state, code };
  });
  const seen = new Set(present.map(entry => JSON.stringify([entry.selection, entry.state])));
  const everyCombination = model.ir.combinations.map(combination => {
    const selection = {};
    for (const key of Object.keys(combination)) if (key !== 'state' && key !== 'bindings') selection[key] = combination[key];
    return { selection, state: combination.state };
  });
  const entries = [...present];
  for (const combination of everyCombination) {
    if (!seen.has(JSON.stringify([combination.selection, combination.state]))) entries.push({ ...combination, code: null });
  }
  const axes = selectionAxes(model, { entries: new Map(entries.map(entry => [JSON.stringify([entry.selection, entry.state]), entry.code])) });
  const order = (axis, value) => {
    const index = model.ir.props?.[axis]?.values?.indexOf(value) ?? -1;
    return index < 0 ? Number.MAX_SAFE_INTEGER : index;
  };
  return buildTree(entries, axes, order);
}

function caseLabel(model, axis, value) {
  const prop = model.ir.props?.[axis];
  if (prop?.type === 'boolean') return value === 'true' || value === true ? 'true' : 'false';
  return `.${swiftEnumCase(value)}`;
}

function emitTree(writer, model, tree) {
  if (tree.kind === 'leaf') {
    writer.line(`return ${tree.code ?? 'nil'}`);
    return;
  }
  if (tree.kind === 'states') {
    for (const branch of tree.branches) {
      const condition = branch.state.split('+').map(atom => atomCondition(atom, model.ir)).join(' && ');
      writer.marker('state', branch.state);
      writer.block(`if ${condition} {`, () => writer.line(`return ${branch.code ?? 'nil'}`));
    }
    writer.marker('state', 'default');
    writer.line(`return ${tree.base ?? 'nil'}`);
    return;
  }
  writer.line(`switch ${tree.axis} {`);
  for (const branch of tree.cases) {
    writer.marker(tree.axis, String(branch.value));
    writer.line(`case ${caseLabel(model, tree.axis, branch.value)}:`);
    writer.indent(() => emitTree(writer, model, branch.node));
  }
  writer.line('}');
}

function enumTypeName(model, name) {
  if (name === 'keyboard') return 'WerewolfKeyboard';
  if (name === 'contentType') return 'WerewolfContentType';
  if (name === 'returnKey') return 'WerewolfReturnKey';
  if (model.present?.layer === 'popover' && name === 'side') return 'WerewolfOverlaySide';
  if (model.present?.layer === 'popover' && name === 'align') return 'WerewolfOverlayAlign';
  const inherited = (model.ir.selectRole === 'item' && (model.ir.selectInherited ?? []).includes(name))
    || ((model.ir.itemsRole === 'item' || model.ir.staticRole === 'item') && (model.ir.itemsInherited ?? []).includes(name));
  const owner = model.enumType ?? (inherited ? publicType(model.ir.selectBase ?? model.ir.itemsBase) : model.typeName);
  return `${owner}${pascal(name)}`;
}

function emitEnums(writer, model) {
  for (const [name, prop] of model.props) {
    if (prop.type !== 'enum') continue;
    if (enumTypeName(model, name).startsWith('WerewolfOverlay')) continue;
    if (model.ir.staticRole === 'item' && (model.ir.itemsInherited ?? []).includes(name)) continue;
    writer.block(`public enum ${enumTypeName(model, name)} {`, () => {
      for (const value of prop.values ?? []) {
        const caseName = swiftEnumCase(value);
        writer.line(`case ${SWIFT_KEYWORDS.has(caseName) ? `\`${caseName}\`` : caseName}`);
      }
      if (joinsButtonGroup(model) && (name === 'size' || name === 'variant')) {
        const groupType = name === 'size' ? 'WerewolfGroupButtonSize' : 'WerewolfGroupButtonVariant';
        const cases = name === 'size' ? ['sm', 'md', 'lg', 'xl'] : ['secondary', 'solid', 'soft', 'ghost', 'destructive', 'destructiveSoft'];
        writer.blank();
        writer.block(`fileprivate static func fromGroup(_ value: ${groupType}) -> Self {`, () => {
          writer.line('switch value {');
          for (const value of cases) {
            writer.line(`case .${value}: return .${value}`);
          }
          writer.line('}');
        });
      }
    });
    writer.blank();
  }
}

function paramType(type, model) {
  if (type === 'boolean') return 'Bool';
  if (type === 'string') return 'String';
  if (type === 'number') return 'Double';
  const prop = model.ir.props?.[type];
  if (prop?.type === 'enum') return enumTypeName(model, type);
  throw new Error(`${model.ir.name}: unknown parameter type ${type}.`);
}

function storedMembers(model) {
  const members = [];
  for (const [name, prop] of model.props) {
    if (name === 'onPress') continue;
    if (prop.type === 'enum') {
      members.push({ name, type: enumTypeName(model, name), default: `.${swiftEnumCase(String(prop.default ?? prop.values[0]))}`, state: true });
    } else if (prop.type === 'boolean') {
      members.push({ name, type: 'Bool', default: prop.default === true ? 'true' : 'false', state: true });
    } else if (prop.type === 'string') {
      const stringKey = prop.required === true ? null : stringKeyFor(String(prop.default ?? ''));
      if (stringKey) {
        members.push({ name, type: 'String', initType: 'String?', default: 'nil', stringKey, state: true, required: false });
      } else {
        members.push({ name, type: 'String', default: `"${String(prop.default ?? '')}"`, state: true, required: prop.required === true });
      }
    } else if (prop.type === 'number') {
      const stepField = Boolean(model.step && model.field);
      if (model.progress?.value === name) members.push({ name, type: 'Double?', default: 'nil', state: true });
      else if (model.step?.max === name) members.push({ name, type: 'Double?', default: 'nil', state: stepField });
      else if (model.step?.min === name && prop.default === undefined) members.push({ name, type: 'Double?', default: 'nil', state: stepField });
      else if (model.step) members.push({ name, type: 'Double', default: String(prop.default ?? 0), state: stepField });
      else members.push({ name, type: 'Double', default: String(prop.default ?? 0), state: (name === 'rows' && model.multilineField) || model.progress?.max === name });
    } else if (prop.type === 'node') {
      members.push({ name, type: 'AnyView?', initType: model.field ? '(any View)?' : 'AnyView?', default: 'nil', state: true, erase: model.field });
    } else if (prop.type === 'function') {
      const params = (prop.params ?? []).map(param => paramType(param.type, model));
      const empty = params.map(() => '_').join(', ');
      members.push({ name, type: `(${params.join(', ')}) -> Void`, default: params.length ? `{ ${empty} in }` : '{}', escaping: true, state: true });
    }
  }
  for (const slot of Object.keys(model.ir.slots ?? {}).sort()) {
    if (isOptionalSlot(model.ir, slot) && !model.ir.props?.[slot] && model.usedSlots.has(slot)) {
      members.push({ name: slot, type: 'AnyView?', default: 'nil', state: true });
    }
  }
  return members;
}

function hasInitialFocus(node) {
  if (!node) return false;
  if (node.initialFocus === true) return true;
  return (node.children ?? []).some(hasInitialFocus);
}

function hasMultiline(node) {
  if (!node) return false;
  if (node.kind === 'field' && node.multiline === true) return true;
  return (node.children ?? []).some(hasMultiline);
}

function presentSkips(model) {
  if (!model.present) return [];
  return [model.present.prop, model.present.fallback, model.present.event].filter(Boolean);
}

const DETENT_SIZES = ['sm', 'md', 'lg', 'full'];

function detentValues(model) {
  if (model.present.layer !== 'sheet' || model.ir.props?.size?.type !== 'enum') return null;
  const values = model.ir.props.size.values.map(String);
  const unknown = values.filter(value => !DETENT_SIZES.includes(value));
  if (unknown.length) throw unsupported(`${model.ir.name}: size ${unknown.join(', ')} has no WerewolfDetent.`);
  return values;
}

function hasHandleLabel(model) {
  return model.present?.layer === 'sheet' && model.ir.props?.handleLabel?.type === 'string';
}

function hasShowCloseButton(model) {
  return model.present?.layer === 'sheet' && model.ir.props?.showCloseButton?.type === 'boolean';
}

function emitMenu(ir, version) {
  const typeName = publicType(ir.name);
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  writer.block(`public struct ${typeName}<TriggerContent: View>: View {`, () => {
    writer.line('private let sections: [WerewolfMenuSection]');
    writer.line('private let isPresented: Binding<Bool>?');
    writer.line('private let side: WerewolfOverlaySide');
    writer.line('private let align: WerewolfOverlayAlign');
    writer.line('private let trigger: TriggerContent');
    writer.blank();
    writer.block('public init(', () => {
      writer.line('sections: [WerewolfMenuSection],');
      writer.line('isPresented: Binding<Bool>? = nil,');
      writer.line('side: WerewolfOverlaySide = .bottom,');
      writer.line('align: WerewolfOverlayAlign = .start,');
      writer.line('@ViewBuilder trigger: () -> TriggerContent');
    }, ') {');
    writer.indent(() => {
      writer.line('self.sections = sections');
      writer.line('self.isPresented = isPresented');
      writer.line('self.side = side');
      writer.line('self.align = align');
      writer.line('self.trigger = trigger()');
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.block('WerewolfMenuTrigger(', () => {
        writer.line('sections: sections,');
        writer.line('isPresented: isPresented,');
        writer.line('side: side,');
        writer.line('align: align');
      }, ') {');
      writer.indent(() => {
        writer.line('trigger');
      });
      writer.line('}');
    });
  });
  return { path: `${typeName}.swift`, content: writer.toString() };
}

function emitContextMenu(ir, version) {
  const writer = new SwiftWriter();
  const typeName = publicType(ir.name);
  writer.line(`// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  writer.block(`public struct ${typeName}<ContentContent: View>: View {`, () => {
    writer.line(`private let sections: ${nativeObjectType('sections', 'swift')}`);
    writer.line('private let disabled: Bool');
    writer.line('private let onOpenChange: ((Bool) -> Void)?');
    writer.line('private let content: ContentContent');
    writer.blank();
    writer.block(`public init(sections: ${nativeObjectType('sections', 'swift')}, disabled: Bool = false, onOpenChange: ((Bool) -> Void)? = nil, @ViewBuilder content: () -> ContentContent) {`, () => {
      writer.line('self.sections = sections');
      writer.line('self.disabled = disabled');
      writer.line('self.onOpenChange = onOpenChange');
      writer.line('self.content = content()');
    });
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line('content');
      writer.indent(() => {
        writer.line('.werewolfContextMenu(sections: sections, disabled: disabled, onOpenChange: onOpenChange)');
      });
    });
  });
  return { path: `${typeName}.swift`, content: writer.toString() };
}

function emitPresentView(writer, model) {
  const present = model.present;
  const isPopover = present.layer === 'popover';
  const skip = new Set(presentSkips(model));
  const members = storedMembers(model).filter(member => !skip.has(member.name));
  const ownsTitle = isPopover || members.some(member => member.name === 'title');
  const detents = detentValues(model);
  const viewSlots = isPopover ? ['trigger', ...model.slots] : model.slots;
  const generics = viewSlots.map(slot => `${pascal(slot)}Content: View`);
  const header = generics.length ? `public struct ${model.typeName}<${generics.join(', ')}>: View {` : `public struct ${model.typeName}: View {`;
  const needsStrings = members.some(member => member.stringKey);
  writer.block(header, () => {
    if (needsStrings) writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.line('private let isPresented: Binding<Bool>');
    if (!ownsTitle) writer.line('private let title: String');
    for (const member of members) writer.line(`private let ${member.name}: ${memberStoredType(member)}`);
    for (const slot of viewSlots) writer.line(`private let ${slot}: ${pascal(slot)}Content`);
    writer.blank();
    emitInit(writer, model, members, {
      first: isPopover ? [['isPresented', 'Binding<Bool>']] : [['isPresented', 'Binding<Bool>'], ['title', 'String']],
      skip: [],
      implied: {},
      assign: ownsTitle ? ['isPresented'] : ['isPresented', 'title'],
      slots: viewSlots,
    });
    writer.blank();
    if (detents) {
      writer.block('private var detent: WerewolfDetent {', () => {
        writer.line('switch size {');
        for (const value of detents) writer.line(`case .${swiftEnumCase(value)}: return .${swiftEnumCase(value)}`);
        writer.line('}');
      });
      writer.blank();
    }
    writer.block('public var body: some View {', () => {
      if (isPopover) {
        writer.line('trigger');
        writer.indent(() => {
          writer.block('.werewolfPopover(isPresented, modal: modal, side: side, align: align) {', () => {
            writer.line(`${model.typeName}Rendering(${renderingArguments(model, members).join(', ')})`);
          }, '}');
        });
      } else {
        const options = [];
        if (detents) options.push('detent: detent');
        options.push(`dismissOnScrim: ${present.dismissOnScrim}`);
        if (present.swipe) options.push(`swipeToDismiss: ${present.swipe}`);
        const layer = present.layer === 'dialog' ? '.dialog' : '.sheet';
        writer.line('Color.clear');
        writer.indent(() => {
          writer.line('.frame(width: 0, height: 0)');
          writer.line('.allowsHitTesting(false)');
          writer.line('.accessibilityHidden(true)');
          writer.block(`.werewolfPresent(isPresented, layer: ${layer}, title: title, ${options.join(', ')}) {`, () => {
            writer.line(`${model.typeName}Rendering(${renderingArguments(model, members).join(', ')})`);
          }, '}');
        });
      }
    });
  });
  writer.blank();
}

function isButtonGroupInheritedMember(model, member) {
  return joinsButtonGroup(model) && (member.name === 'size' || member.name === 'variant');
}

function buttonGroupResolvedMemberExpr(model, member) {
  if (!isButtonGroupInheritedMember(model, member)) return memberResolvedExpr(member);
  const type = enumTypeName(model, member.name);
  const groupField = member.name === 'size' ? 'size' : 'variant';
  return `${member.name} ?? buttonGroup.map { ${type}.fromGroup($0.${groupField}) } ?? ${member.default}`;
}

function emitView(writer, model) {
  const members = storedMembers(model);
  const generics = model.slots.map(slot => `${pascal(slot)}Content: View`);
  const access = model.ir.stepRole === 'button' || model.ir.pickerRole ? 'private' : 'public';
  const header = generics.length ? `${access} struct ${model.typeName}<${generics.join(', ')}>: View {` : `${access} struct ${model.typeName}: View {`;
  const hasExternalFocus = externalFocus(model);
  const needsStrings = members.some(member => member.stringKey);
  writer.block(header, () => {
    if (joinsButtonGroup(model)) writer.line('@Environment(\\.werewolfButtonGroup) private var buttonGroup');
    if (needsStrings) writer.line('@Environment(\\.werewolfStrings) private var strings');
    if (hasExternalFocus) writer.line('@FocusState private var isFocused: Bool');
    for (const member of members) {
      const storedType = isButtonGroupInheritedMember(model, member) ? `${member.type}?` : memberStoredType(member);
      writer.line(`private let ${member.name}: ${storedType}`);
    }
    if (model.pressable) writer.line(`private let ${swiftProp('onPress')}: () -> Void`);
    for (const slot of model.slots) writer.line(`private let ${slot}: ${pascal(slot)}Content`);
    writer.blank();
    const labelledSkip = model.circle ? ['iconOnly', 'accessibilityLabel', 'shape'] : ['iconOnly', 'accessibilityLabel'];
    const labelledImplied = model.circle ? { iconOnly: 'false', accessibilityLabel: '""', shape: '.default' } : { iconOnly: 'false', accessibilityLabel: '""' };
    const markSkip = model.mark ? [model.mark.label, model.mark.ring].filter(Boolean) : [];
    const markImplied = model.mark ? { [model.mark.label]: '""', ...(model.mark.ring ? { [model.mark.ring]: 'false' } : {}) } : {};
    const forms = model.iconOnlyInit
      ? [
        { first: [['iconOnly', 'Bool'], ['accessibilityLabel', 'String']], skip: [], implied: {} },
        { first: [], skip: labelledSkip, implied: labelledImplied },
      ]
      : [{ first: [], skip: markSkip, implied: markImplied }];
    if (members.some(member => member.erase)) {
      writer.block('public struct WerewolfAbsentSlot: View {', () => {
        writer.line('public var body: some View { EmptyView() }');
      });
      writer.blank();
    }
    forms.forEach((form, index) => {
      if (index > 0) writer.blank();
      emitInit(writer, model, members, form);
    });
    writer.blank();
    writer.block('public var body: some View {', () => {
      const args = renderingArguments(model, members);
      if (model.pressable) {
        const action = model.busy ? `${model.busy} ? {} : ${swiftProp('onPress')}` : swiftProp('onPress');
        writer.block(`Button(action: ${action}) {`, () => {
          writer.line(model.slots[0] ?? 'EmptyView()');
        });
        const styleArgs = members.filter(member => member.state).map(member => `${member.name}: ${buttonGroupResolvedMemberExpr(model, member)}`);
        if (hasExternalFocus) styleArgs.push('isFocused: isFocused');
        writer.line(`.buttonStyle(${model.typeName}ButtonStyle(${styleArgs.join(', ')}))`);
        if (hasExternalFocus) writer.line('.focused($isFocused)');
      } else {
        writer.line(`${model.typeName}Rendering(${args.join(', ')})`);
      }
    });
  });
  writer.blank();
  if (model.mark) emitMarkInit(writer, model, members);
}

// The dot-only form: no label slot, so the label generic is EmptyView, and the name is required.
function emitMarkInit(writer, model, members) {
  const { mark } = model;
  const markParts = new Set([mark.part, mark.ringPart].filter(Boolean));
  const shown = whenName(markNode(model)?.when);
  const styling = new Set(model.groups.filter(group => markParts.has(group.part)).flatMap(group => changingAxes(model, group)));
  const params = [`${mark.label}: String`];
  if (mark.ring) params.push(`${mark.ring}: Bool = false`);
  for (const member of members) {
    if (styling.has(member.name) && member.name !== mark.ring) params.push(`${member.name}: ${member.type} = ${member.default}`);
  }
  const passed = new Set(params.map(param => param.slice(0, param.indexOf(':'))));
  writer.block(`extension ${model.typeName} where ${pascal(model.slots[0])}Content == EmptyView {`, () => {
    writer.block('public init(', () => {
      params.forEach((param, index) => writer.line(`${param}${index < params.length - 1 ? ',' : ''}`));
    }, ') {');
    writer.indent(() => {
      for (const member of members) {
        const source = passed.has(member.name) ? member.name : member.name === shown ? 'true' : member.default;
        writer.line(`self.${member.name} = ${source}`);
      }
      for (const slot of model.slots) writer.line(`self.${slot} = EmptyView()`);
    });
    writer.line('}');
  });
  writer.blank();
}

// The axes whose value changes the group's token, not only the keys it is stored under.
function changingAxes(model, group) {
  return model.axes.filter(axis => {
    const byValue = new Map();
    for (const [key, code] of group.entries) {
      const value = JSON.parse(key)[0][axis];
      byValue.set(value, [...(byValue.get(value) ?? []), JSON.stringify(code)].sort());
    }
    const shapes = [...byValue.values()].map(codes => JSON.stringify([...new Set(codes)]));
    return new Set(shapes).size > 1;
  });
}

function markNode(model) {
  const visit = (node) => {
    if (!node) return null;
    if (node.part === model.mark.part) return node;
    for (const child of node.children ?? []) {
      const found = visit(child);
      if (found) return found;
    }
    return null;
  };
  return visit(model.ir.structure.root);
}

function emitMarkBody(writer, model) {
  const { mark } = model;
  const part = mark.part;
  const shape = markNode(model)?.shape === 'circle' ? 'Circle()' : `${camel(part)}Shape`;
  writer.line(shape);
  writer.indent(() => {
    writer.line(`.fill(${value(part, 'background-color')} ?? .clear)`);
    if (has(model, part, 'width')) writer.line(`.applying(${value(part, 'width')}) { $0.frame(width: $1) }`);
    if (has(model, part, 'height')) writer.line(`.applying(${value(part, 'height')}) { $0.frame(height: $1) }`);
    if (has(model, part, 'box-shadow')) writer.line(`.applyingShadows(${value(part, 'box-shadow')})`);
    if (mark.ring) {
      const ring = mark.ringPart;
      if (has(model, ring, 'padding')) writer.line(`.applying(${mark.ring} ? ${value(ring, 'padding')} : nil) { $0.padding($1) }`);
      writer.line(`.background(${camel(ring)}Shape.fill((${mark.ring} ? ${value(ring, 'background-color')} : nil) ?? .clear))`);
    }
    writer.line('.accessibilityElement()');
    writer.line(`.accessibilityLabel(${mark.label})`);
    writer.line(`.accessibilityHidden(${mark.label}.isEmpty)`);
    writer.line('.accessibilityAddTraits(.isImage)');
  });
}

const INIT_FIRST = ['value', 'onValueChange', 'placeholder', 'keyboard', 'leadingIcon', 'clearable', 'secure', 'showPasswordToggle'];

function initMembers(members) {
  if (members.some(member => member.required)) return [...members.filter(member => member.required), ...initMembers(members.filter(member => !member.required))];
  if (!members.some(member => member.name === 'value')) return members;
  return [...members].sort((left, right) => {
    const rank = (name) => {
      const index = INIT_FIRST.indexOf(name);
      return index < 0 ? INIT_FIRST.length : index;
    };
    const delta = rank(left.name) - rank(right.name);
    if (delta !== 0) return delta;
    return left.name < right.name ? -1 : 1;
  });
}

function emitInit(writer, model, members, form) {
  const required = new Set(form.first.map(([name]) => name));
  const erased = members.filter(member => member.erase);
  const header = erased.length ? `public init<${erased.map(member => `${pascal(member.name)}Slot: View`).join(', ')}>(` : 'public init(';
  writer.block(header, () => {
    const params = form.first.map(([name, type]) => `${name}: ${type}`);
    for (const member of initMembers(members)) {
      if (required.has(member.name) || form.skip.includes(member.name)) continue;
      if (member.erase) params.push(`${member.name}: ${pascal(member.name)}Slot? = nil as WerewolfAbsentSlot?`);
      else if (member.required) params.push(`${member.name}: ${member.type}`);
      else if (isButtonGroupInheritedMember(model, member)) params.push(`${member.name}: ${member.type}? = nil`);
      else params.push(`${member.name}: ${member.escaping ? '@escaping ' : ''}${member.initType ?? member.type} = ${member.default}`);
    }
    if (model.pressable) params.push(`${swiftProp('onPress')}: @escaping () -> Void`);
    for (const slot of form.slots ?? model.slots) params.push(`@ViewBuilder ${slot}: () -> ${pascal(slot)}Content`);
    params.forEach((param, index) => writer.line(`${param}${index < params.length - 1 ? ',' : ''}`));
  }, ') {');
  writer.indent(() => {
    for (const name of form.assign ?? []) writer.line(`self.${name} = ${name}`);
    for (const member of members) {
      const source = form.implied[member.name] ?? member.name;
      writer.line(member.erase ? `self.${member.name} = ${source}.map { AnyView($0) }` : `self.${member.name} = ${source}`);
    }
    if (model.pressable) writer.line(`self.${swiftProp('onPress')} = ${swiftProp('onPress')}`);
    for (const slot of form.slots ?? model.slots) writer.line(`self.${slot} = ${slot}()`);
  });
  writer.line('}');
}

function renderingArguments(model, members) {
  const args = members.filter(member => member.state).map(member => `${member.name}: ${memberResolvedExpr(member)}`);
  args.push('isPressed: false');
  for (const slot of model.slots) args.push(`${slot}: ${slot}`);
  return args;
}

function emitButtonStyle(writer, model) {
  const members = storedMembers(model).filter(member => member.state);
  const hasExternalFocus = externalFocus(model);
  writer.block(`private struct ${model.typeName}ButtonStyle: ButtonStyle {`, () => {
    for (const member of members) writer.line(`let ${member.name}: ${member.type}`);
    if (hasExternalFocus) writer.line('let isFocused: Bool');
    writer.blank();
    writer.block('func makeBody(configuration: Configuration) -> some View {', () => {
      const args = members.map(member => `${member.name}: ${member.name}`);
      if (hasExternalFocus) args.push('isFocused: isFocused');
      if (model.ir.itemsRole === 'item') args.push('isInteractive: true');
      args.push('isPressed: configuration.isPressed');
      if (model.slots.length > 0) {
        const [first, ...others] = model.slots;
        args.push(`${first}: configuration.label`);
        for (const slot of others) args.push(`${slot}: ${slot}`);
      }
      writer.line(`${model.typeName}Rendering(${args.join(', ')})`);
      if (model.ir.itemsRole === 'item') writer.indent(() => writer.line('.werewolfHitArea()'));
    });
  });
  writer.blank();
}

function renderingMembers(model) {
  const skip = new Set([...(model.step ? [model.step.prop, model.step.fallback, model.step.event] : []), ...presentSkips(model), model.toggle?.event, model.toggle?.fallback, ...(model.toggle && toggleAlias(model) ? [model.toggle.prop] : []), ...selectSkips(model), ...(model.ir.itemsSkip ?? [])].filter(Boolean));
  return storedMembers(model).filter(member => member.state && !skip.has(member.name));
}

function emitRendering(writer, model) {
  const members = renderingMembers(model);
  const generics = model.slots.map(slot => `${pascal(slot)}Content: View`);
  const header = generics.length ? `private struct ${model.typeName}Rendering<${generics.join(', ')}>: View {` : `private struct ${model.typeName}Rendering: View {`;
  const flags = renderingFlags(model);
  writer.block(header, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    for (const flag of flags.environment) writer.line(flag);
    for (const flag of flags.state) writer.line(flag);
    if (flags.motion) writer.line('private let motion = WerewolfMotion()');
    writer.blank();
    for (const member of members) writer.line(`let ${member.name}: ${member.type}`);
    if (externalFocus(model)) writer.line('let isFocused: Bool');
    if (model.ir.itemsRole === 'item') writer.line('let isInteractive: Bool');
    if (model.toggle) {
      writer.line('let onToggle: () -> Void');
      if (slidesMark(model)) writer.line('let markNamespace: Namespace.ID?');
      if (model.baselineMarkOffset) writer.line('let markOffsetY: CGFloat');
    } else if (model.step) {
      writer.line(`let current: ${model.step.nullable ? 'Double?' : 'Double'}`);
      writer.line('let atMin: Bool');
      writer.line('let atMax: Bool');
      writer.line('let onStep: (Double) -> Void');
      if (model.field) writer.line(`let onCommitValue: (${model.step.nullable ? 'Double?' : 'Double'}) -> Void`);
    } else writer.line('let isPressed: Bool');
    for (const slot of model.slots) writer.line(`let ${slot}: ${pascal(slot)}Content`);
    writer.blank();
    if (model.mark) {
      writer.block('var body: some View {', () => {
        writer.block(`if ${pascal(model.slots[0])}Content.self == EmptyView.self {`, () => emitMarkBody(writer, model), '} else {');
        writer.indent(() => emitNode(writer, model, model.ir.structure.root, true));
        writer.line('}');
      });
    } else if (model.ir.name === 'button') {
      model.splitButtonRoot = { capture: true };
      const sink = new SwiftWriter();
      emitNode(sink, model, model.ir.structure.root, true);
      const stackLines = sink.toString().trimEnd().split('\n');
      const { headModifiers, midModifiers, tailModifiers } = model.splitButtonRoot;
      model.splitButtonRoot = null;
      writer.block('var body: some View {', () => {
        writer.line('buttonSurface');
        writer.indent(() => {
          for (const modifier of tailModifiers) writer.line(modifier);
        });
      });
      writer.blank();
      writer.line('@ViewBuilder');
      writer.block('private var buttonSurface: some View {', () => {
        writer.line('buttonSizedContent');
        writer.indent(() => {
          for (const modifier of midModifiers) writer.line(modifier);
        });
      });
      writer.blank();
      writer.line('@ViewBuilder');
      writer.block('private var buttonSizedContent: some View {', () => {
        writer.line('buttonContentRow');
        writer.indent(() => {
          for (const modifier of headModifiers) writer.line(modifier);
        });
      });
      writer.blank();
      writer.line('@ViewBuilder');
      writer.block('private var buttonContentRow: some View {', () => {
        for (const line of stackLines) writer.line(line);
      });
    } else writer.block('var body: some View {', () => emitNode(writer, model, model.ir.structure.root, true));
    emitStateKey(writer, model, flags);
    if (model.ir.name === 'button') {
      writer.blank();
      writer.line('@ViewBuilder');
      writer.block('private var overlayLoadingSpinner: some View {', () => {
        writer.block('if loading && (iconOnly || (leadingIcon == nil && loadingText.isEmpty)) {', () => {
          writer.line('WerewolfSpinnerArc(size: iconWidth ?? 0)');
          writer.indent(() => {
            writer.line('.foregroundStyle(rootColor ?? .clear)');
            writer.line('.accessibilityHidden(true)');
          });
        });
      });
    }
    emitGroups(writer, model);
    if (model.progress) emitProgressAccessors(writer, model);
    if (model.step) emitStepAccessors(writer, model);
    if (model.ir.structure?.root?.aspectRatio) emitAspectRatioAccessor(writer, model, model.ir.structure.root.aspectRatio);
    emitShapes(writer, model);
    if (model.segment) emitSegments(writer, model);
    if (model.textField) emitTextField(writer, model);
    if (model.field) emitFieldAccessors(writer, model);
    if (model.clear || model.reveal) emitGlyph(writer, model);
  });
  writer.blank();
}

function renderingFlags(model) {
  const states = model.states;
  const environment = [];
  const state = [];
  const motion = model.groups.some(group => model.emitted.has(group.part) && (group.property === 'transition-duration' || group.property === 'transition-timing-function'));
  if (joinsButtonGroup(model)) environment.push('@Environment(\\.werewolfButtonGroup) private var buttonGroup');
  if (model.ir.name === 'avatar') environment.push('@Environment(\\.werewolfAvatarOverride) private var avatarOverride');
  if (states.has('disabled')) environment.push('@Environment(\\.isEnabled) private var isEnabled');
  if (model.ir.itemsRole) environment.push('@Environment(\\.werewolfInLayer) private var inLayer');
  if (model.ir.itemsRole === 'item') environment.push('@Environment(\\.werewolfRowClipped) private var rowClipped');
  if (model.ir.itemsRole === 'item') environment.push('@Environment(\\.werewolfLargeText) private var largeText');
  if (model.toggle && states.has('pressed')) state.push('@State private var isPressed = false');
  if (model.reveal) state.push('@State private var passwordShown = false');
  if (model.step && model.field) {
    state.push('@State private var draftText = ""');
    state.push('@State private var parseInvalid = false');
    state.push('@State private var rangeInvalid = false');
  }
  if (states.has('hover')) state.push('@State private var isHovered = false');
  if (states.has('focus-visible') && !externalFocus(model)) state.push('@FocusState private var isFocused: Bool');
  if (hasInitialFocus(model.ir.structure?.root)) state.push('@AccessibilityFocusState private var initialFocus: Bool');
  if (model.clear || model.reveal || model.icons) environment.push('@Environment(\\.werewolfIcons) private var werewolfIcons');
  if (renderingNeedsStrings(model)) environment.push('@Environment(\\.werewolfStrings) private var strings');
  if (hasHandleLabel(model) || hasShowCloseButton(model)) environment.push('@Environment(\\.dismiss) private var dismiss');
  if (model.present?.layer === 'sheet') {
    state.push('@State private var headerHeight: CGFloat = 0');
    state.push('@State private var bodyHeight: CGFloat = 0');
    state.push('@State private var footerHeight: CGFloat = 0');
  }
  return { environment, state, motion };
}

function stateKeyMembers(model) {
  const keys = [];
  if (model.states.has('pressed')) keys.push('isPressed');
  if (model.states.has('hover')) keys.push('isHovered');
  if (model.states.has('focus-visible')) keys.push('isFocused');
  if (model.states.has('disabled')) keys.push('isEnabled');
  if (model.toggle) keys.push(model.toggleAtom);
  if (model.step && model.field && model.states.has('invalid')) keys.push('effectiveInvalid');
  if (model.ir.itemsRole === 'item' && model.states.has('selected')) keys.push('selected');
  for (const name of model.extraBooleans ?? []) {
    if (!keys.includes(name)) keys.push(name);
  }
  return keys;
}

function emitStateKey(writer, model, flags) {
  if (!flags.motion) return;
  writer.blank();
  const keys = stateKeyMembers(model);
  writer.block('private var stateKey: [Bool] {', () => writer.line(`[${keys.join(', ')}]`));
}

function emitGroups(writer, model) {
  for (const group of model.groups) {
    writer.blank();
    writer.block(`private var ${varName(group.part, group.property)}: ${groupType(model, group)}? {`, () => {
      writer.marker('property', `${group.part}.${group.property}`);
      emitTree(writer, model, groupTree(model, group));
    });
  }
}

function groupCodes(model, part, property) {
  const group = model.groups.find(candidate => candidate.part === part && candidate.property === property);
  return group ? [...group.entries.values()] : [];
}

function hasVerticalDivider(node, model) {
  if (!node) return false;
  if (node.kind === 'divider') {
    if (!model || !node.part) return true;
    return has(model, node.part, 'border-inline-start-width') || has(model, node.part, 'width');
  }
  return (node.children ?? []).some(child => hasVerticalDivider(child, model));
}

function dividerParts(ir) {
  const names = new Set();
  const visit = (node, isRoot) => {
    if (!node) return;
    const isSlidingWrapper = isRoot && !node.part && node.axis === 'overlay' && node.children?.[0]?.slides;
  const part = node.part ?? (isRoot && !isSlidingWrapper ? 'root' : undefined);
    if (node.kind === 'divider' && part) names.add(part);
    for (const child of node.children ?? []) visit(child, false);
  };
  visit(ir.structure?.root, true);
  return names;
}

function shapeParts(model) {
  const parts = new Map();
  const dividers = dividerParts(model.ir);
  for (const group of model.groups) {
    if (model.field && !model.step && group.part === 'root') continue;
    if (dividers.has(group.part) && !has(model, group.part, 'border-radius')) continue;
    if (['background-color', 'border-color', 'border-width', 'overlay', 'outline-color', 'ring-color'].includes(group.property)) {
      parts.set(group.part, true);
    }
  }
  return [...parts.keys()];
}

function emitShapes(writer, model) {
  for (const part of shapeParts(model)) {
    writer.blank();
    const codes = groupCodes(model, part, 'border-radius');
    const radius = value(part, 'border-radius');
    let body = codes.length === 0
      ? 'RoundedRectangle(cornerRadius: 0)'
      : codes.every(code => code === 't.radiusFull') ? 'Capsule()' : `WerewolfRoundedRectangle(cornerRadius: ${radius} ?? 0, theme: t)`;
    // A circle has the circular style at half the square's side, never the continuous corner of the theme.
    if (model.circle && part === 'root' && body.startsWith('WerewolfRoundedRectangle(cornerRadius: ') && has(model, part, 'height')) {
      const circleExpr = `isCircle ? WerewolfRoundedRectangle(cornerRadius: (${value(part, 'height')} ?? 0) / 2, style: .circular) : ${body}`;
      body = joinsButtonGroup(model)
        ? `(buttonGroup?.attached == true) ? WerewolfRoundedRectangle(cornerRadius: 0, style: .circular) : (${circleExpr})`
        : circleExpr;
    }
    writer.block(`private var ${camel(part)}Shape: some InsettableShape {`, () => writer.line(body));
    if (model.ir.itemsRole === 'item' && has(model, part, 'outline-color')) {
      writer.blank();
      writer.block(`private var ${camel(part)}FocusShape: some InsettableShape {`, () => writer.line('WerewolfRoundedRectangle(cornerRadius: t.radiusContainer, theme: t)'));
    }
  }
  if (model.circle) {
    writer.blank();
    const attachedGuard = joinsButtonGroup(model) ? ' && buttonGroup?.attached != true' : '';
    writer.block('private var isCircle: Bool {', () => writer.line(`iconOnly && shape == .circle${attachedGuard}`));
  }
}

// The gradient surface a part can take: surface-seat (a key or segment) or surface-picked (a row of a panel).
function seatOf(model, part) {
  const group = model.groups.find(candidate => candidate.part === part && candidate.property === 'background-color');
  const codes = group ? [...group.entries.values()] : [];
  if (codes.includes('t.colorBackgroundSeatTop')) return { top: 't.colorBackgroundSeatTop', flag: '' };
  if (codes.includes('t.colorBackgroundPickedTop')) return { top: 't.colorBackgroundPickedTop', flag: ', picked: true' };
  return null;
}

function paintsSeat(model, part) {
  return Boolean(seatOf(model, part));
}

function paintsGlass(model, part) {
  const group = model.groups.find(candidate => candidate.part === part && candidate.property === 'background-color');
  return Boolean(group) && [...group.entries.values()].includes('t.colorBackgroundMaterialChrome');
}

function stretchesChildren(node) {
  return node.kind === 'box' && node.axis === 'vertical' && node.align === 'stretch';
}

function has(model, part, property) {
  return model.groups.some(group => group.part === part && group.property === property);
}

function value(part, property) {
  return varName(part, property);
}

function fontRole(model, part) {
  return groupCodes(model, part, 'font-family').some(code => /Mono/.test(code)) ? '.mono' : '.sans';
}

function partModifiers(model, part, { isShape = false, textOnly = false, filled = false, fills = null } = {}) {
  const out = [];
  const apply = (property, body) => out.push(`.applying(${value(part, property)}) { ${body} }`);
  const avatarRoot = model.ir.name === 'avatar' && part === 'root';
  if (model.ir.itemsLeadingDivider && part === 'root') out.push(`.padding(.top, -(${value(model.ir.itemsLeadingDivider, 'border-top-width')} ?? 0))`);
  if (has(model, part, 'font-size')) {
    const weight = has(model, part, 'font-weight') ? `${value(part, 'font-weight')}.map(WerewolfFonts.weight(forToken:)) ?? .regular` : '.regular';
    const lineHeight = has(model, part, 'line-height') ? `, lineHeight: ${value(part, 'line-height')}` : '';
    const sizeExpr = avatarRoot ? `(avatarOverride?.fontSize ?? ${value(part, 'font-size')})` : value(part, 'font-size');
    out.push(`.applying(${sizeExpr}) { $0.werewolfFont(${fontRole(model, part)}, size: $1, weight: ${weight}${lineHeight}) }`);
  } else if ((model.ir.name === 'link' || model.ir.name === 'card' || model.ir.name === 'data-trend' || model.ir.name === 'list' || model.ir.name === 'timeline') && has(model, part, 'font-family')) {
    const weight = has(model, part, 'font-weight') ? `${value(part, 'font-weight')}.map(WerewolfFonts.weight(forToken:)) ?? .regular` : '.regular';
    out.push(`.werewolfFont(${fontRole(model, part)}, weight: ${weight})`);
  } else if (has(model, part, 'font-weight')) {
    apply('font-weight', `$0.werewolfFont(${fontRole(model, part)}, weight: WerewolfFonts.weight(forToken: $1))`);
  }
  if (has(model, part, 'color') && !(isShape && !has(model, part, 'background-color'))) apply('color', '$0.foregroundStyle($1)');
  if (model.ir.name === 'button' && part === 'labels') {
    out.push('.underline(variant == .link)');
  }
  if (model.ir.props?.iconOnly?.type === 'boolean' && (part === 'label' || part === 'labels')) {
    if (has(model, 'icon', 'color')) out.push(`.applying(iconOnly ? ${value('icon', 'color')} : nil) { $0.foregroundStyle($1) }`);
    if (has(model, 'icon', 'width')) {
      const iconH = has(model, 'icon', 'height') ? `${value('icon', 'height')} ?? $1` : '$1';
      out.push(`.applying(iconOnly ? ${value('icon', 'width')} : nil) { $0.font(.system(size: $1)).frame(width: $1, height: ${iconH}) }`);
    }
  }
  if (textOnly) return out;
  if (part === 'addon') {
    out.push('.werewolfDynamicVerticalPadding()');
    out.push('.frame(maxHeight: .infinity)');
  }
  if (has(model, part, 'padding')) apply('padding', '$0.padding($1)');
  if (has(model, part, 'padding-inline')) {
    const squared = part === 'root' && model.ir.props?.iconOnly?.type === 'boolean';
    const padding = value(part, 'padding-inline');
    const skipInline = model.ir.name === 'button' && part === 'root' ? `iconOnly || variant == .link ? nil : ${padding}` : (squared ? `iconOnly ? nil : ${padding}` : padding);
    out.push(`.applying(${skipInline}) { $0.padding(.horizontal, $1) }`);
  }
  if (has(model, part, 'padding-block')) apply('padding-block', '$0.padding(.vertical, $1)');
  if (has(model, part, 'padding-top')) apply('padding-top', '$0.padding(.top, $1)');
  if (has(model, part, 'padding-bottom')) {
    if (model.ir.staticRole === 'item' && model.ir.props?.last && (part === 'body' || part === 'rail')) {
      out.push(`.applying(last ? nil : ${value(part, 'padding-bottom')}) { $0.padding(.bottom, $1) }`);
    } else {
      apply('padding-bottom', '$0.padding(.bottom, $1)');
    }
  }
  if (has(model, part, 'width')) {
    if (part === 'icon' && !isShape) out.push(`.applying(${value(part, 'width')}) { $0.font(.system(size: $1)).frame(width: $1) }`);
    else if (avatarRoot) out.push(`.applying(avatarOverride?.size ?? ${value(part, 'width')}) { $0.frame(width: $1) }`);
    else apply('width', model.ir.name === 'switch' && part === 'root' ? '$0.frame(width: $1, alignment: .leading)' : '$0.frame(width: $1)');
  }
  const flexibleHeight = has(model, part, 'height') && !isShape && !model.pulse && !has(model, part, 'width');
  if (flexibleHeight) {
    if (!has(model, part, 'padding') && !has(model, part, 'padding-block') && model.ir.selectRole !== 'group' && !model.step) {
      if (model.ir.name === 'button' && part === 'root') {
        out.push('.werewolfDynamicVerticalPadding(!iconOnly && variant != .link)');
      } else if (part === 'root' && model.ir.props?.iconOnly?.type === 'boolean') {
        out.push('.werewolfDynamicVerticalPadding(!iconOnly)');
      } else {
        out.push('.werewolfDynamicVerticalPadding()');
      }
    }
    if (model.ir.name === 'button' && part === 'root') {
      out.push(`.applying(variant == .link && !iconOnly ? nil : ${value(part, 'height')}) { $0.frame(minHeight: $1) }`);
    } else {
      apply('height', '$0.frame(minHeight: $1)');
    }
    if (model.addons || (model.step && model.field)) out.push('.fixedSize(horizontal: false, vertical: true)');
  } else if (has(model, part, 'height')) {
    if (avatarRoot) out.push(`.applying(avatarOverride?.size ?? ${value(part, 'height')}) { $0.frame(height: $1) }`);
    else apply('height', '$0.frame(height: $1)');
  }
  if (filled && has(model, part, 'background-color')) {
    out.push(has(model, part, 'width') ? `.frame(maxWidth: ${value(part, 'width')} == nil ? .infinity : nil)` : '.frame(maxWidth: .infinity)');
  }
  if (part === 'root' && has(model, part, 'height') && model.ir.props?.iconOnly?.type === 'boolean') {
    const iconWidthExpr = model.ir.name === 'button' ? `iconOnly && variant != .link ? ${value(part, 'height')} : nil` : `iconOnly ? ${value(part, 'height')} : nil`;
    out.push(`.applying(${iconWidthExpr}) { $0.frame(width: $1) }`);
  }
  if (part === 'root' && model.ir.props?.fullWidth?.type === 'boolean' && !fillProps(model.ir.structure.root).has('fullWidth')) {
    if (joinsButtonGroup(model)) out.push('.frame(maxWidth: (fullWidth || (buttonGroup?.fillsWidth ?? false) || (buttonGroup?.isVertical ?? false)) ? .infinity : nil)');
    else out.push('.frame(maxWidth: fullWidth ? .infinity : nil)');
  }
  if (part === 'root' && joinsButtonGroup(model)) {
    out.push('.frame(maxHeight: (buttonGroup?.attached == true && !(buttonGroup?.isVertical ?? false)) ? .infinity : nil)');
  }
  if (model.ir.name === 'button' && part === 'root') {
    out.push('.overlay(overlayLoadingSpinner)');
  }
  if (fills && model.ir.props?.[fills]?.type === 'boolean') out.push(`.frame(maxWidth: ${fills} ? .infinity : nil)`);
  if (has(model, part, 'min-width')) apply('min-width', '$0.frame(minWidth: $1)');
  if (has(model, part, 'min-height')) apply('min-height', '$0.frame(minHeight: $1)');
  const shape = `${camel(part)}Shape`;
  const usesGlass = paintsGlass(model, part);
  if (has(model, part, 'background-color') && !isShape) {
    for (const property of ['box-shadow', 'inset-shadow']) {
      if (!has(model, part, property)) continue;
      const layers = value(part, property);
      const edge = has(model, part, 'border-width') ? `${value(part, 'border-width')} ?? 0` : '0';
      out.push(`.werewolfInsetShadow(${layers} ?? [], in: ${shape}, edge: ${edge})`);
    }
    if (model.ir.name === 'switch' && part === 'root') {
      out.push(`.werewolfTrackBackground(${shape}, color: rootBackgroundColor ?? .clear, heat: checked && isEnabled, theme: t)`);
    } else if (usesGlass) {
      const bgVal = value(part, 'background-color');
      const glassControl = model.ir.name === 'button' ? ', control: true' : '';
      // A control painting glass on its own fill keeps the dark drop, as Button glass does on web; BottomNav, Card
      // and the Carousel pill call werewolfGlass without it.
      out.push(`.applying(${bgVal} == t.colorBackgroundMaterialChrome ? ${bgVal} : nil) { $0.werewolfGlass(in: ${shape}, fill: $1${glassControl}) }`);
      if (paintsSeat(model, part)) {
        out.push(`.werewolfSeatBackground(${shape}, color: ${bgVal} == t.colorBackgroundMaterialChrome ? nil : ${bgVal}, seated: ${bgVal} == ${seatOf(model, part).top}, theme: t${seatOf(model, part).flag}${joinsButtonGroup(model) ? ', hairline: buttonGroup?.attached != true' : ''})`);
      } else {
        out.push(`.background(${shape}.fill((${bgVal} == t.colorBackgroundMaterialChrome ? nil : ${bgVal}) ?? .clear))`);
      }
    } else out.push(paintsSeat(model, part)
      ? `.werewolfSeatBackground(${shape}, color: ${value(part, 'background-color')}, seated: ${value(part, 'background-color')} == ${seatOf(model, part).top}, theme: t${seatOf(model, part).flag})`
      : `.background(${shape}.fill(${value(part, 'background-color')} ?? .clear))`);
    if (model.addons && part !== 'root' && part !== 'addon') out.push(`.clipShape(${shape})`);
    // A field with step buttons clips them to its corners right after its fill, before the border, the glow and the
    // focus halo, which sit outside the box as the web's box-shadow does past overflow-hidden.
    if ((model.step || model.ir.itemsRole === 'group' || model.ir.name === 'code-block') && part === 'root' && has(model, part, 'border-radius')) {
      out.push(model.ir.itemsRole === 'group' ? `.werewolfClipped(${shape}, when: ${value(part, 'border-radius')} != nil)` : `.clipShape(${shape})`);
    }
  }
  if (has(model, part, 'border-width') || has(model, part, 'border-color')) {
    const color = has(model, part, 'border-color') ? `${value(part, 'border-color')} ?? .clear` : model.ir.itemsRole ? 'inLayer ? t.colorBorder : .clear' : '.clear';
    const width = has(model, part, 'border-width') ? `${value(part, 'border-width')} ?? 0` : '0';
    if (usesGlass && has(model, part, 'background-color')) {
      const bgVal = value(part, 'background-color');
      out.push(`.overlay(${shape}.strokeBorder(${bgVal} == t.colorBackgroundMaterialChrome ? .clear : (${color}), lineWidth: ${bgVal} == t.colorBackgroundMaterialChrome ? 0 : (${width})))`);
    } else if (model.ir.disabledDashed?.includes(part)) {
      out.push(`.werewolfBorder(${color}, width: ${width}, dashed: !isEnabled, in: ${shape})`);
    } else {
      out.push(`.overlay(${shape}.strokeBorder(${color}, lineWidth: ${width}))`);
    }
  }
  if (has(model, part, 'border-bottom-width') && has(model, part, 'border-color')) {
    out.push(`.overlay(alignment: .bottom) { Rectangle().fill(${value(part, 'border-color')} ?? .clear).frame(height: ${value(part, 'border-bottom-width')} ?? 0) }`);
    if (model.baselineMarkOffset && part === 'list') {
      out.push(`.transformEnvironment(\\.${selectEnvironment(model)}) { $0.markOffsetY = ${value(part, 'padding-bottom')} ?? 0 }`);
    }
  }
  if (has(model, part, 'overlay')) {
    out.push(`.werewolfOverlay(${value(part, 'overlay')} ?? .clear, in: ${shape}, active: ${value(part, 'overlay')} != nil)`);
  }
  if (joinsButtonGroup(model) && part === 'root') {
    out.push('.werewolfButtonGroupItemBounds(buttonGroup?.attached == true)');
    if (has(model, part, 'outline-color')) out.push(`.werewolfButtonGroupFocusBounds(buttonGroup?.attached == true && ${value(part, 'outline-color')} != nil)`);
  }
  if (model.ir.name === 'switch' && part === 'thumb' && has(model, part, 'box-shadow')) {
    out.push(`.applyingShadows(${value(part, 'box-shadow')})`);
  }
  else if (has(model, part, 'box-shadow')) {
    if (joinsButtonGroup(model) && part === 'root') {
      out.push(`.applying((buttonGroup?.attached == true || ${value(part, 'background-color')} == t.colorBackgroundMaterialChrome) ? nil : ${value(part, 'box-shadow')}) { $0.applyingShadows($1) }`);
    } else if (usesGlass) {
      out.push(`.applying(${value(part, 'background-color')} == t.colorBackgroundMaterialChrome ? nil : ${value(part, 'box-shadow')}) { $0.applyingShadows($1) }`);
    } else {
      out.push(`.applyingShadows(${value(part, 'box-shadow')})`);
    }
  }
  if (has(model, part, 'offset-inline-start')) {
    apply('offset-inline-start', '$0.offset(x: $1)');
  }
  if (has(model, part, 'filter-blur')) apply('filter-blur', '$0.blur(radius: $1)');
  if (has(model, part, 'opacity')) apply('opacity', '$0.opacity($1)');
  if (has(model, part, 'scale')) out.push(`.werewolfPressScale(${value(part, 'scale')} != nil)`);
  if (has(model, part, 'outline-color')) {
    const inside = model.ir.itemsRole === 'item' && model.ir.props?.variant ? `, inside: variant == .${swiftEnumCase(String(model.ir.props.variant.default ?? model.ir.props.variant.values[0]))}` : '';
    const grouped = joinsButtonGroup(model) && part === 'root' ? ' && buttonGroup?.attached != true' : '';
    out.push(model.ir.itemsRole === 'item' && inside
      ? `.werewolfFocusRing(${value(part, 'outline-color')} != nil, in: ${camel(part)}FocusShape${inside} || rowClipped, inset: t.borderWidth)`
      : `.werewolfFocusRing(${value(part, 'outline-color')} != nil${grouped}, in: ${shape}${inside})`);
  }
  if (has(model, part, 'ring-color')) {
    // A spec that gives the ring its width draws it flush, as the web's ring-N; without one it is a focus ring.
    out.push(has(model, part, 'ring-width')
      ? `.werewolfRing(${value(part, 'ring-color')}, width: ${value(part, 'ring-width')}, in: ${shape})`
      : `.werewolfFocusRing(${value(part, 'ring-color')}, in: ${shape})`);
  }
  if (model.pulse?.part === part) out.push(`.werewolfPulse(duration: t.${camel(model.pulse.duration)})`);
  if (has(model, part, 'margin-bottom')) apply('margin-bottom', '$0.padding(.bottom, $1)');
  return out;
}

function animationExpression(part) {
  const easing = value(part, 'transition-timing-function');
  const duration = value(part, 'transition-duration');
  return `${easing}.flatMap { easing in ${duration}.flatMap { motion.animation(easing, duration: $0) } }`;
}

function rootModifiers(model, part) {
  const out = [];
  if (model.tracked.has('hover')) {
    out.push(model.ir.itemsRole === 'item' ? '.onHover { isHovered = isInteractive && isEnabled ? $0 : false }' : '.onHover { isHovered = $0 }');
  }
  if (model.tracked.has('focus-visible') && !model.field && !externalFocus(model)) out.push('.keyboardFocus($isFocused)');
  if (part && has(model, part, 'transition-duration') && has(model, part, 'transition-timing-function')) {
    out.push(`.animation(${animationExpression(part)}, value: stateKey)`);
  }
  if (model.field) out.push('.frame(maxWidth: .infinity, alignment: .leading)');
  if (model.ir.itemsRole === 'item') out.push('.frame(maxWidth: .infinity, alignment: .leading)');
  if (model.ir.itemsRole === 'group') out.push('.frame(maxWidth: .infinity)');
  if (model.ir.staticRole === 'item' && !model.ir.props?.orientation) {
    out.push('.frame(maxWidth: .infinity, alignment: .leading)');
    if (hasVerticalDivider(model.ir.structure.root, model)) out.push('.fixedSize(horizontal: false, vertical: true)');
  }
  if (model.ir.staticRole === 'group') out.push('.frame(maxWidth: .infinity, alignment: .leading)');
  // Step buttons stacked beside a field split the field's height, and the field already meets the hit area.
  if (joinsButtonGroup(model)) {
    out.push('.applying(buttonGroup?.attached == true ? buttonGroup : nil) { $0.werewolfHitArea(horizontal: $1.isVertical, vertical: !$1.isVertical) }');
    out.push('.applying(buttonGroup?.attached == true ? nil : true) { view, _ in view.werewolfHitArea() }');
  } else if (model.ir.selectRole === 'item' && model.baselineMarkOffset) {
    // Vertical 44pt minimum would inflate the enclosing list and separate the mark from the track or baseline.
    out.push('.werewolfHitArea(horizontal: true, vertical: false)');
  } else if (((model.pressable && model.ir.itemsRole !== 'item') || model.toggle || model.field) && !model.ir.stepInField) {
    out.push('.werewolfHitArea()');
  }
  if (model.toggle && model.states.has('pressed')) {
    out.push('.werewolfToggleTap(isPressed: $isPressed, perform: onToggle)');
  } else if (model.toggle) {
    out.push('.onTapGesture(perform: onToggle)');
  }
  if (model.ir.props?.accessibilityLabel?.type === 'string' && model.mark?.label !== 'accessibilityLabel') {
    out.push('.applying(accessibilityLabel.isEmpty ? nil : accessibilityLabel) { $0.accessibilityLabel($1) }');
  }
  if (model.busy) {
    const busyValue = model.ir.props?.loadingLabel?.type === 'string' ? 'loadingLabel' : 'strings.busy';
    out.push(`.accessibilityValue(${model.busy} ? ${busyValue} : "")`);
  }
  if (model.ir.a11y?.role === 'img' && model.ir.props?.alt?.type === 'string') {
    out.push('.accessibilityElement(children: .ignore)');
    out.push('.accessibilityLabel(alt)');
    out.push('.accessibilityHidden(alt.isEmpty)');
  }
  if (model.step) {
    out.push('.accessibilityElement(children: .contain)');
    // A container that contains elements is not one itself, so VoiceOver never lands on it. Without a field, the value
    // text is the element that is read and adjusted; with one, the field and its step buttons carry the value.
    if (model.field) {
      out.push('.accessibilityValue(Text(formattedValue))');
      out.push('.accessibilityAdjustableAction { stepFromAccessibility($0) }');
    }
  }
  if (model.progress) {
    out.push('.accessibilityElement(children: .combine)');
    out.push('.accessibilityValue(Text(progressValueText))');
  }
  const trait = ariaRoles[model.ir.a11y?.role ?? 'generic']?.ios?.trait;
  if (trait && !model.pressable && !model.toggle) out.push(`.accessibilityAddTraits(.${trait})`);
  if (trait === 'isLink' && model.pressable) {
    out.push('.accessibilityRemoveTraits(.isButton)');
    out.push('.accessibilityAddTraits(.isLink)');
  }
  return out;
}

function whenCondition(model, when) {
  const { name, expected, negated } = whenParts(when);
  const prop = model.ir.props?.[name];
  if (!prop) throw new Error(`${model.ir.name}: when refers to unknown prop ${name}.`);
  if (negated) {
    if (prop.type === 'boolean') return `!${name}`;
    if (prop.type === 'node') return `${name} == nil`;
    if (prop.type === 'string') return `${name}.isEmpty`;
    throw unsupported(`${model.ir.name}: when ${when} is not supported on a ${prop.type} prop.`);
  }
  if (expected !== undefined) {
    if (prop.type === 'enum') return `${name} == .${swiftEnumCase(expected)}`;
    if (prop.type === 'boolean') return `${name} == ${expected}`;
    throw unsupported(`${model.ir.name}: when ${when} is not supported on a ${prop.type} prop.`);
  }
  if (prop.type === 'boolean') return `${name}`;
  if (prop.type === 'node') return `${name} != nil`;
  if (prop.type === 'string') return `!${name}.isEmpty`;
  throw unsupported(`${model.ir.name}: when ${when} is not supported on a ${prop.type} prop.`);
}

function whenOpen(model, when) {
  const { name, expected, negated } = whenParts(when);
  const prop = model.ir.props?.[name];
  if (!prop) throw new Error(`${model.ir.name}: when refers to unknown prop ${name}.`);
  if (!negated && expected === undefined && prop.type === 'node') return `if let ${name} {`;
  return `if ${whenCondition(model, when)} {`;
}

function joinCondition(open, extra) {
  if (open.startsWith('if let ')) return open.replace(/ \{$/, `, ${extra} {`);
  return open.replace(/^if (.*) \{$/, `if $1 && ${extra} {`);
}

function usesSlot(node, name) {
  if (node.slot === name || node.fills === name) return true;
  return (node.children ?? []).some(child => usesSlot(child, name));
}

function emitChild(writer, model, node, { leading = false, unwrapped = new Set(), stretched = false } = {}) {
  if (whenIsDeferred(model, node.when)) return;
  if (model.present?.layer === 'sheet' && node.part === 'handleRow') return;
  let open = node.when ? whenOpen(model, node.when) : null;
  const next = new Set(unwrapped);
  const whenProp = whenName(node.when);
  if (whenProp && model.ir.props?.[whenProp]?.type === 'node') next.add(whenProp);
  if (open && open.startsWith('if let ') && (node.kind === 'divider' || !usesSlot(node, whenProp))) open = `if ${whenProp} != nil {`;
  if (node.kind === 'spinner' && model.ir.name === 'button') {
    open = `if ${model.busy} && !(iconOnly || (leadingIcon == nil && loadingText.isEmpty)) {`;
  }
  if (model.busy && leading && node.kind === 'slot') open = open ? joinCondition(open, `!${model.busy}`) : `if !${model.busy} {`;
  if (model.busy && node.kind === 'text' && model.ir.props?.iconOnly?.type === 'boolean' && model.ir.name !== 'button') {
    const hidden = `!(iconOnly && ${model.busy})`;
    open = open ? joinCondition(open, hidden) : `if ${hidden} {`;
  }
  if (model.step && model.field && (node.part === 'stepButtons' || node.part === 'stepDivider')) {
    open = open ? joinCondition(open, '!readOnly') : 'if !readOnly {';
  }
  if (model.ir.name === 'separator' && node.when === 'label') {
    open = open ? joinCondition(open, 'orientation == .horizontal') : 'if orientation == .horizontal {';
  }
  if (model.ir.name === 'progress' && node.part === 'header') {
    open = 'if label != nil || (variant == .bar && showValue && progressFraction != nil) {';
    next.delete('label');
  }
  if (model.ir.name === 'avatar' && node.slot === 'fallback') {
    open = open ? joinCondition(open, 'avatarOverride?.hideText != true') : 'if avatarOverride?.hideText != true {';
  }
  if (open) {
    writer.block(open, () => emitNode(writer, model, node, false, next, stretched));
  } else {
    emitNode(writer, model, node, false, next, stretched);
  }
}

function emitNode(writer, model, node, isRoot, unwrapped = new Set(), stretched = false) {
  if (node.kind === 'spacer') {
    writer.line('Spacer()');
    return;
  }
  const isSlidingWrapper = isRoot && !node.part && node.axis === 'overlay' && node.children?.[0]?.slides;
  const part = node.part ?? (isRoot && !isSlidingWrapper ? 'root' : undefined);
  if (node.kind === 'divider') {
    emitDivider(writer, model, part);
    return;
  }
  if (model.step && part && (part === model.step.decrement || part === model.step.increment)) {
    emitStepButton(writer, model, part);
    return;
  }
  if (node.press) {
    emitPressBox(writer, model, node);
    return;
  }
  const action = behaviorButton(model, node);
  if (action) {
    emitBehaviorButton(writer, model, part, action);
    return;
  }
  if (node.kind === 'field') {
    emitField(writer, model, part, node);
    return;
  }
  if (node.kind === 'icon') {
    emitIconNode(writer, model, node, part);
    return;
  }
  if (node.kind === 'meter') {
    emitMeter(writer, model, node, part);
    return;
  }
  const modifiers = part ? partModifiers(model, part, { isShape: node.kind === 'shape', filled: node.kind === 'box' && (node.fillWidth === true || (node.children ?? []).every(child => child.when)), fills: node.fills ?? null }) : [];
  const edge = addonEdgeModifier(model, node, part);
  if (edge) modifiers.push(edge);
  if (part && !isRoot && has(model, part, 'transition-duration') && has(model, part, 'transition-timing-function')) {
    modifiers.push(`.animation(${animationExpression(part)}, value: stateKey)`);
  }
  if (model.ir.itemsRole === 'item' && node.kind === 'text') modifiers.push('.lineLimit(largeText ? nil : 1)');
  if (model.ir.name === 'card' && (part === 'title' || part === 'description')) modifiers.push('.fixedSize(horizontal: false, vertical: true)');
  if (model.ir.name === 'data-trend' && node.kind === 'text') modifiers.push('.fixedSize(horizontal: false, vertical: true)');
  if (model.ir.name === 'metadata' && (node.kind === 'text' || (node.kind === 'slot' && node.slot !== 'leadingIcon'))) {
    modifiers.push('.fixedSize(horizontal: false, vertical: true)');
  }
  if (model.ir.staticRole === 'item' && model.ir.itemsBase === 'timeline' && part === 'time') modifiers.push('.layoutPriority(1)');
  if (model.ir.staticRole === 'item' && model.ir.itemsBase === 'timeline' && node.kind === 'slot' && node.slot === 'icon') {
    modifiers.push('.werewolfIconMdFrame()');
  }
  if (model.ir.name === 'token' && node.kind === 'slot' && node.slot === 'avatar') {
    modifiers.push('.werewolfTokenAvatar()');
  }
  if (model.ir.name === 'separator' && part === 'label') modifiers.push('.layoutPriority(1)');
  if (model.ir.name === 'alert' && part === 'content') modifiers.push('.frame(maxWidth: .infinity, alignment: .leading)');
  if ((model.ir.name === 'alert' && (part === 'title' || part === 'body')) || (model.ir.name === 'empty-state' && (part === 'title' || part === 'description'))) {
    modifiers.push('.fixedSize(horizontal: false, vertical: true)');
  }
  if (model.ir.name === 'empty-state' && part === 'description' && has(model, part, 'max-width')) modifiers.push(`.frame(maxWidth: ${value(part, 'max-width')})`);
  if (isRoot && !isSlidingWrapper && clipsContent(model, node, part ?? 'root')) modifiers.push('.clipShape(rootShape)');
  if (isRoot) modifiers.push(...rootModifiers(model, isSlidingWrapper ? null : (part ?? 'root')));
  if (isRoot && model.ir.name === 'empty-state') modifiers.push('.multilineTextAlignment(.center)', '.frame(maxWidth: .infinity)');
  if (isRoot && model.present) modifiers.unshift('.frame(maxWidth: .infinity, alignment: .leading)');
  if (isRoot && model.present?.layer === 'sheet') {
    modifiers.push('.werewolfSheetMeasuredHeight(header: headerHeight, body: bodyHeight, footer: footerHeight, hasFooter: footer != nil, gap: contentGap ?? 0, padding: contentPadding ?? 0)');
  }
  if (stretched && node.kind === 'box' && node.axis === 'vertical' && node.align === 'start') modifiers.push('.frame(maxWidth: .infinity, alignment: .leading)');
  if (node.underline) modifiers.push('.underline()');
  if (node.tabular) modifiers.push('.monospacedDigit()');
  if (node.heading) modifiers.push('.accessibilityAddTraits(.isHeader)');
  if (node.speak) modifiers.push('.accessibilityElement(children: .ignore)', `.accessibilityLabel([${node.speak.join(', ')}].joined(separator: " "))`);
  if (node.accessibilityHidden) modifiers.push('.accessibilityHidden(true)');
  if (node.slides) {
    if (model.baselineMarkOffset && part && has(model, part, 'height')) {
      modifiers.push(`.offset(y: ${value(part, 'height')} == nil ? 0 : markOffsetY)`);
    }
    modifiers.push('.applying(markNamespace) { $0.matchedGeometryEffect(id: "mark", in: $1) }');
  }
  if (node.initialFocus) modifiers.push('.accessibilityFocused($initialFocus)', '.onAppear { DispatchQueue.main.async { initialFocus = true } }');
  switch (node.kind) {
    case 'box':
      emitBox(writer, model, node, part, modifiers, unwrapped);
      return;
    case 'text':
    case 'slot': {
      if (node.percent) {
        writer.block('if let progressFraction {', () => {
          emitContent(writer, 'Text(WerewolfMeterText.percent(progressFraction))', [...modifiers, '.monospacedDigit()', '.accessibilityHidden(true)']);
        });
        return;
      }
      if (model.step && part === model.step.display) {
        emitContent(writer, 'Text(formattedValue)', [...modifiers, '.monospacedDigit()', '.accessibilityAdjustableAction { stepFromAccessibility($0) }']);
        return;
      }
      if (!node.slot) throw new Error(`${model.ir.name}: a ${node.kind} node needs a slot.`);
      if (model.present?.layer === 'dialog' && node.kind === 'slot' && node.slot === 'content') {
        modifiers.push('.frame(maxWidth: .infinity, alignment: .leading)');
      }
      const prop = model.ir.props?.[node.slot];
      if (prop?.type === 'node' && !unwrapped.has(node.slot)) {
        const fallback = typeof prop.default === 'string' ? prop.default : null;
        writer.block(`if let ${node.slot} {`, () => emitContent(writer, node.slot, modifiers), fallback === null ? '}' : '} else {');
        if (fallback !== null) {
          const fallbackKey = stringKeyFor(fallback);
          const fallbackExpr = fallbackKey ? `strings.${fallbackKey}` : JSON.stringify(fallback);
          writer.indent(() => emitContent(writer, `Text(${fallbackExpr})`, modifiers));
          writer.line('}');
        }
        return;
      }
      if (node.kind === 'text' && prop?.type === 'string') {
        emitContent(writer, `Text(${node.slot})`, modifiers);
        return;
      }
      const isNode = isNodeSlot(model.ir, node.slot);
      if (isNode && !node.when && !unwrapped.has(node.slot)) {
        writer.block(`if let ${node.slot} {`, () => emitContent(writer, node.slot, modifiers));
        return;
      }
      if (node.kind === 'text' && model.busy && model.ir.props?.loadingText?.type === 'string') {
        emitCrossFade(writer, model, node.slot, modifiers);
        return;
      }
      if (model.present?.layer === 'sheet' && node.kind === 'slot' && node.slot === 'content') {
        writer.block('ScrollView(.vertical) {', () => {
          emitContent(writer, node.slot, [
            ...modifiers,
            '.frame(maxWidth: .infinity, alignment: .leading)',
            '.werewolfMeasureHeight { bodyHeight = $0 }',
            '.padding(.horizontal, contentPadding ?? 0)',
            '.padding(.vertical, t.spacingSm)',
          ]);
        });
        writer.line('.modifier(WerewolfSheetDecoration(viewport: true))');
        writer.line('.padding(.horizontal, -(contentPadding ?? 0))');
        writer.line('.padding(.vertical, -t.spacingSm)');
        return;
      }
      emitContent(writer, prop?.type === 'string' && node.kind === 'text' ? `Text(${node.slot})` : node.slot, modifiers);
      return;
    }
    case 'spinner': {
      if (!part || !has(model, part, 'width')) throw unsupported(`${model.ir.name}: a spinner needs a width binding on its part.`);
      writer.line(`WerewolfSpinnerArc(size: ${value(part, 'width')} ?? 0)`);
      writer.indent(() => {
        for (const modifier of modifiers) writer.line(modifier);
        if (model.ir.props?.loadingLabel?.type === 'string') writer.line('.accessibilityLabel(loadingLabel)');
        else if (isRoot && model.ir.props?.label?.type === 'string') {
          writer.line('.accessibilityElement(children: .ignore)');
          writer.line('.accessibilityLabel(label)');
        }
      });
      return;
    }
    case 'shape': {
      const fillProperty = part && has(model, part, 'background-color') ? 'background-color' : part && has(model, part, 'color') ? 'color' : null;
      const fill = fillProperty ? `.fill(${value(part, fillProperty)} ?? .clear)` : '.fill(.clear)';
      const rounded = node.shape !== 'circle' && part && has(model, part, 'border-radius');
      const shapeExpr = node.shape === 'circle' ? 'Circle()' : rounded ? `${camel(part)}Shape` : 'Rectangle()';
      writer.line(shapeExpr);
      writer.indent(() => {
        if (part && paintsSeat(model, part)) {
          writer.line('.fill(.clear)');
          writer.line(`.werewolfSeatBackground(${shapeExpr}, color: ${value(part, 'background-color')}, seated: ${value(part, 'background-color')} == ${seatOf(model, part).top}, theme: t${seatOf(model, part).flag})`);
          if (has(model, part, 'box-shadow')) {
            writer.line(`.werewolfInsetShadow(${value(part, 'box-shadow')} ?? [], in: ${shapeExpr}, edge: 0)`);
          }
        } else {
          writer.line(fill);
        }
        for (const modifier of modifiers) writer.line(modifier);
        if (part === 'handle' && hasHandleLabel(model)) {
          writer.line('.accessibilityLabel(handleLabel)');
          writer.line('.accessibilityAddTraits(.isButton)');
          writer.line('.accessibilityAction { dismiss() }');
        }
      });
      return;
    }
    default:
      throw unsupported(`${model.ir.name}: node kind ${node.kind} is not supported by the Swift emitter yet.`);
  }
}

function emitPressBox(writer, model, node) {
  const icon = (node.children ?? []).find(child => child.kind === 'icon');
  if (!icon || (node.children ?? []).length !== 1) throw unsupported(`${model.ir.name}: a pressed box holds exactly one icon.`);
  writer.block(`Button(action: ${node.press}) {`, () => {
    emitIconNode(writer, model, icon, icon.part);
    writer.line('.werewolfHitArea()');
  });
  writer.line('.buttonStyle(.plain)');
  writer.line(`.accessibilityLabel(${node.label})`);
}

function emitIconNode(writer, model, node, part) {
  if (!part || !has(model, part, 'width') || !has(model, part, 'height') || !has(model, part, 'color')) {
    throw unsupported(`${model.ir.name}: an icon needs width, height and color bindings on its part.`);
  }
  writer.line(`werewolfIcons.${camel(node.glyph)}`);
  writer.indent(() => {
    writer.line('.resizable()');
    writer.line('.scaledToFit()');
    writer.line(`.frame(width: ${value(part, 'width')} ?? 0, height: ${value(part, 'height')} ?? 0)`);
    writer.line(`.foregroundStyle(${value(part, 'color')} ?? .clear)`);
    writer.line('.accessibilityHidden(true)');
  });
}

function emitStepAccessors(writer, model) {
  writer.blank();
  writer.block('private var formattedValue: String {', () => {
    if (model.step.nullable) {
      writer.line('guard let current else { return "" }');
      writer.line('return current.rounded() == current && abs(current) < 1e15 ? String(Int(current)) : String(current)');
    } else {
      writer.line('current.rounded() == current && abs(current) < 1e15 ? String(Int(current)) : String(current)');
    }
  });
  writer.blank();
  writer.block('private func stepFromAccessibility(_ direction: AccessibilityAdjustmentDirection) {', () => {
    writer.line('guard !readOnly else { return }');
    writer.line('switch direction {');
    writer.line('case .increment: if !atMax { onStep(1) }');
    writer.line('case .decrement: if !atMin { onStep(-1) }');
    writer.line('@unknown default: break');
    writer.line('}');
  });
}

function emitProgressAccessors(writer, model) {
  const { value: valueName, max: maxName } = model.progress;
  writer.blank();
  writer.block('private var progressFraction: Double? {', () => {
    writer.line(`guard let ${valueName}, ${maxName} > 0 else { return nil }`);
    writer.line(`return Swift.min(Swift.max(${valueName} / ${maxName}, 0), 1)`);
  });
  writer.blank();
  writer.block('private var progressValueText: String {', () => {
    writer.line('progressFraction.map(WerewolfMeterText.percent) ?? ""');
  });
}

function emitAspectRatioAccessor(writer, model, propName) {
  const values = model.ir.props?.[propName]?.values ?? [];
  writer.blank();
  writer.block('private var rootAspectRatio: CGFloat {', () => {
    writer.line(`switch ${propName} {`);
    for (const value of values) {
      const [w, h] = String(value).split(':');
      writer.line(`case .${swiftEnumCase(value)}: return ${w}.0 / ${h}.0`);
    }
    writer.line('}');
  });
}

function emitMeter(writer, model, node, part) {
  if (!part || !has(model, part, 'height')) throw unsupported(`${model.ir.name}: a meter needs a height binding on its part.`);
  const indicator = node.indicator;
  const form = { bar: '.bar', ring: '.ring', 'half-ring': '.halfRing' }[node.form];
  const trackFills = ['stroke', 'background-color'].filter(property => has(model, part, property)).map(property => value(part, property));
  const track = trackFills.length > 0 ? `${trackFills.join(' ?? ')} ?? .clear` : '.clear';
  const fills = ['stroke', 'background-color'].filter(property => has(model, indicator, property)).map(property => value(indicator, property));
  const fill = fills.length > 0 ? `${fills.join(' ?? ')} ?? .clear` : '.clear';
  const motion = has(model, indicator, 'transition-duration') && has(model, indicator, 'transition-timing-function') ? animationExpression(indicator) : 'nil';
  const pulse = model.pulse ? `t.${camel(model.pulse.duration)}` : '0';
  const args = [
    `form: ${form}`,
    'fraction: progressFraction',
    `track: ${track}`,
    `indicator: ${fill}`,
    `thickness: ${value(part, 'height')} ?? 0`,
    `gap: ${has(model, part, 'gap') ? `${value(part, 'gap')} ?? 0` : '0'}`,
    `diameter: ${has(model, part, 'width') ? `${value(part, 'width')} ?? 0` : '0'}`,
    `animation: ${motion}`,
    `pulse: ${pulse}`,
    ...(node.form === 'bar' && has(model, part, 'inset-shadow') ? [
      'trackShadow: trackInsetShadow ?? []',
      'glow: indicatorBoxShadow ?? []',
      'inset: (trackBorderWidth ?? 0) + (trackPadding ?? 0)',
    ] : []),
  ];
  writer.block('WerewolfMeter(', () => {
    args.forEach((arg, index) => writer.line(`${arg}${index < args.length - 1 ? ',' : ''}`));
  }, ')');
}

function clipsContent(model, node, part) {
  // The step field and grouped list clip right after their fill (partModifiers), so their outer shadow stays outside the clip.
  if (model.step && node.kind === 'box') return has(model, part, 'border-radius') && !has(model, part, 'background-color');
  return node.kind === 'box' && node.axis === 'overlay' && (node.children ?? []).some(child => child.kind === 'slot') && has(model, part, 'border-radius') && has(model, part, 'background-color');
}

function emitDivider(writer, model, part) {
  const color = part && has(model, part, 'border-color') ? 'border-color' : part && has(model, part, 'background-color') ? 'background-color' : null;
  if (!part || !color) throw unsupported(`${model.ir.name}: a divider needs a border-color or background-color binding on its part.`);
  const vertical = has(model, part, 'border-inline-start-width') ? 'border-inline-start-width' : has(model, part, 'width') ? 'width' : null;
  const horizontal = has(model, part, 'border-top-width') ? 'border-top-width' : has(model, part, 'height') ? 'height' : null;
  const frame = [];
  if (vertical) frame.push(`width: ${value(part, vertical)}`);
  if (horizontal) frame.push(`height: ${value(part, horizontal)}`);
  if (frame.length === 0) throw unsupported(`${model.ir.name}: a divider needs a size binding on its part.`);
  const shape = has(model, part, 'border-radius') ? `${camel(part)}Shape` : 'Rectangle()';
  writer.line(shape);
  writer.indent(() => {
    writer.line(`.fill(${value(part, color)} ?? .clear)`);
    writer.line(`.frame(${frame.join(', ')})`);
    if (frame.length === 1 && frame[0].startsWith('width:')) writer.line('.frame(maxHeight: .infinity)');
    if (model.ir.name === 'separator' || model.ir.itemsRole === 'item') writer.line('.accessibilityHidden(true)');
  });
}

function emitCrossFade(writer, model, slot, modifiers) {
  const busy = model.busy;
  const hideIdle = model.ir.name === 'button' ? `(${busy} && (!loadingText.isEmpty || iconOnly || leadingIcon == nil))` : `${busy} && !loadingText.isEmpty`;
  writer.block('ZStack {', () => {
    writer.line(slot);
    writer.indent(() => {
      for (const modifier of modifiers) writer.line(modifier);
      writer.line(`.opacity(${hideIdle} ? 0 : 1)`);
      writer.line(`.accessibilityHidden(${busy} && !loadingText.isEmpty)`);
    });
    writer.block('if !loadingText.isEmpty {', () => {
      writer.line('Text(loadingText)');
      writer.indent(() => {
        for (const modifier of modifiers) writer.line(modifier);
        writer.line(`.opacity(${busy} ? 1 : 0)`);
        writer.line(`.accessibilityHidden(!${busy})`);
      });
    });
  });
  writer.line(`.animation(${has(model, 'root', 'transition-duration') ? animationExpression('root') : 'nil'}, value: ${busy})`);
}

function emitContent(writer, slot, modifiers) {
  writer.line(slot);
  writer.indent(() => {
    for (const modifier of modifiers) writer.line(modifier);
  });
}

const VERTICAL = { start: '.top', center: '.center', end: '.bottom', stretch: '.center' };
const HORIZONTAL = { start: '.leading', center: '.center', end: '.trailing', stretch: '.center' };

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

function behaviorButton(model, node) {
  if (model.clear && node.when === model.clear.when && node.part === model.clear.part) return 'clear';
  if (model.reveal && node.when === model.reveal.when) return 'reveal';
  return null;
}

function iconFrame(model) {
  const width = has(model, 'groupIcon', 'width') ? `${value('groupIcon', 'width')} ?? 0` : '0';
  const height = has(model, 'groupIcon', 'height') ? `${value('groupIcon', 'height')} ?? 0` : '0';
  const color = has(model, 'groupIcon', 'color') ? `${value('groupIcon', 'color')} ?? .clear` : '.clear';
  return { width, height, color };
}

function emitIcon(writer, symbol) {
  writer.line(`glyph(${symbol})`);
}

function emitBehaviorButton(writer, model, part, behavior) {
  const height = part && has(model, part, 'height') ? `${value(part, 'height')} ?? 0` : '0';
  const minWidth = part && has(model, part, 'min-width') ? `${value(part, 'min-width')} ?? 0` : '0';
  const draw = () => {
    if (behavior === 'clear') {
      writer.block('Button(action: {', () => {
        writer.line('onValueChange("")');
        writer.line('onClear()');
        writer.line('isFocused = true');
      }, '}) {');
      writer.indent(() => {
        emitIcon(writer, 'werewolfIcons.clear');
        writer.line(`.frame(height: ${height})`);
        writer.line(`.frame(minWidth: ${minWidth})`);
        writer.line('.werewolfHitArea()');
      });
      writer.line('}');
      writer.line('.buttonStyle(.plain)');
      writer.line('.accessibilityLabel(clearLabel)');
    } else {
      writer.block('Button(action: { passwordShown.toggle() }) {', () => {
        writer.block('Group {', () => {
          writer.block('if passwordShown {', () => emitIcon(writer, 'werewolfIcons.eyeOff'));
          writer.block('else {', () => emitIcon(writer, 'werewolfIcons.eye'));
        });
        writer.line(`.frame(height: ${height})`);
        writer.line(`.frame(minWidth: ${minWidth})`);
        writer.line('.werewolfHitArea()');
      });
      writer.line('.buttonStyle(.plain)');
      writer.line('.accessibilityLabel(showPasswordLabel)');
      writer.line('.accessibilityValue(Text(passwordShown ? strings.pressed : ""))');
    }
  };
  if (behavior === 'clear') writer.block('if !value.isEmpty && isEnabled && !readOnly {', draw);
  else draw();
}

function addonEdgeModifier(model, node, part) {
  const edge = node.slot === 'leadingText' ? 'end' : node.slot === 'trailingText' ? 'start' : null;
  if (!edge || !part) return null;
  const property = edge === 'end' ? 'border-inline-end-width' : 'border-inline-start-width';
  if (!has(model, part, property)) return null;
  const alignment = edge === 'end' ? '.trailing' : '.leading';
  const color = has(model, part, 'border-color') ? `${value(part, 'border-color')} ?? .clear` : '.clear';
  return `.overlay(alignment: ${alignment}) { Rectangle().fill(${color}).frame(width: ${value(part, property)} ?? 0) }`;
}

function emitField(writer, model, part, node) {
  model.textField = part;
  model.multiline = node?.multiline === true;
  writer.line('textField');
}

function emitTextField(writer, model) {
  const part = model.textField;
  const stepField = Boolean(model.step && model.field);
  const textMods = part ? partModifiers(model, part, { textOnly: true }) : [];
  const condition = model.reveal ? 'secure && !passwordShown' : 'secure';
  const fontMods = textMods.filter(line => line.includes('werewolfFont'));
  writer.blank();
  writer.line('@ViewBuilder');
  writer.block('private var textField: some View {', () => {
  writer.block(`ZStack(alignment: ${model.multiline ? '.topLeading' : '.leading'}) {`, () => {
    writer.block(`if ${stepField ? 'draftText' : 'value'}.isEmpty && !placeholder.isEmpty {`, () => {
      writer.line('Text(placeholder)');
      writer.line('.allowsHitTesting(false)');
      // The field itself carries the placeholder as its label, so VoiceOver reads it once and on the field.
      writer.line('.accessibilityHidden(true)');
      for (const modifier of fontMods) writer.line(modifier);
      writer.line('.applying(placeholderColor) { $0.foregroundStyle($1) }');
    });
    if (model.multiline) {
      writer.line('TextField("", text: fieldText, axis: .vertical)');
      writer.line('.textFieldStyle(.plain)');
      writer.line('.lineLimit(Int(rows), reservesSpace: true)');
    } else if (stepField) {
      writer.line('TextField("", text: fieldText)');
      writer.line('.textFieldStyle(.plain)');
      writer.line('.onSubmit { if !readOnly { commitDraft() } }');
    } else {
      writer.line('Group {');
      writer.indent(() => {
        writer.block(`if ${condition} {`, () => writer.line('SecureField("", text: fieldText)'));
        writer.block('else {', () => writer.line('TextField("", text: fieldText)'));
      });
      writer.line('}');
      writer.line('.textFieldStyle(.plain)');
    }
    for (const modifier of textMods) writer.line(modifier);
    writer.line('.accessibilityLabel(placeholder)');
  });
  if (model.states.has('focus-visible')) writer.line('.focused($isFocused)');
  // The decimal pad has no minus key, so a field that takes negative numbers gets the keyboard with punctuation.
  if (stepField) {
    const lowest = model.ir.props[model.step.min]?.default === undefined ? `(${model.step.min} ?? -1)` : model.step.min;
    writer.line(`.keyboardType(${lowest} < 0 ? .numbersAndPunctuation : .decimalPad)`);
  }
  else if (model.ir.props?.keyboard?.type === 'enum') writer.line('.keyboardType(fieldKeyboard)');
  if (!stepField && !model.multiline) {
    if (model.ir.props?.contentType?.type === 'enum') writer.line('.textContentType(fieldContentType)');
    if (model.ir.props?.returnKey?.type === 'enum') writer.line('.submitLabel(fieldSubmitLabel)');
    if (model.ir.props?.onSubmit?.type === 'function') writer.line('.onSubmit { if !readOnly { onSubmit() } }');
  }
  if (stepField) writer.line('.werewolfDynamicVerticalPadding()');
  writer.line('.frame(maxWidth: .infinity, alignment: .leading)');
  if (stepField) {
    writer.line('.onAppear { draftText = formatNumber(current) }');
    // A step button leaves the field focused, so a focused field also takes a value its draft does not describe;
    // otherwise the old draft would be committed on blur and undo the steps.
    writer.line('.onChange(of: current) { next in if !isFocused || WerewolfNumberText.parse(draftText) != next { draftText = formatNumber(next); parseInvalid = false; rangeInvalid = false } }');
    writer.line('.onChange(of: isFocused) { focused in if !focused && !readOnly { commitDraft() } }');
  }
  });
}

function emitGlyph(writer, model) {
  const frame = iconFrame(model);
  writer.blank();
  writer.line('@ViewBuilder');
  writer.block('private func glyph(_ image: Image) -> some View {', () => {
    writer.line('image');
    writer.line('.resizable()');
    writer.line('.scaledToFit()');
    writer.line(`.frame(width: ${frame.width}, height: ${frame.height})`);
    writer.line(`.foregroundStyle(${frame.color})`);
  });
}

function emitFieldAccessors(writer, model) {
  if (model.step && model.field) {
    const { min, max, step, clampOnBlur } = model.step;
    const minOptional = model.ir.props[min]?.default === undefined;
    writer.blank();
    writer.block('private var effectiveInvalid: Bool {', () => {
      writer.line('invalid || parseInvalid || rangeInvalid');
    });
    writer.blank();
    writer.block('private var fieldText: Binding<String> {', () => {
      writer.line('if readOnly {');
      writer.indent(() => writer.line('return .constant(formatNumber(current))'));
      writer.line('}');
      writer.block('return Binding(', () => {
        writer.line('get: { draftText },');
        writer.block('set: { next in', () => {
          writer.line('draftText = next');
          writer.block('if next.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {', () => {
            writer.line('parseInvalid = false');
            writer.line('rangeInvalid = false');
            writer.line('onCommitValue(nil)');
          });
        }, '}');
      }, ')');
    });
    writer.blank();
    writer.block('private func formatNumber(_ number: Double?) -> String {', () => {
      writer.line('guard let number else { return "" }');
      writer.line('if number.truncatingRemainder(dividingBy: 1) == 0 && number >= Double(Int.min) && number <= Double(Int.max) {');
      writer.indent(() => writer.line('return String(Int(number))'));
      writer.line('}');
      writer.line('return String(number)');
    });
    writer.blank();
    writer.block('private func commitDraft() {', () => {
      writer.line('let trimmed = draftText.trimmingCharacters(in: .whitespacesAndNewlines)');
      writer.block('if trimmed.isEmpty {', () => {
        writer.line('parseInvalid = false');
        writer.line('rangeInvalid = false');
        writer.line('onCommitValue(nil)');
        writer.line('return');
      });
      writer.block('guard let parsed = WerewolfNumberText.parse(trimmed) else {', () => {
        writer.line('parseInvalid = true');
        writer.line('rangeInvalid = false');
        writer.line('return');
      });
      const minCheck = minOptional ? `(${min}.map { parsed < $0 } ?? false)` : `(parsed < ${min})`;
      const maxCheck = `(${max}.map { parsed > $0 } ?? false)`;
      writer.line(`let outOfRange = ${minCheck} || ${maxCheck}`);
      if (clampOnBlur) {
        writer.block(`if !${clampOnBlur} && outOfRange {`, () => {
          writer.line('parseInvalid = false');
          writer.line('rangeInvalid = true');
          writer.line('return');
        });
      }
      writer.line('parseInvalid = false');
      writer.line('rangeInvalid = false');
      writer.line(minOptional ? `let origin = ${min} ?? 0` : `let origin = ${min}`);
      writer.line(minOptional ? `let clampedLow = ${min}.map { Swift.max($0, parsed) } ?? parsed` : `let clampedLow = Swift.max(${min}, parsed)`);
      writer.line(`let clamped = ${max}.map { Swift.min($0, clampedLow) } ?? clampedLow`);
      writer.line(`let rounded = origin + ((clamped - origin) / ${step}).rounded() * ${step}`);
      writer.line(minOptional ? `let finalLow = ${min}.map { Swift.max($0, rounded) } ?? rounded` : `let finalLow = Swift.max(${min}, rounded)`);
      writer.line(`let finalValue = ${max}.map { Swift.min($0, finalLow) } ?? finalLow`);
      writer.line('draftText = formatNumber(finalValue)');
      writer.line('onCommitValue(finalValue)');
    });
    return;
  }
  writer.blank();
  writer.block('private var fieldText: Binding<String> {', () => {
    writer.line('if readOnly {');
    writer.indent(() => writer.line('return .constant(value)'));
    writer.line('}');
    writer.line('return Binding(get: { value }, set: { onValueChange($0) })');
  });
  if (model.ir.props?.keyboard?.type === 'enum') {
    const keyboards = {
      default: '.default',
      email: '.emailAddress',
      number: '.decimalPad',
      phone: '.phonePad',
      url: '.URL',
    };
    writer.blank();
    writer.block('private var fieldKeyboard: UIKeyboardType {', () => {
      writer.line('switch keyboard {');
      writer.indent(() => {
        for (const name of model.ir.props.keyboard.values) writer.line(`case .${swiftEnumCase(name)}: return ${keyboards[name]}`);
      });
      writer.line('}');
    });
  }
  if (model.ir.props?.contentType?.type === 'enum') {
    const contentTypes = {
      none: 'nil',
      name: '.name',
      email: '.emailAddress',
      username: '.username',
      password: '.password',
      newPassword: '.newPassword',
      oneTimeCode: '.oneTimeCode',
      phone: '.telephoneNumber',
      url: '.URL',
    };
    writer.blank();
    writer.block('private var fieldContentType: UITextContentType? {', () => {
      writer.line('switch contentType {');
      writer.indent(() => {
        for (const name of model.ir.props.contentType.values) writer.line(`case .${swiftEnumCase(name)}: return ${contentTypes[name]}`);
      });
      writer.line('}');
    });
  }
  if (model.ir.props?.returnKey?.type === 'enum') {
    const submitLabels = {
      default: '.return',
      next: '.next',
      go: '.go',
      done: '.done',
      search: '.search',
      send: '.send',
    };
    writer.blank();
    writer.block('private var fieldSubmitLabel: SubmitLabel {', () => {
      writer.line('switch returnKey {');
      writer.indent(() => {
        for (const name of model.ir.props.returnKey.values) writer.line(`case .${swiftEnumCase(name)}: return ${submitLabels[name]}`);
      });
      writer.line('}');
    });
  }
}

function emitBox(writer, model, node, part, modifiers, unwrapped = new Set()) {
  const axis = node.axis ?? 'horizontal';
  const split = axis === 'horizontal' ? partitionAddons(node.children) : null;
  if (split) {
    emitAddonRow(writer, model, node, part, modifiers, unwrapped, split);
    return;
  }
  if (axis === 'overlay' && node.children?.[0]?.slides) {
    emitSlidingMarkBox(writer, model, node, modifiers, unwrapped);
    return;
  }
  const stack = { horizontal: 'HStack', vertical: 'VStack', overlay: 'ZStack' }[axis];
  const args = [];
  const align = node.align ?? 'center';
  const horizontalAlign = model.ir.name === 'toast' && node === model.ir.structure?.root ? 'description == nil ? .center : .top' : VERTICAL[align];
  if (axis === 'horizontal') args.push(`alignment: ${horizontalAlign}`);
  if (axis === 'vertical') {
    const verticalAlign = model.present?.layer === 'dialog' && align === 'stretch' ? '.leading' : HORIZONTAL[align];
    args.push(`alignment: ${verticalAlign}`);
  }
  if (axis === 'overlay') args.push(`alignment: ${node.align === 'end' ? '.bottom' : offsetInside(node, model) ? '.leading' : '.center'}`);
  const gapProperty = axis === 'horizontal' && part && has(model, part, 'column-gap') ? 'column-gap' : 'gap';
  if (axis !== 'overlay' && part && has(model, part, gapProperty)) args.push(`spacing: ${value(part, gapProperty)} ?? 0`);
  else if (axis !== 'overlay' && (model.ir.itemsRole || model.ir.staticRole || model.ir.name === 'card' || model.ir.name === 'kbd')) args.push('spacing: 0');
  const justify = node.justify;
  const emitStack = () => {
    const singleSlot = (node.children ?? []).length === 1 && node.children[0].kind === 'slot';
    if (node.wrap === true && axis === 'horizontal' && !singleSlot) {
      const flowGap = part && has(model, part, gapProperty) ? `${value(part, gapProperty)} ?? t.spacingSm` : 't.spacingSm';
      writer.block(`WerewolfFlowLayout(spacing: ${flowGap}, verticalSpacing: t.spacingXs) {`, () => {
        for (const child of node.children ?? []) {
          emitChild(writer, model, child, { leading: false, unwrapped, stretched: false });
        }
      });
      return;
    }
    writer.block(`${stack}(${args.join(', ')}) {`, () => {
      if (axis !== 'overlay' && (justify === 'end' || (justify === 'center' && model.present))) writer.line('Spacer(minLength: 0)');
      const children = node.children ?? [];
      children.forEach((child, index) => {
        if (axis !== 'overlay' && justify === 'between' && index > 0) writer.line('Spacer(minLength: 0)');
        const firstText = children.findIndex(candidate => candidate.kind === 'text');
        const leading = firstText > -1 && index < firstText;
        if (isFlushSpacer(child) && index > 0) return;
        const flush = axis === 'horizontal' && isFlushSpacer(children[index + 1]);
        if (!flush) {
          emitChild(writer, model, child, { leading, unwrapped, stretched: stretchesChildren(node) });
          return;
        }
        // A flush spacer and the node before it share a stack with no spacing, so the row's gap only comes before a
        // later child that shows: with none, the row ends at this node. Without fixedSize the nested stack keeps the
        // height of its first measure, so wrapping text at large type sizes ends in an ellipsis.
        writer.block(`HStack(alignment: ${horizontalAlign}, spacing: 0) {`, () => {
          emitChild(writer, model, child, { leading, unwrapped });
          writer.line('Spacer(minLength: 0)');
        });
        writer.line('.fixedSize(horizontal: false, vertical: true)');
      });
      if (axis !== 'overlay' && (justify === 'start' || (justify === 'center' && model.present))) writer.line('Spacer(minLength: 0)');
    });
  };
  if (model.splitButtonRoot?.capture && part === 'root' && !node.aspectRatio) {
    emitStack();
    const overlayIdx = modifiers.findIndex((m) => m.includes('.overlay(overlayLoadingSpinner)'));
    const shadowIdx = modifiers.findIndex((m) => m.includes('.applyingShadows('));
    const cut1 = overlayIdx >= 0 ? overlayIdx + 1 : Math.floor(modifiers.length / 3);
    const cut2 = shadowIdx >= 0 ? shadowIdx : Math.floor((modifiers.length * 2) / 3);
    model.splitButtonRoot.headModifiers = modifiers.slice(0, cut1);
    model.splitButtonRoot.midModifiers = modifiers.slice(cut1, cut2);
    model.splitButtonRoot.tailModifiers = modifiers.slice(cut2);
    return;
  }
  if (node.aspectRatio) {
    writer.line('Color.clear');
    writer.indent(() => {
      writer.line('.aspectRatio(rootAspectRatio, contentMode: .fit)');
      writer.block('.overlay {', emitStack);
    });
  } else if (model.present?.layer === 'sheet' && part === 'header' && hasShowCloseButton(model)) {
    writer.block(`HStack(alignment: .top, spacing: ${value('header', 'gap')} ?? 0) {`, () => {
      emitStack();
      writer.line('Spacer(minLength: 0)');
      writer.block('if showCloseButton {', () => {
        writer.line('WerewolfSheetCloseButton { dismiss() }');
      });
    });
    writer.line('.werewolfMeasureHeight { headerHeight = $0 }');
  } else {
    emitStack();
    if (model.present?.layer === 'sheet' && part === 'header') {
      writer.line('.werewolfMeasureHeight { headerHeight = $0 }');
    } else if (model.present?.layer === 'sheet' && part === 'footer') {
      writer.line('.werewolfMeasureHeight { footerHeight = $0 }');
    }
  }
  for (const modifier of modifiers) writer.line(modifier);
  if (model.ir.staticRole && model.ir.props?.orientation) {
    if (node.when === 'orientation=horizontal') writer.line('.frame(maxWidth: .infinity)');
    if (model.ir.staticRole === 'item' && node.when === 'orientation=vertical') {
      writer.line('.frame(maxWidth: .infinity, alignment: .leading)');
      if (hasVerticalDivider(node, model)) writer.line('.fixedSize(horizontal: false, vertical: true)');
    }
    if (model.ir.staticRole === 'item' && axis === 'vertical' && align === 'center') {
      writer.line('.multilineTextAlignment(.center)');
    }
  }
}

// The mark is a background of the box, so it takes the box's size and never widens the item. Only the selected item
// draws it; matchedGeometryEffect moves it from the item selected before, timed by the `slides` part.
function isFlushSpacer(node) {
  return node?.kind === 'spacer' && node.flush === true && !node.when;
}

function emitSlidingMarkBox(writer, model, node, modifiers, unwrapped) {
  const [mark, content] = node.children;
  const alignment = node.align === 'end' ? '.bottom' : '.center';
  emitChild(writer, model, content, { unwrapped });
  writer.block(`.background(alignment: ${alignment}) {`, () => {
    writer.block(`ZStack(alignment: ${alignment}) {`, () => emitChild(writer, model, mark, { unwrapped }));
    writer.line(`.animation(${animationExpression(mark.slides)}, value: ${whenName(mark.when)})`);
  });
  for (const modifier of modifiers) writer.line(modifier);
}

function emitAddonRow(writer, model, node, part, modifiers, unwrapped, split) {
  model.segment = { node, part, modifiers, unwrapped, split };
  const isSegmentPadding = line => line.includes('.padding(.horizontal') || line.includes('.padding(.vertical') || line.includes('.werewolfDynamicVerticalPadding(');
  const rest = modifiers.filter(line => !isSegmentPadding(line));
  writer.block('HStack(spacing: 0) {', () => {
    writer.line('leadingSegment');
    writer.line('middleSegment');
    writer.line('trailingSegment');
  });
  for (const line of rest) writer.line(line);
}

function emitSegments(writer, model) {
  const { node, part, modifiers, unwrapped, split } = model.segment;
  const padding = modifiers.filter(line => line.includes('.padding(.horizontal') || line.includes('.padding(.vertical') || line.includes('.werewolfDynamicVerticalPadding('));
  const align = node.align ?? 'center';
  const segment = (name, body) => {
    writer.blank();
    writer.line('@ViewBuilder');
    writer.block(`private var ${name}: some View {`, body);
  };
  segment('leadingSegment', () => {
    if (split.leading.length === 0) writer.line('EmptyView()');
    for (const child of split.leading) emitChild(writer, model, child, { unwrapped });
  });
  segment('middleSegment', () => {
    const args = [`alignment: ${VERTICAL[align]}`];
    if (part && has(model, part, 'gap')) args.push(`spacing: ${value(part, 'gap')} ?? 0`);
    writer.block(`HStack(${args.join(', ')}) {`, () => {
      const firstText = split.middle.findIndex(candidate => candidate.kind === 'text');
      split.middle.forEach((child, index) => {
        emitChild(writer, model, child, { leading: firstText > -1 && index < firstText, unwrapped });
      });
    });
    for (const line of padding) writer.line(line);
    writer.line('.frame(maxWidth: .infinity, alignment: .leading)');
  });
  segment('trailingSegment', () => {
    if (split.trailing.length === 0) writer.line('EmptyView()');
    for (const child of split.trailing) emitChild(writer, model, child, { unwrapped });
  });
}

function offsetInside(node, model) {
  if (node.part && has(model, node.part, 'offset-inline-start')) return true;
  return (node.children ?? []).some(child => offsetInside(child, model));
}

function structureNodeSlots(model) {
  const names = [];
  const visit = (node) => {
    if (node.slot && model.ir.props?.[node.slot]?.type === 'node' && !names.includes(node.slot)) names.push(node.slot);
    for (const child of node.children ?? []) visit(child);
  };
  visit(model.ir.structure.root);
  return names.sort((left, right) => Number(right === 'label') - Number(left === 'label'));
}

function onAtom(toggle, states) {
  if (states.has('checked')) return 'checked';
  if (states.has('selected')) return 'selected';
  return toggle.prop;
}

function toggleAlias(model) {
  return model.toggle && model.toggleAtom !== model.toggle.prop ? model.toggleAtom : null;
}

function toggleMembers(model) {
  const skip = new Set([model.toggle.event, model.toggle.fallback, toggleAlias(model)].filter(Boolean));
  return storedMembers(model).filter(member => !skip.has(member.name));
}

function nodeForms(slots) {
  const forms = [{ generic: [], plain: [...slots] }];
  for (let count = 1; count <= slots.length; count += 1) {
    forms.push({ generic: slots.slice(0, count), plain: slots.slice(count) });
  }
  return forms;
}

function emitToggleView(writer, model) {
  const members = toggleMembers(model);
  const slots = structureNodeSlots(model);
  const prop = model.toggle.prop;
  const event = model.toggle.event;
  const hasExternalFocus = externalFocus(model);
  writer.block(`public struct ${model.typeName}: View {`, () => {
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    if (hasExternalFocus) writer.line('@FocusState private var isFocused: Bool');
    writer.line('@State private var storedChecked: Bool');
    if (model.triState) writer.line('@State private var storedIndeterminate: Bool');
    writer.line('private let isOn: Binding<Bool>?');
    writer.line(`private let ${prop}: Bool`);
    writer.line(`private let ${event}: ((Bool) -> Void)?`);
    for (const member of members) {
      if (member.name === prop) continue;
      writer.line(`private let ${member.name}: ${memberStoredType(member)}`);
    }
    writer.blank();
    const modes = [
      { id: 'binding', required: ['isOn: Binding<Bool>'] },
      { id: 'controlled', required: [`${prop}: Bool`, `${event}: @escaping (Bool) -> Void`] },
      { id: 'uncontrolled', required: [], leadingDefault: `${model.toggle.fallback ?? 'defaultChecked'}: Bool = false` },
    ];
    let first = true;
    for (const mode of modes) {
      for (const form of nodeForms(slots)) {
        const variants = mode.id === 'uncontrolled' && form.generic.length > 0 ? [true, false] : [false];
        for (const defaultFirst of variants) {
          if (!first) writer.blank();
          first = false;
          emitToggleInit(writer, model, members, mode, form, defaultFirst);
        }
      }
    }
    writer.blank();
    writer.block('private var resolvedChecked: Bool {', () => {
      writer.line('if let isOn { return isOn.wrappedValue }');
      writer.line(`if ${event} != nil { return ${prop} }`);
      writer.line('return storedChecked');
    });
    writer.blank();
    if (model.triState) {
      writer.block('private var resolvedIndeterminate: Bool {', () => {
        writer.line(`if isOn != nil || ${event} != nil { return indeterminate }`);
        writer.line('return storedIndeterminate');
      });
      writer.blank();
    }
    writer.block('private var toggleBinding: Binding<Bool> {', () => {
      writer.line('if let isOn { return isOn }');
      writer.block(`if let ${event} {`, () => {
        writer.line(`return Binding(get: { ${prop} }, set: ${event})`);
      });
      if (model.triState) writer.line('return Binding(get: { storedChecked }, set: { storedChecked = $0; storedIndeterminate = false })');
      else writer.line('return $storedChecked');
    });
    writer.blank();
    writer.block('public var body: some View {', () => {
      const args = [];
      for (const member of renderingMembers(model)) {
        if (member.name === prop || member.name === toggleAlias(model)) args.push(model.triState ? `${member.name}: resolvedChecked && !resolvedIndeterminate` : `${member.name}: resolvedChecked`);
        else if (model.triState && member.name === 'indeterminate') args.push('indeterminate: resolvedIndeterminate');
        else args.push(`${member.name}: ${memberResolvedExpr(member)}`);
      }
      if (hasExternalFocus) args.push('isFocused: isFocused');
      args.push(model.triState
        ? 'onToggle: { toggleBinding.wrappedValue = resolvedIndeterminate ? true : !toggleBinding.wrappedValue }'
        : 'onToggle: { toggleBinding.wrappedValue.toggle() }');
      writer.block('Toggle(isOn: toggleBinding) {', () => {
        writer.line(`${model.typeName}Rendering(${args.join(', ')})`);
      });
      writer.line(`.toggleStyle(${model.typeName}ToggleStyle())`);
      if (hasExternalFocus) writer.line('.focused($isFocused)');
      writer.line('.werewolfToggleTrait()');
      if (model.ir.a11y?.role === 'checkbox') {
        const mixed = model.triState ? 'resolvedIndeterminate ? strings.mixed : ' : '';
        writer.line(`.accessibilityValue(Text(${mixed}resolvedChecked ? strings.checked : strings.unchecked))`);
      } else {
        writer.line('.accessibilityValue(Text(resolvedChecked ? strings.on : strings.off))');
      }
    });
  });
  writer.blank();
}

function emitToggleInit(writer, model, members, mode, form, defaultFirst = false) {
  const prop = model.toggle.prop;
  const generics = form.generic.map(name => `${pascal(name)}: View`);
  const header = generics.length ? `public init<${generics.join(', ')}>(` : 'public init(';
  const params = [...mode.required];
  const fallback = model.toggle.fallback ?? 'defaultChecked';
  if (defaultFirst) params.push(`${fallback}: Bool`);
  for (const name of form.generic) params.push(`${name}: ${pascal(name)}`);
  if (!defaultFirst && mode.leadingDefault) params.push(mode.leadingDefault);
  const slotNames = new Set([...form.generic, ...form.plain]);
  for (const member of members) {
    if (member.name === prop || slotNames.has(member.name)) continue;
    params.push(`${member.name}: ${member.initType ?? member.type} = ${member.default}`);
  }
  if (form.generic.length > 0) {
    for (const name of form.plain) {
      const member = members.find(item => item.name === name);
      params.push(`${name}: ${member.initType ?? member.type} = ${member.default}`);
    }
  }
  writer.block(header, () => {
    params.forEach((param, index) => writer.line(`${param}${index < params.length - 1 ? ',' : ''}`));
  }, ') {');
  writer.indent(() => {
    writer.line(`self.isOn = ${mode.id === 'binding' ? 'isOn' : 'nil'}`);
    writer.line(`self.${prop} = ${mode.id === 'controlled' ? prop : 'false'}`);
    writer.line(`self.${model.toggle.event} = ${mode.id === 'controlled' ? model.toggle.event : 'nil'}`);
    writer.line(`self._storedChecked = State(initialValue: ${mode.id === 'uncontrolled' ? fallback : 'false'})`);
    if (model.triState) writer.line('self._storedIndeterminate = State(initialValue: indeterminate)');
    for (const member of members) {
      if (member.name === prop) continue;
      if (form.generic.includes(member.name)) writer.line(`self.${member.name} = AnyView(${member.name})`);
      else if (slotNames.has(member.name) && form.generic.length === 0) writer.line(`self.${member.name} = nil`);
      else writer.line(`self.${member.name} = ${member.name}`);
    }
  });
  writer.line('}');
}

function emitToggleStyle(writer, model) {
  writer.block(`private struct ${model.typeName}ToggleStyle: ToggleStyle {`, () => {
    writer.block('func makeBody(configuration: Configuration) -> some View {', () => {
      writer.line('configuration.label');
    });
  });
  writer.blank();
}

function emitHelpers(writer, text) {
  const helpers = [];
  if (text.includes('.applying(')) {
    helpers.push(() => {
      writer.line('@ViewBuilder');
      writer.block('func applying<Value, Result: View>(_ value: Value?, _ transform: (Self, Value) -> Result) -> some View {', () => {
        writer.block('if let value {', () => writer.line('transform(self, value)'), '} else {');
        writer.indent(() => writer.line('self'));
        writer.line('}');
      });
    });
  }
  if (text.includes('applyingShadows')) {
    helpers.push(() => {
      writer.block('func applyingShadows(_ layers: [WerewolfShadowLayer]?) -> some View {', () => {
        writer.line('werewolfOuterShadows(layers)');
      });
    });
  }
  if (text.includes('.keyboardFocus(')) {
    helpers.push(() => {
      writer.line('@ViewBuilder');
      writer.block('func keyboardFocus(_ focused: FocusState<Bool>.Binding) -> some View {', () => {
        writer.block('if #available(iOS 17.0, *) {', () => writer.line('self.focusable().focused(focused)'), '} else {');
        writer.indent(() => writer.line('self'));
        writer.line('}');
      });
    });
  }
  if (text.includes('.werewolfToggleTrait(')) {
    helpers.push(() => {
      writer.line('@ViewBuilder');
      writer.block('func werewolfToggleTrait() -> some View {', () => {
        writer.block('if #available(iOS 17.0, *) {', () => writer.line('self.accessibilityAddTraits(.isToggle)'), '} else {');
        writer.indent(() => writer.line('self'));
        writer.line('}');
      });
    });
  }
  if (helpers.length === 0) return;
  writer.blank();
  writer.line('private extension View {');
  writer.indent(() => {
    helpers.forEach((emitHelper, index) => {
      if (index > 0) writer.blank();
      emitHelper();
    });
  });
  writer.line('}');
}

function emitItems(source, version) {
  const { group, item } = splitItems(source);
  const groupModel = buildModel(group);
  const itemModel = buildModel(item);
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  emitEnums(writer, groupModel);
  emitItemsContext(writer, groupModel);
  emitItemsGroupView(writer, groupModel);
  emitRendering(writer, groupModel);
  emitItemsRowView(writer, itemModel);
  emitItemsItemView(writer, itemModel);
  emitButtonStyle(writer, itemModel);
  emitRendering(writer, itemModel);
  emitHelpers(writer, writer.toString());
  return { path: `${groupModel.typeName}.swift`, content: writer.toString() };
}

function statusWords(model) {
  return model.ir.a11y?.native?.value ?? null;
}

function emitStaticItems(source, version) {
  const { group, item } = splitStaticItems(source);
  const groupModel = buildModel(group);
  const itemModel = buildModel(item);
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  emitEnums(writer, groupModel);
  emitEnums(writer, itemModel);
  emitItemsContext(writer, groupModel);
  emitStaticGroupView(writer, groupModel);
  emitRendering(writer, groupModel);
  emitStaticItemView(writer, itemModel);
  if (itemModel.ir.a11y?.native?.action) emitStaticButtonStyle(writer, itemModel);
  emitRendering(writer, itemModel);
  emitHelpers(writer, writer.toString());
  return { path: `${groupModel.typeName}.swift`, content: writer.toString() };
}

function emitStaticGroupView(writer, model) {
  const members = storedMembers(model).filter(member => member.name !== 'label');
  const slot = model.slots[0];
  writer.block(`public struct ${model.typeName}<${pascal(slot)}Content: View>: View {`, () => {
    writer.line('private let label: String');
    for (const member of members) writer.line(`private let ${member.name}: ${member.type}`);
    writer.line(`private let ${slot}: ${pascal(slot)}Content`);
    writer.blank();
    writer.block('public init(', () => {
      const params = ['label: String = ""'];
      for (const member of members) params.push(`${member.name}: ${member.type} = ${member.default}`);
      params.push(`@ViewBuilder ${slot}: () -> ${pascal(slot)}Content`);
      params.forEach((param, position) => writer.line(`${param}${position < params.length - 1 ? ',' : ''}`));
    }, ') {');
    writer.indent(() => {
      writer.line('self.label = label');
      for (const member of members) writer.line(`self.${member.name} = ${member.name}`);
      writer.line(`self.${slot} = ${slot}()`);
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line(`${model.typeName}Rendering(${renderingArguments(model, members).join(', ')})`);
      writer.indent(() => {
        const inheritedArgs = (model.ir.itemsInherited ?? []).map(prop => `${prop}: ${prop}`).join(', ');
        writer.line(`.environment(\\.${itemsEnvironment(model)}, ${model.typeName}Inherited(${inheritedArgs}))`);
        writer.line('.accessibilityElement(children: .contain)');
        writer.line('.applying(label.isEmpty ? nil : label) { $0.accessibilityLabel($1) }');
      });
    });
  });
  writer.blank();
}

function emitStaticButtonStyle(writer, model) {
  writer.block(`private struct ${model.typeName}ButtonStyle: ButtonStyle {`, () => {
    writer.block('func makeBody(configuration: Configuration) -> some View {', () => {
      writer.line('configuration.label.werewolfPressScale(configuration.isPressed)');
    });
  });
  writer.blank();
}

function emitStaticItemView(writer, model) {
  const inherited = model.ir.itemsInherited ?? [];
  const action = model.ir.a11y?.native?.action ?? null;
  const eventName = action ? swiftProp(action.event) : null;
  const members = storedMembers(model).filter(member => member.state && !inherited.includes(member.name) && member.name !== action?.event);
  const slot = model.slots[0];
  const generic = `${pascal(slot)}Content`;
  const words = statusWords(model);
  const needsStrings = Boolean(words) || members.some(member => member.stringKey);
  const actionLabelMember = action?.label ? members.find(member => member.name === action.label) : null;
  const actionLabelExpr = actionLabelMember ? memberResolvedExpr(actionLabelMember) : action?.label;
  writer.block(`public struct ${model.typeName}<${generic}: View>: View {`, () => {
    writer.line(`@Environment(\\.${itemsEnvironment(model)}) private var inherited`);
    if (needsStrings) writer.line('@Environment(\\.werewolfStrings) private var strings');
    for (const member of members) writer.line(`private let ${member.name}: ${memberStoredType(member)}`);
    if (action) writer.line(`private let ${eventName}: (() -> Void)?`);
    writer.line(`private let ${slot}: ${generic}`);
    writer.blank();
    writer.block('public init(', () => {
      const params = members.map(member => `${member.name}: ${member.initType ?? member.type} = ${member.default}`);
      if (action) params.push(`${eventName}: (() -> Void)? = nil`);
      params.push(`@ViewBuilder ${slot}: () -> ${generic}`);
      params.forEach((param, position) => writer.line(`${param}${position < params.length - 1 ? ',' : ''}`));
    }, ') {');
    writer.indent(() => {
      for (const member of members) writer.line(`self.${member.name} = ${member.name}`);
      if (action) writer.line(`self.${eventName} = ${eventName}`);
      writer.line(`self.${slot} = ${slot}()`);
    });
    writer.line('}');
    writer.blank();
    if (words) {
      writer.block('private var statusWord: String {', () => {
        if (words.override) writer.line(`if !${words.override}.isEmpty { return ${words.override} }`);
        writer.line(`switch ${words.prop} {`);
        for (const [value, word] of orderedWords(model, words)) {
          const wordKey = stringKeyFor(word);
          writer.line(`case .${swiftEnumCase(value)}: return ${wordKey ? `strings.${wordKey}` : JSON.stringify(word)}`);
        }
        writer.line('default: return ""');
        writer.line('}');
      });
      writer.blank();
    }
    if (action?.label) {
      writer.block('private var accessibleStatus: String {', () => {
        writer.line(`let resolvedActionLabel = ${actionLabelExpr}`);
        if (words) {
          writer.line('if resolvedActionLabel.isEmpty { return statusWord }');
          writer.line('if statusWord.isEmpty { return resolvedActionLabel }');
          writer.line('return "\\(statusWord), \\(resolvedActionLabel)"');
        } else {
          writer.line('resolvedActionLabel');
        }
      });
      writer.blank();
    }
    writer.block('public var body: some View {', () => {
      const args = renderingMembers(model).map(member => inherited.includes(member.name) ? `${member.name}: inherited.${member.name}` : `${member.name}: ${memberResolvedExpr(member)}`);
      args.push('isPressed: false', `${slot}: ${slot}`);
      const rendering = `${model.typeName}Rendering(${args.join(', ')})`;
      if (action) {
        const condition = whenCondition(model, action.when);
        writer.block(`if let ${eventName}, ${condition} {`, () => {
          writer.block(`Button(action: ${eventName}) {`, () => writer.line(rendering));
          writer.line(`.buttonStyle(${model.typeName}ButtonStyle())`);
          writer.line('.werewolfHitArea()');
          writer.line('.accessibilityElement(children: .combine)');
          if (action.label) writer.line('.accessibilityValue(accessibleStatus)');
          else if (words) writer.line('.accessibilityValue(statusWord)');
        }, '} else {');
        writer.indent(() => {
          writer.line(rendering);
          writer.indent(() => {
            writer.line('.accessibilityElement(children: .combine)');
            if (words) writer.line('.accessibilityValue(statusWord)');
          });
        });
        writer.line('}');
      } else {
        writer.line(rendering);
        writer.indent(() => {
          writer.line('.accessibilityElement(children: .combine)');
          if (words) writer.line('.accessibilityValue(statusWord)');
        });
      }
    });
  });
  writer.blank();
}

function itemsEnvironment(model) {
  return `werewolf${pascal(model.ir.itemsBase ?? model.ir.name)}Inherited`;
}

function itemsCardsValue(model) {
  const variant = model.ir.props?.variant;
  if (!variant || !variant.values?.includes('cards')) throw unsupported(`${model.ir.name}: a list needs a variant prop with a cards value.`);
  return `.${swiftEnumCase('cards')}`;
}

function emitItemsContext(writer, model) {
  const name = `${model.typeName}Inherited`;
  const inherited = model.ir.itemsInherited ?? [];
  writer.block(`fileprivate struct ${name} {`, () => {
    for (const prop of inherited) writer.line(`let ${prop}: ${enumTypeName(model, prop)}`);
  });
  writer.blank();
  writer.block(`private struct ${name}Key: EnvironmentKey {`, () => {
    const defaults = inherited.map(prop => `${prop}: .${swiftEnumCase(String(model.ir.props[prop].default ?? model.ir.props[prop].values[0]))}`);
    writer.line(`static let defaultValue = ${name}(${defaults.join(', ')})`);
  });
  writer.blank();
  writer.block('private extension EnvironmentValues {', () => {
    writer.block(`var ${itemsEnvironment(model)}: ${name} {`, () => {
      writer.line(`get { self[${name}Key.self] }`);
      writer.line(`set { self[${name}Key.self] = newValue }`);
    });
  });
  writer.blank();
}

function emitItemsGroupView(writer, model) {
  const members = storedMembers(model).filter(member => !['label', 'selectionMode'].includes(member.name));
  const slot = model.slots[0];
  const cards = itemsCardsValue(model);
  writer.block(`public struct ${model.typeName}<${pascal(slot)}Content: View>: View {`, () => {
    writer.line('private let label: String');
    writer.line('private let selectionMode: Bool');
    for (const member of members) writer.line(`private let ${member.name}: ${member.type}`);
    writer.line(`private let ${slot}: ${pascal(slot)}Content`);
    writer.blank();
    writer.block('public init(', () => {
      const params = ['label: String'];
      for (const member of members) params.push(`${member.name}: ${member.type} = ${member.default}`);
      params.push('selectionMode: Bool = false');
      params.push(`@ViewBuilder ${slot}: () -> ${pascal(slot)}Content`);
      params.forEach((param, position) => writer.line(`${param}${position < params.length - 1 ? ',' : ''}`));
    }, ') {');
    writer.indent(() => {
      writer.line('self.label = label');
      writer.line('self.selectionMode = selectionMode');
      for (const member of members) writer.line(`self.${member.name} = ${member.name}`);
      writer.line(`self.${slot} = ${slot}()`);
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line(`${model.typeName}Rendering(${renderingArguments(model, members).join(', ')})`);
      writer.indent(() => {
        const inheritedArgs = (model.ir.itemsInherited ?? []).map(prop => `${prop}: ${prop}`).join(', ');
        writer.line(`.environment(\\.${itemsEnvironment(model)}, ${model.typeName}Inherited(${inheritedArgs}))`);
        writer.line(`.werewolfListScope(cards: variant == ${cards}, selectionMode: selectionMode)`);
        writer.line('.accessibilityElement(children: .contain)');
        writer.line('.accessibilityLabel(label)');
      });
    });
  });
  writer.blank();
}

function itemsRowMembers(model) {
  return storedMembers(model).filter(member => member.state && !(model.ir.itemsInherited ?? []).includes(member.name));
}

function emitItemsRowView(writer, model) {
  const group = model.typeName.replace(/Item$/, '');
  const members = itemsRowMembers(model);
  const slot = model.slots[0];
  const inherited = model.ir.itemsInherited ?? [];
  const generic = `${pascal(slot)}Content`;
  const hasExternalFocus = externalFocus(model);
  writer.block(`private struct ${model.typeName}Row<${generic}: View>: View {`, () => {
    writer.line('@Environment(\\.werewolfList) private var list');
    writer.line(`@Environment(\\.${itemsEnvironment(model)}) private var inherited`);
    writer.line('@Environment(\\.werewolfRowPress) private var rowPress');
    writer.line('@Environment(\\.werewolfTheme) private var t');
    if (hasExternalFocus) writer.line('@FocusState private var isFocused: Bool');
    writer.blank();
    writer.line('let action: (() -> Void)?');
    writer.line('let onSelectedChange: ((Bool) -> Void)?');
    for (const member of members) writer.line(`let ${member.name}: ${member.type}`);
    writer.line(`let ${slot}: ${generic}`);
    writer.blank();
    writer.block('private var markedLeading: AnyView? {', () => {
      writer.line('guard list.selectionMode else { return leading }');
      writer.block('return AnyView(HStack(spacing: t.spacingMd) {', () => {
        writer.line('WerewolfCheckbox(checked: selected, onCheckedChange: { _ in })');
        writer.indent(() => {
          writer.line('.allowsHitTesting(false)');
          writer.line('.accessibilityHidden(true)');
        });
        writer.line('if let leading { leading }');
      }, '})');
    });
    writer.blank();
    const styleArgs = [...members.map(member => member.name === 'leading' ? 'leading: markedLeading' : member.name === 'chevron' ? 'chevron: chevron' : `${member.name}: ${member.name}`), ...inherited.map(prop => `${prop}: inherited.${prop}`), ...(hasExternalFocus ? ['isFocused: isFocused'] : [])];
    writer.line('@ViewBuilder');
    writer.block('var body: some View {', () => {
      writer.block('if list.selectionMode {', () => {
        writer.block('Button(action: { rowPress { onSelectedChange?(!selected) } }) {', () => writer.line(slot));
        writer.line(`.buttonStyle(${model.typeName}ButtonStyle(${styleArgs.map(arg => arg.startsWith('chevron:') ? 'chevron: false' : arg).join(', ')}))`);
        if (hasExternalFocus) writer.line('.focused($isFocused)');
        writer.line('.accessibilityElement(children: .combine)');
        writer.line('.accessibilityAddTraits(selected ? .isSelected : [])');
      }, '} else if let action {');
      writer.indent(() => {
        writer.block('Button(action: { rowPress(action) }) {', () => writer.line(slot));
        writer.line(`.buttonStyle(${model.typeName}ButtonStyle(${styleArgs.join(', ')}))`);
        if (hasExternalFocus) writer.line('.focused($isFocused)');
        writer.line('.accessibilityElement(children: .combine)');
        writer.line('.accessibilityAddTraits(selected ? .isSelected : [])');
      });
      writer.block('} else {', () => {
        const args = [...members.map(member => member.name === 'leading' ? 'leading: markedLeading' : `${member.name}: ${member.name}`), ...inherited.map(prop => `${prop}: inherited.${prop}`), ...(hasExternalFocus ? ['isFocused: false'] : []), 'isInteractive: false', 'isPressed: false', `${slot}: ${slot}`];
        writer.line(`${model.typeName}Rendering(${args.join(', ')})`);
        writer.indent(() => {
          writer.line('.accessibilityElement(children: .combine)');
          writer.line('.accessibilityAddTraits(selected ? .isSelected : [])');
        });
      }, '}');
    });
  });
  writer.blank();
  void group;
}

function emitItemsItemView(writer, model) {
  const members = itemsRowMembers(model);
  const slot = model.slots[0];
  const generic = `${pascal(slot)}Content`;
  const handled = new Set(model.ir.itemsHandled ?? []);
  const objects = ['leadingActions', 'trailingActions'].filter(name => handled.has(name));
  const type = nativeObjectType(objects[0], 'swift');
  writer.block(`public struct ${model.typeName}<${generic}: View>: View {`, () => {
    writer.line('@Environment(\\.werewolfList) private var list');
    writer.line('private let action: (() -> Void)?');
    writer.line('private let onSelectedChange: ((Bool) -> Void)?');
    for (const member of members) writer.line(`private let ${member.name}: ${member.type}`);
    for (const name of objects) writer.line(`private let ${name}: ${nativeObjectType(name, 'swift')}`);
    writer.line(`private let ${slot}: ${generic}`);
    writer.blank();
    writer.block('public init(', () => {
      const params = ['action: (() -> Void)? = nil'];
      const entries = [...members.map(member => ({ name: member.name, text: `${member.name}: ${member.type} = ${member.default}` })), ...objects.map(name => ({ name, text: `${name}: ${nativeObjectType(name, 'swift')} = []` })), { name: 'onSelectedChange', text: 'onSelectedChange: ((Bool) -> Void)? = nil' }];
      entries.sort((left, right) => (left.name < right.name ? -1 : 1));
      for (const entry of entries) params.push(entry.text);
      params.push(`@ViewBuilder ${slot}: () -> ${generic}`);
      params.forEach((param, position) => writer.line(`${param}${position < params.length - 1 ? ',' : ''}`));
    }, ') {');
    writer.indent(() => {
      writer.line('self.action = action');
      writer.line('self.onSelectedChange = onSelectedChange');
      for (const member of members) writer.line(`self.${member.name} = ${member.name}`);
      for (const name of objects) writer.line(`self.${name} = ${name}`);
      writer.line(`self.${slot} = ${slot}()`);
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      const args = ['action: action', 'onSelectedChange: onSelectedChange', ...members.map(member => `${member.name}: ${member.name}`), `${slot}: ${slot}`];
      writer.line(`${model.typeName}Row(${args.join(', ')})`);
      writer.indent(() => {
        writer.line('.werewolfSwipeActions(leading: list.selectionMode ? [] : leadingActions, trailing: list.selectionMode ? [] : trailingActions)');
      });
    });
  });
  void type;
  writer.blank();
}

function checklistToken(ir, part, property, state = 'default') {
  const row = ir.combinations.find((entry) => entry.state === state);
  const binding = row?.bindings.findLast((entry) => entry.part === part && entry.property === property);
  if (!binding) throw new Error(`${ir.name}: missing ${state} binding ${part}.${property}`);
  return tokenReference(binding.token, 'swift');
}

function emitChecklist(ir, version) {
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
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

  writer.block('private struct WerewolfChecklistInherited {', () => {
    writer.line('let readOnly: Bool');
  });
  writer.blank();
  writer.block('private struct WerewolfChecklistInheritedKey: EnvironmentKey {', () => {
    writer.line('static let defaultValue = WerewolfChecklistInherited(readOnly: false)');
  });
  writer.blank();
  writer.block('extension EnvironmentValues {', () => {
    writer.block('fileprivate var werewolfChecklistInherited: WerewolfChecklistInherited {', () => {
      writer.line('get { self[WerewolfChecklistInheritedKey.self] }');
      writer.line('set { self[WerewolfChecklistInheritedKey.self] = newValue }');
    });
  });
  writer.blank();

  writer.block('public struct WerewolfChecklist<TitleContent: View, ItemsContent: View>: View {', () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('private let title: TitleContent');
    writer.line('private let description: String');
    writer.line('private let showProgress: Bool');
    writer.line('private let progressLabel: String');
    writer.line('private let completedCount: Int');
    writer.line('private let totalCount: Int');
    writer.line('private let readOnly: Bool');
    writer.line('private let items: ItemsContent');
    writer.blank();
    writer.block('private var rootFontFamily: String {', () => {
      writer.line('// werewolf:property=root.font-family');
      writer.line(`return ${rootFontFamily}`);
    });
    writer.blank();
    writer.block('private var rootGap: CGFloat {', () => {
      writer.line('// werewolf:property=root.gap');
      writer.line(`return ${rootGap}`);
    });
    writer.blank();
    writer.block('private var headerGap: CGFloat {', () => {
      writer.line('// werewolf:property=header.gap');
      writer.line(`return ${headerGap}`);
    });
    writer.blank();
    writer.block('private var titleFontSize: CGFloat {', () => {
      writer.line('// werewolf:property=title.font-size');
      writer.line(`return ${titleFontSize}`);
    });
    writer.blank();
    writer.block('private var titleFontWeight: Double {', () => {
      writer.line('// werewolf:property=title.font-weight');
      writer.line(`return ${titleFontWeight}`);
    });
    writer.blank();
    writer.block('private var titleColor: Color {', () => {
      writer.line('// werewolf:property=title.color');
      writer.line(`return ${titleColor}`);
    });
    writer.blank();
    writer.block('private var descriptionFontSize: CGFloat {', () => {
      writer.line('// werewolf:property=description.font-size');
      writer.line(`return ${descriptionFontSize}`);
    });
    writer.blank();
    writer.block('private var descriptionColor: Color {', () => {
      writer.line('// werewolf:property=description.color');
      writer.line(`return ${descriptionColor}`);
    });
    writer.blank();
    writer.block('public init(', () => {
      writer.line('@ViewBuilder title: () -> TitleContent,');
      writer.line('description: String = "",');
      writer.line('showProgress: Bool = true,');
      writer.line('progressLabel: String = "",');
      writer.line('completedCount: Int = 0,');
      writer.line('totalCount: Int = 0,');
      writer.line('readOnly: Bool = false,');
      writer.line('@ViewBuilder items: () -> ItemsContent');
    }, ') {');
    writer.indent(() => {
      writer.line('self.title = title()');
      writer.line('self.description = description');
      writer.line('self.showProgress = showProgress');
      writer.line('self.progressLabel = progressLabel');
      writer.line('self.completedCount = completedCount');
      writer.line('self.totalCount = totalCount');
      writer.line('self.readOnly = readOnly');
      writer.line('self.items = items()');
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.block('VStack(alignment: .leading, spacing: rootGap) {', () => {
        writer.block('VStack(alignment: .leading, spacing: headerGap) {', () => {
          writer.block('WerewolfTightVStack {', () => {
            writer.line('title');
            writer.indent(() => {
              writer.line('.werewolfFont(.sans, size: titleFontSize, weight: WerewolfFonts.weight(forToken: titleFontWeight))');
              writer.line('.foregroundStyle(titleColor)');
              writer.line('.fixedSize(horizontal: false, vertical: true)');
              writer.line('.accessibilityAddTraits(.isHeader)');
            });
            writer.block('if !description.isEmpty {', () => {
              writer.line('Text(description)');
              writer.indent(() => {
                writer.line('.werewolfFont(.sans, size: descriptionFontSize, weight: .regular)');
                writer.line('.foregroundStyle(descriptionColor)');
                writer.line('.fixedSize(horizontal: false, vertical: true)');
              });
            });
          });
          writer.block('if showProgress && totalCount > 0 {', () => {
            writer.line('WerewolfProgress(value: Double(completedCount), label: AnyView(Text(progressLabel.isEmpty ? "\\(completedCount)/\\(totalCount)" : progressLabel)), max: Double(totalCount), size: .sm)');
          });
        });
        writer.block('VStack(alignment: .leading, spacing: 0) {', () => {
          writer.line('items');
        });
      });
      writer.line('.werewolfFont(.sans, weight: .regular)');
      writer.line('.environment(\\.werewolfChecklistInherited, WerewolfChecklistInherited(readOnly: readOnly))');
      writer.line('.accessibilityElement(children: .contain)');
    });
  });
  writer.blank();

  writer.block('public struct WerewolfChecklistItem<LabelContent: View>: View {', () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.werewolfIcons) private var werewolfIcons');
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.line('@Environment(\\.werewolfChecklistInherited) private var inherited');
    writer.line('private let motion = WerewolfMotion()');
    writer.line('private let first: Bool');
    writer.line('private let last: Bool');
    writer.line('private let checked: Bool');
    writer.line('private let onCheckedChange: ((Bool) -> Void)?');
    writer.line('private let disabled: Bool');
    writer.line('private let itemDescription: String');
    writer.line('private let statusLabel: String');
    writer.line('private let action: AnyView?');
    writer.line('private let label: LabelContent');
    writer.blank();
    writer.block('public init(', () => {
      writer.line('first: Bool = false,');
      writer.line('last: Bool = false,');
      writer.line('checked: Bool = false,');
      writer.line('onCheckedChange: ((Bool) -> Void)? = nil,');
      writer.line('disabled: Bool = false,');
      writer.line('itemDescription: String = "",');
      writer.line('statusLabel: String = "",');
      writer.line('action: AnyView? = nil,');
      writer.line('@ViewBuilder label: () -> LabelContent');
    }, ') {');
    writer.indent(() => {
      writer.line('self.first = first');
      writer.line('self.last = last');
      writer.line('self.checked = checked');
      writer.line('self.onCheckedChange = onCheckedChange');
      writer.line('self.disabled = disabled');
      writer.line('self.itemDescription = itemDescription');
      writer.line('self.statusLabel = statusLabel');
      writer.line('self.action = action');
      writer.line('self.label = label()');
    });
    writer.line('}');
    writer.blank();
    writer.block('private var statusWord: String {', () => {
      writer.line('if !statusLabel.isEmpty { return statusLabel }');
      writer.line('return checked ? strings.done : strings.notDone');
    });
    writer.blank();
    writer.block('private var itemGap: CGFloat {', () => {
      writer.line('// werewolf:property=item.gap');
      writer.line(`return ${itemGap}`);
    });
    writer.blank();
    writer.block('private var itemPaddingBlock: CGFloat {', () => {
      writer.line('// werewolf:property=item.padding-block');
      writer.line(`return ${itemPaddingBlock}`);
    });
    writer.blank();
    writer.block('private var itemBorderTopWidth: CGFloat {', () => {
      writer.line('// werewolf:property=item.border-top-width');
      writer.line(`return ${itemBorderWidth}`);
    });
    writer.blank();
    writer.block('private var itemBorderColor: Color {', () => {
      writer.line('// werewolf:property=item.border-color');
      writer.line(`return ${itemBorderColor}`);
    });
    writer.blank();
    writer.block('private var iconColor: Color {', () => {
      writer.line('// werewolf:property=icon.color');
      writer.line('// werewolf:state=completed');
      writer.block('if checked {', () => {
        writer.line(`return ${iconCompletedColor}`);
      });
      writer.line('// werewolf:state=default');
      writer.line(`return ${iconColor}`);
    });
    writer.blank();
    writer.block('private var labelFontSize: CGFloat {', () => {
      writer.line('// werewolf:property=label.font-size');
      writer.line(`return ${labelFontSize}`);
    });
    writer.blank();
    writer.block('private var labelFontWeight: Double {', () => {
      writer.line('// werewolf:property=label.font-weight');
      writer.line(`return ${labelFontWeight}`);
    });
    writer.blank();
    writer.block('private var labelColor: Color {', () => {
      writer.line('// werewolf:property=label.color');
      writer.line('// werewolf:state=completed');
      writer.block('if checked {', () => {
        writer.line(`return ${labelCompletedColor}`);
      });
      writer.line('// werewolf:state=default');
      writer.line(`return ${labelColor}`);
    });
    writer.blank();
    writer.block('private var labelTransitionDuration: TimeInterval {', () => {
      writer.line('// werewolf:property=label.transition-duration');
      writer.line(`return ${labelDuration}`);
    });
    writer.blank();
    writer.block('private var labelTransitionTimingFunction: WerewolfEasing {', () => {
      writer.line('// werewolf:property=label.transition-timing-function');
      writer.line(`return ${labelEasing}`);
    });
    writer.blank();
    writer.block('private var itemDescriptionFontSize: CGFloat {', () => {
      writer.line('// werewolf:property=itemDescription.font-size');
      writer.line(`return ${itemDescFontSize}`);
    });
    writer.blank();
    writer.block('private var itemDescriptionColor: Color {', () => {
      writer.line('// werewolf:property=itemDescription.color');
      writer.line(`return ${itemDescColor}`);
    });
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.block('VStack(alignment: .leading, spacing: 0) {', () => {
        writer.block('if !first {', () => {
          writer.line('Rectangle().fill(itemBorderColor).frame(height: itemBorderTopWidth).accessibilityHidden(true)');
        });
        writer.block('HStack(alignment: .center, spacing: itemGap) {', () => {
          writer.block('if inherited.readOnly {', () => {
            writer.line('mainContent');
            writer.indent(() => {
              writer.line('.accessibilityElement(children: .combine)');
              writer.line('.accessibilityValue(Text(statusWord))');
            });
          }, '} else {');
          writer.indent(() => {
            writer.block('Button(action: { onCheckedChange?(!checked) }) {', () => {
              writer.line('mainContent');
              writer.indent(() => writer.line('.werewolfRowHitArea()'));
            });
            writer.line('.buttonStyle(.plain)');
            writer.line('.disabled(disabled)');
            writer.line('.accessibilityElement(children: .combine)');
            writer.line('.accessibilityValue(Text(checked ? strings.checked : strings.unchecked))');
            writer.line('.werewolfToggleTrait()');
          });
          writer.line('}');
          writer.line('Spacer(minLength: 0)');
          writer.block('if let action, !checked {', () => {
            writer.line('action');
          });
        });
        writer.line('.padding(.top, first ? 0 : itemPaddingBlock)');
        writer.line('.padding(.bottom, last ? 0 : itemPaddingBlock)');
      });
    });
    writer.blank();
    writer.block('private var mainContent: some View {', () => {
      writer.block('HStack(alignment: .top, spacing: itemGap) {', () => {
        writer.block('if inherited.readOnly {', () => {
          writer.block('Group {', () => {
            writer.block('if checked {', () => {
              writer.line('werewolfIcons.circleCheckFilled.resizable().scaledToFit().werewolfIconMdFrame().foregroundStyle(iconColor)');
            }, '} else {');
            writer.indent(() => {
              writer.line('werewolfIcons.circleDashed.resizable().scaledToFit().werewolfIconMdFrame().foregroundStyle(iconColor)');
            });
            writer.line('}');
          });
          writer.line('.accessibilityHidden(true)');
        }, '} else {');
        writer.indent(() => {
          writer.line('WerewolfCheckbox(checked: checked, onCheckedChange: { onCheckedChange?($0) })');
          writer.indent(() => {
            writer.line('.disabled(disabled)');
            writer.line('.allowsHitTesting(false)');
            writer.line('.accessibilityHidden(true)');
          });
        });
        writer.line('}');
        writer.block('WerewolfTightVStack(compact: true) {', () => {
          writer.line('label');
          writer.indent(() => {
            writer.line('.werewolfFont(.sans, size: labelFontSize, weight: WerewolfFonts.weight(forToken: labelFontWeight))');
            writer.line('.foregroundStyle(labelColor)');
            writer.line('.fixedSize(horizontal: false, vertical: true)');
            writer.line('.animation(motion.animation(labelTransitionTimingFunction, duration: labelTransitionDuration), value: checked)');
          });
          writer.block('if !itemDescription.isEmpty {', () => {
            writer.line('Text(itemDescription)');
            writer.indent(() => {
              writer.line('.werewolfFont(.sans, size: itemDescriptionFontSize, weight: .regular)');
              writer.line('.foregroundStyle(itemDescriptionColor)');
              writer.line('.fixedSize(horizontal: false, vertical: true)');
            });
          });
        });
      });
    });
  });
  writer.blank();
  emitHelpers(writer, writer.toString());
  return { path: 'WerewolfChecklist.swift', content: writer.toString() };
}

function chartBinding(ir, state, part, property, fallback) {
  const row = ir.combinations?.find((item) => item.state === state);
  const found = row?.bindings?.find((binding) => binding.part === part && binding.property === property);
  return found?.token ? tokenReference(found.token, { platform: 'swift' }) : fallback;
}

function emitChart(ir, version) {
  const typeName = publicType(ir.name);
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();

  writer.block(`public struct ${typeName}: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.line('private var motion = WerewolfMotion()');
    writer.line('@Environment(\\.dynamicTypeSize) private var dynamicTypeSize');
    writer.line('@Environment(\\.accessibilityDifferentiateWithoutColor) private var differentiateWithoutColor');
    writer.line('private let type: WerewolfChartType');
    writer.line('private let label: String');
    writer.line('private let data: WerewolfChartData');
    writer.line('private let description: String?');
    writer.line('private let height: CGFloat?');
    writer.line('private let legend: Bool?');
    writer.line('private let interactive: Bool?');
    writer.line('private let pending: Bool');
    writer.line('private let haptics: Bool');
    writer.line('private let hiddenSeries: [String]?');
    writer.line('private let defaultHiddenSeries: [String]');
    writer.line('private let onHiddenSeriesChange: (([String]) -> Void)?');
    writer.line('private let labels: WerewolfChartLabels?');
    writer.line('private let locale: Locale');
    writer.line('private let formatValue: ((Double, String) -> String)?');
    writer.line('private let xScale: WerewolfChartXScale');
    writer.line('private let formatX: ((Double) -> String)?');
    writer.line('private let domain: WerewolfChartSpan?');
    writer.line('private let axes: Bool');
    writer.line('private let grid: Bool?');
    writer.line('private let stack: WerewolfChartStack');
    writer.line('private let orientation: WerewolfChartOrientation');
    writer.line('private let layout: WerewolfChartLayout');
    writer.line('@State private var internalHidden: [String]');
    writer.line('@State private var inspected: Int? = nil');
    writer.blank();
    writer.block('public init(', () => {
      writer.line('type: WerewolfChartType,');
      writer.line('label: String,');
      writer.line('data: WerewolfChartData,');
      writer.line('description: String? = nil,');
      writer.line('height: CGFloat? = nil,');
      writer.line('legend: Bool? = nil,');
      writer.line('interactive: Bool? = nil,');
      writer.line('pending: Bool = false,');
      writer.line('haptics: Bool = true,');
      writer.line('hiddenSeries: [String]? = nil,');
      writer.line('defaultHiddenSeries: [String] = [],');
      writer.line('onHiddenSeriesChange: (([String]) -> Void)? = nil,');
      writer.line('labels: WerewolfChartLabels? = nil,');
      writer.line('locale: Locale = .current,');
      writer.line('formatValue: ((Double, String) -> String)? = nil,');
      writer.line('xScale: WerewolfChartXScale = .category,');
      writer.line('formatX: ((Double) -> String)? = nil,');
      writer.line('domain: WerewolfChartSpan? = nil,');
      writer.line('axes: Bool = true,');
      writer.line('grid: Bool? = nil,');
      writer.line('stack: WerewolfChartStack = .none,');
      writer.line('orientation: WerewolfChartOrientation = .vertical,');
      writer.line('layout: WerewolfChartLayout = .grouped');
    }, ') {');
    writer.indent(() => {
      for (const field of ['type', 'label', 'data', 'description', 'height', 'legend', 'interactive', 'pending', 'haptics', 'hiddenSeries', 'defaultHiddenSeries', 'onHiddenSeriesChange', 'labels', 'locale', 'formatValue', 'xScale', 'formatX', 'domain', 'axes', 'grid', 'stack', 'orientation', 'layout']) {
        writer.line(`self.${field} = ${field}`);
      }
      writer.line('self._internalHidden = State(initialValue: defaultHiddenSeries)');
    });
    writer.line('}');
    writer.blank();

    writer.line('private var currentHidden: [String] { hiddenSeries ?? internalHidden }');
    writer.line('private var hiddenSet: Set<String> { Set(currentHidden) }');
    writer.line('private var resolvedHeight: CGFloat { height ?? CGFloat(WerewolfChartModel.defaultHeight(type)) }');
    writer.line('private var resolvedInteractive: Bool { interactive ?? (type != .sparkline) }');
    writer.line('private var resolvedGrid: Bool { grid ?? axes }');
    writer.block('private var resolvedLegend: Bool {', () => {
      writer.line('if let legend { return legend }');
      writer.line('if type == .sparkline { return false }');
      writer.line('if type == .bar, case let .rows(_, series) = data, series.count <= 1 { return false }');
      writer.line('return true');
    });
    writer.blank();
    writer.block('private func toggleSeries(_ id: String) {', () => {
      writer.line('var next = currentHidden');
      writer.line('if let index = next.firstIndex(of: id) { next.remove(at: index) } else { next.append(id) }');
      writer.line('if hiddenSeries == nil { internalHidden = next }');
      writer.line('onHiddenSeriesChange?(next)');
    });
    writer.blank();
    writer.block('private var style: WerewolfChartStyle {', () => {
      writer.line('_ = t.fontFamilySans');
      writer.line('return WerewolfChartStyle.resolve(');
      writer.indent(() => {
        writer.line('theme: t,');
        writer.line(`rootFontSize: ${chartBinding(ir, 'default', 'root', 'font-size', 't.fontSizeSm')},`);
        writer.line(`rootColor: ${chartBinding(ir, 'default', 'root', 'color', 't.colorTextPrimary')},`);
        writer.line(`rootGap: ${chartBinding(ir, 'default', 'root', 'gap', 't.spacingMd')},`);
        writer.line(`plotPendingOpacity: ${chartBinding(ir, 'loading', 'plot', 'opacity', 't.opacityPending')}`);
      });
      writer.line(')');
    });
    writer.blank();
    writer.line('private var resolvedLabels: WerewolfChartLabels { labels ?? WerewolfChartLabels(strings: strings) }');
    writer.blank();
    writer.block('private var currentReadout: WerewolfChartReadout? {', () => {
      writer.block('if case let .rows(rows, series) = data {', () => {
        writer.line('guard let index = inspected, rows.indices.contains(index) else { return nil }');
        writer.line('return WerewolfChartModel.readout(row: rows[index], series: series, hidden: hiddenSet, labels: resolvedLabels) { value, id in');
        writer.line('    WerewolfChartFormatting.formatNumber(value, id: id, formatValue: formatValue, locale: locale)');
        writer.line('}');
      });
      writer.block('if case let .parts(items) = data {', () => {
        writer.line('return WerewolfChartFormatting.partReadout(items: items, inspected: inspected, labels: resolvedLabels, locale: locale, formatValue: formatValue)');
      });
      writer.line('return nil');
    });
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line('// werewolf:state=default');
      writer.line('let s = style');
      writer.line('let state = WerewolfChartModel.state(type: type, label: label, data: data, height: Double(resolvedHeight), xScale: xScale, domain: domain, stack: stack, layout: layout, hidden: hiddenSet)');
      writer.block('VStack(alignment: .leading, spacing: s.rootGap) {', () => {
        writer.block('if type != .sparkline {', () => {
          writer.block('VStack(alignment: .leading, spacing: s.legendItemGap) {', () => {
            writer.block('if let readout = currentReadout {', () => {
              writer.line('Text(readout.title)');
              writer.indent(() => {
                writer.line('.werewolfFont(.sans, size: s.readoutLabelFontSize, weight: .regular)');
                writer.line('.foregroundStyle(s.readoutLabelColor)');
                writer.line('.lineLimit(dynamicTypeSize.isAccessibilitySize ? nil : 1)');
              });
              writer.block('WerewolfFlowLayout(spacing: s.legendGap, verticalSpacing: s.legendItemGap) {', () => {
                writer.block('ForEach(readout.entries, id: \\.id) { entry in', () => {
                  writer.line('Text("\\(entry.label): \\(entry.value)")');
                  writer.indent(() => {
                    writer.line('.werewolfFont(.mono, size: s.readoutValueFontSize, weight: .medium)');
                    writer.line('.monospacedDigit()');
                    writer.line('.foregroundStyle(s.readoutValueColor)');
                    writer.line('.fixedSize(horizontal: false, vertical: true)');
                  });
                });
              });
            });
            writer.block('else {', () => {
              writer.line('Text(" ")');
              writer.indent(() => {
                writer.line('.werewolfFont(.sans, size: s.readoutLabelFontSize, weight: .regular)');
                writer.line('.accessibilityHidden(true)');
              });
              writer.line('Text(" ")');
              writer.indent(() => {
                writer.line('.werewolfFont(.mono, size: s.readoutValueFontSize, weight: .medium)');
                writer.line('.accessibilityHidden(true)');
              });
            });
          });
          writer.line('.frame(maxWidth: .infinity, alignment: .leading)');
          writer.line('.animation(motion.animation(s.readoutEasing, duration: s.readoutDuration), value: inspected)');
        });
        writer.block('Group {', () => {
          writer.block('if case let .invalid(detail) = state {', () => {
            writer.line('Text("\\(resolvedLabels.invalid): \\(detail)").werewolfFont(.sans, size: s.rootFontSize, weight: .regular).foregroundStyle(s.invalidColor).fixedSize(horizontal: false, vertical: true).frame(maxWidth: .infinity, minHeight: resolvedHeight)');
          });
          writer.block('else if let message = WerewolfChartModel.emptyMessage(state, labels: resolvedLabels) {', () => {
            writer.line('Text(message).werewolfFont(.sans, size: s.rootFontSize, weight: .regular).foregroundStyle(s.plotAxisColor).fixedSize(horizontal: false, vertical: true).frame(maxWidth: .infinity, minHeight: resolvedHeight)');
          });
          writer.block('else {', () => {
            writer.line('WerewolfChartPlotView(type: type, label: label, data: data, hidden: hiddenSet, height: resolvedHeight, interactive: resolvedInteractive, haptics: haptics, pending: pending, locale: locale, labels: resolvedLabels, formatValue: formatValue, xScale: xScale, formatX: formatX, domain: domain, axes: axes, grid: resolvedGrid, stack: stack, orientation: orientation, layout: layout, style: s, inspected: $inspected)');
          });
        });
        writer.line('.opacity(pending ? s.plotPendingOpacity : 1)');
        writer.line('.animation(motion.animation(s.pendingEasing, duration: s.pendingDuration), value: pending)');
        writer.block('if resolvedLegend {', () => {
          writer.block('if case let .rows(_, series) = data {', () => {
            writer.line('let distinguish = series.count > WerewolfChartModel.patternThreshold || differentiateWithoutColor');
            writer.block('if dynamicTypeSize.isAccessibilitySize {', () => {
              writer.block('VStack(alignment: .leading, spacing: s.legendGap) {', () => {
                writer.block('ForEach(Array(series.enumerated()), id: \\.element.id) { index, item in', () => {
                  writer.line('WerewolfChartLegendItem(type: type, label: item.label, paletteIndex: index, comparison: item.comparison, distinguish: distinguish, hidden: hiddenSet.contains(item.id), style: s, onToggle: { toggleSeries(item.id) })');
                });
              });
            });
            writer.block('else {', () => {
              writer.block('WerewolfFlowLayout(spacing: s.legendGap) {', () => {
                writer.block('ForEach(Array(series.enumerated()), id: \\.element.id) { index, item in', () => {
                  writer.line('WerewolfChartLegendItem(type: type, label: item.label, paletteIndex: index, comparison: item.comparison, distinguish: distinguish, hidden: hiddenSet.contains(item.id), style: s, onToggle: { toggleSeries(item.id) })');
                });
              });
            });
          });
        });
        writer.block('if case let .parts(items) = data {', () => {
          writer.line('let coloredCount = items.filter { $0.role != .other }.count');
          writer.line('let distinguish = coloredCount > WerewolfChartModel.patternThreshold || differentiateWithoutColor');
          writer.line('let shares = WerewolfChartGeometry.normalizedShares(items.map { $0.value })');
          writer.block('VStack(alignment: .leading, spacing: s.legendGap) {', () => {
            writer.block('ForEach(Array(items.enumerated()), id: \\.element.id) { index, item in', () => {
              writer.line('let pIndex = item.role == .other ? -1 : items.prefix(index).filter { $0.role != .other }.count');
              writer.line('let valueStr = WerewolfChartFormatting.formatNumber(item.value, id: item.id, formatValue: formatValue, locale: locale)');
              writer.line('let shareStr = WerewolfChartFormatting.formatPercent((shares[index] ?? 0) / 100.0, locale: locale)');
              writer.line('WerewolfChartLegendItem(type: type, label: item.label, valueText: valueStr, shareText: shareStr, paletteIndex: max(0, pIndex), distinguish: distinguish, isOther: item.role == .other, style: s)');
            });
          });
        });
      });
      writer.line('.foregroundStyle(s.rootColor)');
    });
  });
  writer.blank();
  return { path: `${typeName}.swift`, content: writer.toString() };
}

function messageBubbleToken(ir, part, property, variant = undefined) {
  const combination = ir.combinations.find((entry) => entry.state === 'default' && (variant === undefined || entry.variant === variant)) ?? ir.combinations[0];
  const binding = combination?.bindings.find((entry) => entry.part === part && entry.property === property);
  if (!binding) return null;
  if (binding.expr) return emitExpression(binding.expr, { platform: 'swift', tokens: ANY_TOKEN });
  return tokenReference(binding.token, { platform: 'swift', type: binding.type });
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
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();

  writer.block('public enum WerewolfMessageBubbleSide {', () => {
    writer.line('case start');
    writer.line('case end');
  });
  writer.blank();

  writer.block('public enum WerewolfMessageBubbleVariant {', () => {
    writer.line('case `default`');
    writer.line('case accent');
    writer.line('case plain');
  });
  writer.blank();

  writer.block('public enum WerewolfMessageBubbleStatus {', () => {
    writer.line('case sending');
    writer.line('case sent');
    writer.line('case delivered');
    writer.line('case read');
    writer.line('case failed');
  });
  writer.blank();

  writer.block('public struct WerewolfMessageReaction: Equatable {', () => {
    writer.line('public var emoji: String');
    writer.line('public var count: Int');
    writer.line('public var reacted: Bool');
    writer.blank();
    writer.block('public init(emoji: String, count: Int, reacted: Bool = false) {', () => {
      writer.line('self.emoji = emoji');
      writer.line('self.count = count');
      writer.line('self.reacted = reacted');
    });
  });
  writer.blank();

  writer.block('public struct WerewolfMessageBubbleLabels: Equatable {', () => {
    writer.line('public var sending: String');
    writer.line('public var sent: String');
    writer.line('public var delivered: String');
    writer.line('public var read: String');
    writer.line('public var failed: String');
    writer.line('public var retry: String');
    writer.line('public var edited: String');
    writer.line('public var pinned: String');
    writer.line('public var forwarded: String');
    writer.blank();
    writer.block('public init(', () => {
      writer.line('sending: String = WerewolfStrings.default.messageSending,');
      writer.line('sent: String = WerewolfStrings.default.messageSent,');
      writer.line('delivered: String = WerewolfStrings.default.messageDelivered,');
      writer.line('read: String = WerewolfStrings.default.messageRead,');
      writer.line('failed: String = WerewolfStrings.default.messageFailed,');
      writer.line('retry: String = WerewolfStrings.default.retry,');
      writer.line('edited: String = WerewolfStrings.default.messageEdited,');
      writer.line('pinned: String = WerewolfStrings.default.messagePinned,');
      writer.line('forwarded: String = WerewolfStrings.default.messageForwarded');
    }, ') {');
    writer.indent(() => {
      writer.line('self.sending = sending');
      writer.line('self.sent = sent');
      writer.line('self.delivered = delivered');
      writer.line('self.read = read');
      writer.line('self.failed = failed');
      writer.line('self.retry = retry');
      writer.line('self.edited = edited');
      writer.line('self.pinned = pinned');
      writer.line('self.forwarded = forwarded');
    });
    writer.line('}');
    writer.blank();
    writer.block('public init(strings: WerewolfStrings) {', () => {
      writer.line('self.init(');
      writer.indent(() => {
        writer.line('sending: strings.messageSending,');
        writer.line('sent: strings.messageSent,');
        writer.line('delivered: strings.messageDelivered,');
        writer.line('read: strings.messageRead,');
        writer.line('failed: strings.messageFailed,');
        writer.line('retry: strings.retry,');
        writer.line('edited: strings.messageEdited,');
        writer.line('pinned: strings.messagePinned,');
        writer.line('forwarded: strings.messageForwarded');
      });
      writer.line(')');
    });
  });
  writer.blank();

  writer.block(`public struct ${typeName}<Content: View>: View {`, () => {
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.blank();
    writer.line('private let value: String?');
    writer.line('private let side: WerewolfMessageBubbleSide');
    writer.line('private let variant: WerewolfMessageBubbleVariant');
    writer.line('private let author: AnyView?');
    writer.line('private let avatar: AnyView?');
    writer.line('private let time: AnyView?');
    writer.line('private let status: WerewolfMessageBubbleStatus?');
    writer.line('private let onRetry: (() -> Void)?');
    writer.line('private let edited: Bool');
    writer.line('private let pinned: Bool');
    writer.line('private let forwarded: Bool');
    writer.line('private let grouped: Bool');
    writer.line('private let reactions: [WerewolfMessageReaction]');
    writer.line('private let onReactionToggle: ((String) -> Void)?');
    writer.line('private let labels: WerewolfMessageBubbleLabels?');
    writer.line('private let content: Content');
    writer.blank();
    writer.block('public init(', () => {
      writer.line('value: String? = nil,');
      writer.line('side: WerewolfMessageBubbleSide = .start,');
      writer.line('variant: WerewolfMessageBubbleVariant = .default,');
      writer.line('author: AnyView? = nil,');
      writer.line('avatar: AnyView? = nil,');
      writer.line('time: AnyView? = nil,');
      writer.line('status: WerewolfMessageBubbleStatus? = nil,');
      writer.line('onRetry: (() -> Void)? = nil,');
      writer.line('edited: Bool = false,');
      writer.line('pinned: Bool = false,');
      writer.line('forwarded: Bool = false,');
      writer.line('grouped: Bool = false,');
      writer.line('reactions: [WerewolfMessageReaction] = [],');
      writer.line('onReactionToggle: ((String) -> Void)? = nil,');
      writer.line('labels: WerewolfMessageBubbleLabels? = nil,');
      writer.line('@ViewBuilder content: () -> Content');
    }, ') {');
    writer.indent(() => {
      writer.line('self.value = value');
      writer.line('self.side = side');
      writer.line('self.variant = variant');
      writer.line('self.author = author');
      writer.line('self.avatar = avatar');
      writer.line('self.time = time');
      writer.line('self.status = status');
      writer.line('self.onRetry = onRetry');
      writer.line('self.edited = edited');
      writer.line('self.pinned = pinned');
      writer.line('self.forwarded = forwarded');
      writer.line('self.grouped = grouped');
      writer.line('self.reactions = reactions');
      writer.line('self.onReactionToggle = onReactionToggle');
      writer.line('self.labels = labels');
      writer.line('self.content = content()');
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line(`${typeName}Rendering(`);
      writer.indent(() => {
        writer.line('value: value, side: side, variant: variant, author: author, avatar: avatar, time: time,');
        writer.line('status: status, onRetry: onRetry, edited: edited, pinned: pinned, forwarded: forwarded,');
        writer.line('grouped: grouped, reactions: reactions, onReactionToggle: onReactionToggle, labels: labels ?? WerewolfMessageBubbleLabels(strings: strings), content: content');
      });
      writer.line(')');
    });
  });
  writer.blank();

  writer.block(`private struct ${typeName}Rendering<Content: View>: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.werewolfIcons) private var werewolfIcons');
    writer.line('@State private var appeared = false');
    writer.line('private let motion = WerewolfMotion()');
    writer.blank();
    writer.line('let value: String?');
    writer.line('let side: WerewolfMessageBubbleSide');
    writer.line('let variant: WerewolfMessageBubbleVariant');
    writer.line('let author: AnyView?');
    writer.line('let avatar: AnyView?');
    writer.line('let time: AnyView?');
    writer.line('let status: WerewolfMessageBubbleStatus?');
    writer.line('let onRetry: (() -> Void)?');
    writer.line('let edited: Bool');
    writer.line('let pinned: Bool');
    writer.line('let forwarded: Bool');
    writer.line('let grouped: Bool');
    writer.line('let reactions: [WerewolfMessageReaction]');
    writer.line('let onReactionToggle: ((String) -> Void)?');
    writer.line('let labels: WerewolfMessageBubbleLabels');
    writer.line('let content: Content');
    writer.blank();
    writer.line('private var hasFooter: Bool { time != nil || status != nil || edited || pinned }');
    writer.line('private var hasInteractiveChildren: Bool { (onReactionToggle != nil && !reactions.isEmpty) || (status == .failed && onRetry != nil) }');
    writer.blank();
    writer.block('var body: some View {', () => {
      writer.line(`let _ = ${rootFontFamily}`);
      writer.block(`HStack(alignment: .top, spacing: ${rootGap}) {`, () => {
        writer.block('if side == .end {', () => {
          writer.block('if variant != .plain {', () => {
            writer.line('Spacer(minLength: t.spacing3xl)');
          });
          writer.line('bodyColumn');
          writer.line('avatarColumn');
        });
        writer.block('else {', () => {
          writer.line('avatarColumn');
          writer.line('bodyColumn');
          writer.block('if variant != .plain {', () => {
            writer.line('Spacer(minLength: t.spacing3xl)');
          });
        });
      });
      writer.line('.werewolfFont(.sans, size: t.fontSizeSm, weight: .regular)');
      writer.line('.opacity(appeared ? 1 : 0)');
      writer.line('.offset(y: appeared || motion.reduced ? 0 : t.spacingSm)');
      writer.line(`.animation(motion.animation(${rootEasing}, duration: ${rootDuration}), value: appeared)`);
      writer.line('.onAppear { appeared = true }');
    });
    writer.blank();

    writer.block('@ViewBuilder private var avatarColumn: some View {', () => {
      writer.block('if let avatar {', () => {
        writer.block('Group {', () => {
          writer.block('if !grouped {', () => {
            writer.line('avatar.accessibilityHidden(true)');
          });
        });
        writer.line(`.frame(width: ${avatarWidth})`);
      });
    });
    writer.blank();

    writer.block('private var bodyColumn: some View {', () => {
      writer.block(`VStack(alignment: side == .end ? .trailing : .leading, spacing: ${bodyGap}) {`, () => {
        writer.block('if hasInteractiveChildren {', () => {
          writer.line('messageSummary');
          writer.line('reactionsView');
          writer.line('footerView');
        });
        writer.block('else {', () => {
          writer.block(`VStack(alignment: side == .end ? .trailing : .leading, spacing: ${bodyGap}) {`, () => {
            writer.line('messageSummary');
            writer.line('reactionsView');
            writer.line('footerView');
          });
          writer.line('.accessibilityElement(children: .combine)');
        });
      });
    });
    writer.blank();

    writer.block('@ViewBuilder private var messageSummary: some View {', () => {
      writer.block('if let author, !grouped {', () => {
        writer.line('author');
        writer.line(`.werewolfFont(.sans, size: ${authorFontSize}, weight: WerewolfFonts.weight(forToken: ${authorFontWeight}))`);
        writer.line(`.foregroundStyle(${authorColor})`);
      });
      writer.block('if forwarded {', () => {
        writer.block(`HStack(spacing: ${forwardedGap}) {`, () => {
          writer.line('werewolfIcons.arrowForwardUp');
          writer.line('.resizable()');
          writer.line('.scaledToFit()');
          writer.line('.frame(width: t.sizeIconSm, height: t.sizeIconSm)');
          writer.line('.foregroundStyle(t.colorIconSecondary)');
          writer.line('.accessibilityHidden(true)');
          writer.line('Text(labels.forwarded)');
        });
        writer.line(`.werewolfFont(.sans, size: ${forwardedFontSize}, weight: .regular)`);
        writer.line(`.foregroundStyle(${forwardedColor})`);
      });
      writer.line('let shape = WerewolfRoundedRectangle(cornerRadius: bubbleBorderRadius ?? 0, theme: t)');
      writer.line('content');
      writer.line(`.werewolfFont(.sans, size: ${bubbleFontSize}, weight: .regular)`);
      writer.line('.foregroundStyle(bubbleColor)');
      writer.line('.applying(bubblePaddingInline) { $0.padding(.horizontal, $1) }');
      writer.line('.applying(bubblePaddingBlock) { $0.padding(.vertical, $1) }');
      writer.line('.background(shape.fill(bubbleBackgroundColor ?? .clear))');
      writer.line('.overlay(shape.strokeBorder(bubbleBorderColor ?? .clear, lineWidth: bubbleBorderWidth ?? 0))');
    });
    writer.blank();

    writer.block('@ViewBuilder private var reactionsView: some View {', () => {
      writer.block('if !reactions.isEmpty {', () => {
        writer.block(`WerewolfFlowLayout(spacing: ${reactionsGap}) {`, () => {
          writer.block('ForEach(Array(reactions.enumerated()), id: \\.offset) { _, reaction in', () => {
            writer.line('reactionChip(reaction)');
          });
        });
      });
    });
    writer.blank();

    writer.block('@ViewBuilder private func reactionChip(_ reaction: WerewolfMessageReaction) -> some View {', () => {
      writer.line(`let shape = WerewolfRoundedRectangle(cornerRadius: ${reactionRadius}, theme: t)`);
      writer.line('let labelView = Text("\\(reaction.emoji) \\(reaction.count)")');
      writer.line(`.werewolfFont(.sans, size: ${reactionFontSize}, weight: WerewolfFonts.weight(forToken: ${reactionFontWeight}))`);
      writer.line('.monospacedDigit()');
      writer.line(`.foregroundStyle(reaction.reacted ? t.colorTextOnMuted : ${reactionColor})`);
      writer.line(`.padding(.horizontal, ${reactionPaddingInline})`);
      writer.line('.werewolfDynamicVerticalPadding()');
      writer.line(`.frame(minHeight: ${reactionHeight})`);
      writer.line(`.background(shape.fill(reaction.reacted ? t.colorAccentMuted : ${reactionBg}))`);
      writer.line(`.overlay(shape.strokeBorder(reaction.reacted ? Color.clear : ${reactionBorderColor}, lineWidth: ${reactionBorderWidth}))`);
      writer.block('if let onReactionToggle {', () => {
        writer.block('Button(action: { onReactionToggle(reaction.emoji) }) {', () => {
          writer.line('labelView');
        });
        writer.line('.buttonStyle(WerewolfMessageReactionButtonStyle(shape: shape))');
        writer.line('.accessibilityLabel("\\(reaction.emoji) \\(reaction.count)")');
        writer.line('.accessibilityAddTraits(reaction.reacted ? [.isButton, .isSelected] : [.isButton])');
      });
      writer.block('else {', () => {
        writer.line('labelView');
      });
    });
    writer.blank();

    writer.block('@ViewBuilder private var footerView: some View {', () => {
      writer.block('if hasFooter {', () => {
        writer.block(`HStack(spacing: ${footerGap}) {`, () => {
          writer.block(`HStack(spacing: ${footerGap}) {`, () => {
            writer.block('if let time {', () => {
              writer.line('time');
            });
            writer.block('if edited {', () => {
              writer.line('Text(labels.edited)');
            });
            writer.block('if pinned {', () => {
              writer.line('werewolfIcons.pin');
              writer.line('.resizable()');
              writer.line('.scaledToFit()');
              writer.line('.frame(width: t.sizeIconSm, height: t.sizeIconSm)');
              writer.line('.foregroundStyle(t.colorIconSecondary)');
              writer.line('.accessibilityLabel(labels.pinned)');
            });
            writer.block('if let status {', () => {
              writer.block(`HStack(spacing: ${statusGap}) {`, () => {
                writer.line('statusIcon(status)');
                writer.line('.resizable()');
                writer.line('.scaledToFit()');
                writer.line('.frame(width: t.sizeIconSm, height: t.sizeIconSm)');
                writer.line('.foregroundStyle(statusIconColor(status))');
                writer.line('.accessibilityHidden(true)');
                writer.block('if status == .failed {', () => {
                  writer.line('Text(labels.failed).foregroundStyle(t.colorTextDanger)');
                });
              });
              writer.line('.accessibilityElement(children: .ignore)');
              writer.line('.accessibilityLabel(statusLabel(status))');
            });
          });
          writer.line(`.werewolfFont(.sans, size: ${footerFontSize}, weight: .regular)`);
          writer.line(`.foregroundStyle(${footerColor})`);
          writer.line('.accessibilityElement(children: .combine)');
          writer.block('if status == .failed, let onRetry {', () => {
            writer.block('Button(action: onRetry) {', () => {
              writer.line('Text(labels.retry)');
              writer.line('.underline()');
              writer.line(`.werewolfFont(.sans, size: ${footerFontSize}, weight: WerewolfFonts.weight(forToken: ${retryFontWeight}))`);
              writer.line(`.foregroundStyle(${retryColor})`);
              writer.line('.werewolfHitArea()');
            });
            writer.line('.buttonStyle(.plain)');
          });
        });
      });
    });
    writer.blank();

    writer.block('private func statusIcon(_ status: WerewolfMessageBubbleStatus) -> Image {', () => {
      writer.line('switch status {');
      writer.line('case .sending: return werewolfIcons.clock');
      writer.line('case .sent: return werewolfIcons.check');
      writer.line('case .delivered: return werewolfIcons.checkDouble');
      writer.line('case .read: return werewolfIcons.checkDouble');
      writer.line('case .failed: return werewolfIcons.alertCircle');
      writer.line('}');
    });
    writer.blank();

    writer.block('private func statusIconColor(_ status: WerewolfMessageBubbleStatus) -> Color {', () => {
      writer.line('switch status {');
      writer.line('case .read: return t.colorIconAccent');
      writer.line('case .failed: return t.colorTextDanger');
      writer.line(`default: return ${iconColor}`);
      writer.line('}');
    });
    writer.blank();

    writer.block('private func statusLabel(_ status: WerewolfMessageBubbleStatus) -> String {', () => {
      writer.line('switch status {');
      writer.line('case .sending: return labels.sending');
      writer.line('case .sent: return labels.sent');
      writer.line('case .delivered: return labels.delivered');
      writer.line('case .read: return labels.read');
      writer.line('case .failed: return labels.failed');
      writer.line('}');
    });
    writer.blank();

    const variantProps = [
      ['bubbleBackgroundColor', 'Color?', 'bubble', 'background-color'],
      ['bubbleBorderColor', 'Color?', 'bubble', 'border-color'],
      ['bubbleBorderRadius', 'CGFloat?', 'bubble', 'border-radius'],
      ['bubbleBorderWidth', 'CGFloat?', 'bubble', 'border-width'],
      ['bubbleColor', 'Color', 'bubble', 'color'],
      ['bubblePaddingBlock', 'CGFloat?', 'bubble', 'padding-block'],
      ['bubblePaddingInline', 'CGFloat?', 'bubble', 'padding-inline'],
    ];
    for (const [propName, returnType, part, property] of variantProps) {
      writer.block(`private var ${propName}: ${returnType} {`, () => {
        writer.line(`// werewolf:property=${part}.${property}`);
        writer.line('switch variant {');
        for (const variant of variants) {
          const caseName = swiftEnumCase(variant);
          const formatted = caseName === 'default' ? '`default`' : caseName;
          const token = messageBubbleToken(ir, part, property, variant);
          writer.line(`// werewolf:variant=${variant}`);
          writer.line(`case .${formatted}:`);
          writer.indent(() => {
            writer.line(`return ${token ?? 'nil'}`);
          });
        }
        writer.line('}');
      });
      writer.blank();
    }
  });
  writer.blank();

  writer.block('private struct WerewolfMessageReactionButtonStyle: ButtonStyle {', () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@State private var isHovered = false');
    writer.line('@FocusState private var isFocused: Bool');
    writer.line('let shape: WerewolfRoundedRectangle');
    writer.blank();
    writer.block('func makeBody(configuration: Configuration) -> some View {', () => {
      writer.line('configuration.label');
      writer.line('.werewolfOverlay(t.colorOverlayHover, in: shape, active: isHovered)');
      writer.line('.werewolfOverlay(t.colorOverlayPressed, in: shape, active: configuration.isPressed)');
      writer.line('.werewolfPressScale(configuration.isPressed)');
      writer.line('.werewolfFocusRing(isFocused, in: shape)');
      writer.line('.werewolfHitArea()');
      writer.line('.contentShape(Rectangle())');
      writer.line('.onHover { isHovered = $0 }');
      writer.line('.focused($isFocused)');
    });
  });
  writer.blank();

  emitHelpers(writer, writer.toString());
  return { path: `${typeName}.swift`, content: writer.toString() };
}

function conversationToken(ir, part, property, state = 'default') {
  const row = ir.combinations.find(item => item.state === state);
  const binding = row?.bindings?.filter(item => item.part === part && item.property === property).at(-1);
  if (!binding) throw new Error(`${ir.name}: missing ${state} ${part}.${property} binding.`);
  return tokenReference(binding.token, { platform: 'swift', type: binding.type });
}

function emitConversationList(ir, version) {
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();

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

  writer.block('public struct WerewolfConversationList<ContentContent: View>: View {', () => {
    writer.line('private let label: String');
    writer.line('private let content: ContentContent');
    writer.blank();
    writer.block('public init(', () => {
      writer.line('label: String,');
      writer.line('@ViewBuilder content: () -> ContentContent');
    }, ') {');
    writer.indent(() => {
      writer.line('self.label = label');
      writer.line('self.content = content()');
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.block('WerewolfList(label: label, variant: .grouped) {', () => {
        writer.line('content');
      });
    });
  });
  writer.blank();

  writer.block('public struct WerewolfConversationListItem<TitleContent: View>: View {', () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.line('@Environment(\\.werewolfLargeText) private var largeText');
    writer.line('private let active: Bool');
    writer.line('private let avatar: AnyView?');
    writer.line('private let preview: AnyView?');
    writer.line('private let time: AnyView?');
    writer.line('private let typing: Bool');
    writer.line('private let typingLabel: String?');
    writer.line('private let unread: Int?');
    writer.line('private let unreadDot: Bool');
    writer.line('private let action: (() -> Void)?');
    writer.line('private let leadingActions: [WerewolfListAction]');
    writer.line('private let trailingActions: [WerewolfListAction]');
    writer.line('private let title: TitleContent');
    writer.blank();
    writer.block('public init(', () => {
      writer.line('active: Bool = false,');
      writer.line('avatar: AnyView? = nil,');
      writer.line('preview: AnyView? = nil,');
      writer.line('time: AnyView? = nil,');
      writer.line('typing: Bool = false,');
      writer.line('typingLabel: String? = nil,');
      writer.line('unread: Int? = nil,');
      writer.line('unreadDot: Bool = false,');
      writer.line('action: (() -> Void)? = nil,');
      writer.line('leadingActions: [WerewolfListAction] = [],');
      writer.line('trailingActions: [WerewolfListAction] = [],');
      writer.line('@ViewBuilder title: () -> TitleContent');
    }, ') {');
    writer.indent(() => {
      writer.line('self.active = active');
      writer.line('self.avatar = avatar');
      writer.line('self.preview = preview');
      writer.line('self.time = time');
      writer.line('self.typing = typing');
      writer.line('self.typingLabel = typingLabel');
      writer.line('self.unread = unread');
      writer.line('self.unreadDot = unreadDot');
      writer.line('self.action = action');
      writer.line('self.leadingActions = leadingActions');
      writer.line('self.trailingActions = trailingActions');
      writer.line('self.title = title()');
    });
    writer.line('}');
    writer.blank();
    writer.block('private var count: Int? {', () => {
      writer.line('unread.flatMap { $0 > 0 ? $0 : nil }');
    });
    writer.line('private var isUnread: Bool { count != nil || unreadDot }');
    writer.line('private var isTyping: Bool { typing || typingLabel != nil }');
    writer.line('private var unreadText: String? { count.map { $0 == 1 ? strings.unreadMessageSingular : strings.format(strings.unreadMessagesPlural, ["count": "\\($0)"]) } ?? (unreadDot ? strings.unread : nil) }');
    writer.blank();
    writer.block('private var supportingView: AnyView? {', () => {
      writer.block('if isTyping {', () => {
        writer.line('return AnyView(');
        writer.indent(() => {
          writer.block(`HStack(spacing: ${typingGap}) {`, () => {
            writer.line('WerewolfTypingDots()');
            writer.line('Text(typingLabel ?? strings.typing)');
            writer.line('.lineLimit(largeText ? nil : 1)');
          });
          writer.line(`.werewolfFont(.sans, size: ${typingFontSize}, weight: .regular)`);
          writer.line(`.foregroundStyle(${typingColor})`);
        });
        writer.line(')');
      });
      writer.block('if let preview {', () => {
        writer.line('return AnyView(');
        writer.indent(() => {
          writer.line('preview');
          writer.line(`.werewolfFont(.sans, size: ${previewFontSize}, weight: .regular)`);
          writer.line(`.foregroundStyle(isUnread ? ${previewUnreadColor} : ${previewColor})`);
          writer.line('.lineLimit(largeText ? nil : 1)');
        });
        writer.line(')');
      });
      writer.line('return nil');
    });
    writer.blank();
    writer.block('private var trailingView: AnyView? {', () => {
      writer.line('if time == nil && !isUnread { return nil }');
      writer.line('return AnyView(');
      writer.indent(() => {
        writer.block('WerewolfConversationTrailing {', () => {
          writer.block('if let time {', () => {
            writer.line('time');
            writer.line(`.werewolfFont(.sans, size: ${timeFontSize}, weight: .regular)`);
            writer.line(`.foregroundStyle(${timeColor})`);
            writer.line('.monospacedDigit()');
          });
          writer.block('if let count {', () => {
            writer.line('Text(werewolfUnreadBadgeText(count))');
            writer.line(`.werewolfFont(.sans, size: ${unreadFontSize}, weight: WerewolfFonts.weight(forToken: ${unreadFontWeight}))`);
            writer.line(`.foregroundStyle(${unreadColor})`);
            writer.line('.monospacedDigit()');
            writer.line(`.padding(.horizontal, ${unreadPaddingInline})`);
            writer.line(`.frame(minWidth: ${unreadMinWidth}, minHeight: ${unreadHeight})`);
            writer.line(`.background(${unreadBackground}, in: RoundedRectangle(cornerRadius: ${unreadBorderRadius}))`);
            writer.line('.accessibilityHidden(true)');
          }, '} else if unreadDot {');
          writer.indent(() => {
            writer.line(`WerewolfUnreadDot(color: ${unreadBackground})`);
          });
          writer.line('}');
        });
      });
      writer.line(')');
    });
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.block('WerewolfListItem(', () => {
        writer.line('action: action,');
        writer.line('leading: avatar,');
        writer.line('leadingActions: leadingActions,');
        writer.line('selected: active,');
        writer.line('supporting: supportingView,');
        writer.line('trailing: trailingView,');
        writer.line('trailingActions: trailingActions');
      }, ') {');
      writer.indent(() => {
        writer.line('title');
        writer.line(`.werewolfFont(.sans, size: ${titleFontSize}, weight: WerewolfFonts.weight(forToken: isUnread ? ${titleUnreadFontWeight} : ${titleFontWeight}))`);
        writer.line(`.foregroundStyle(active ? ${titleCurrentColor} : ${titleColor})`);
        writer.line('.lineLimit(largeText ? nil : 1)');
      });
      writer.line('}');
      writer.line('.werewolfHitArea()');
      writer.line('.accessibilityValue(unreadText ?? "")');
    });
  });
  writer.blank();
  return { path: 'WerewolfConversationList.swift', content: writer.toString() };
}

function messageListToken(ir, part, property, typingVariant = 'default') {
  const row = ir.combinations.find(
    item => item.state === 'default' && (item.variants?.typingVariant ?? 'default') === typingVariant,
  );
  const binding = row?.bindings?.filter(item => item.part === part && item.property === property).at(-1);
  if (!binding) throw new Error(`${ir.name}: missing ${typingVariant} ${part}.${property} binding.`);
  return tokenReference(binding.token, { platform: 'swift', type: binding.type });
}

function emitMessageList(ir, version) {
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();

  const viewportRadius = messageListToken(ir, 'viewport', 'border-radius');
  const contentGap = messageListToken(ir, 'content', 'gap');
  const contentPadding = messageListToken(ir, 'content', 'padding');
  const typingGap = messageListToken(ir, 'typing', 'gap');
  const typingDuration = messageListToken(ir, 'typing', 'transition-duration');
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
  const jumpDuration = messageListToken(ir, 'jump', 'transition-duration');
  const jumpEasing = messageListToken(ir, 'jump', 'transition-timing-function');

  writer.block('public enum WerewolfMessageListTypingVariant {', () => {
    writer.line('case `default`');
    writer.line('case plain');
  });
  writer.blank();

  writer.block('public struct WerewolfMessageList<ContentContent: View>: View {', () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.werewolfIcons) private var icons');
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.line('private let motion = WerewolfMotion()');
    writer.line('private let label: String');
    writer.line('private let typing: Bool');
    writer.line('private let typingUsers: [WerewolfMessageListTypingUser]');
    writer.line('private let typingLabel: String?');
    writer.line('private let typingAvatar: AnyView?');
    writer.line('private let typingVariant: WerewolfMessageListTypingVariant');
    writer.line('private let stickToBottom: Bool');
    writer.line('private let labels: WerewolfMessageListLabels?');
    writer.line('private let content: ContentContent');
    writer.blank();
    writer.block('public init(', () => {
      writer.line('label: String,');
      writer.line('typing: Bool = false,');
      writer.line('typingUsers: [WerewolfMessageListTypingUser] = [],');
      writer.line('typingLabel: String? = nil,');
      writer.line('typingAvatar: AnyView? = nil,');
      writer.line('typingVariant: WerewolfMessageListTypingVariant = .default,');
      writer.line('stickToBottom: Bool = true,');
      writer.line('labels: WerewolfMessageListLabels? = nil,');
      writer.line('@ViewBuilder content: () -> ContentContent');
    }, ') {');
    writer.indent(() => {
      writer.line('self.label = label');
      writer.line('self.typing = typing');
      writer.line('self.typingUsers = typingUsers');
      writer.line('self.typingLabel = typingLabel');
      writer.line('self.typingAvatar = typingAvatar');
      writer.line('self.typingVariant = typingVariant');
      writer.line('self.stickToBottom = stickToBottom');
      writer.line('self.labels = labels');
      writer.line('self.content = content()');
    });
    writer.line('}');
    writer.blank();
    writer.line('private var resolvedLabels: WerewolfMessageListLabels { labels ?? WerewolfMessageListLabels(strings: strings) }');
    writer.line('private var isTyping: Bool { typing || !typingUsers.isEmpty }');
    writer.line('private var typingNames: [String] { typingUsers.map(\\.name) }');
    writer.line('private var typingWords: String { typingLabel ?? resolvedLabels.typing(typingNames) }');
    writer.line('private var hasTypingAvatar: Bool { typingAvatar != nil || typingUsers.contains { $0.avatar != nil } }');
    writer.line('private var announcedTyping: String { isTyping ? typingWords : "" }');
    writer.blank();
    writer.block('@ViewBuilder private var resolvedTypingAvatar: some View {', () => {
      writer.block('if let typingAvatar {', () => {
        writer.line('typingAvatar');
      }, '} else {');
      writer.indent(() => {
        writer.line('let avatars = typingUsers.compactMap(\\.avatar)');
        writer.block('if avatars.count > 1 {', () => {
          writer.block('WerewolfAvatarStack(count: avatars.count, size: .sm) { index in', () => {
            writer.line('avatars[index]');
          });
        }, '} else if let first = avatars.first {');
        writer.indent(() => {
          writer.line('first');
        });
        writer.line('}');
      });
      writer.line('}');
    });
    writer.blank();
    writer.block('@ViewBuilder private var typingBubble: some View {', () => {
      writer.block('if typingVariant == .plain {', () => {
        writer.line(`WerewolfTypingDots(spacing: ${bubbleGap}, dotSize: t.spacingXs + t.spacing2xs)`);
        writer.line('.frame(height: t.lineHeightSm)');
        writer.line(`.foregroundStyle(${bubbleColor})`);
        writer.line(`.padding(.vertical, ${bubblePaddingBlock})`);
      }, '} else {');
      writer.indent(() => {
        writer.line(`WerewolfTypingDots(spacing: ${bubbleGap}, dotSize: t.spacingXs + t.spacing2xs)`);
        writer.line('.frame(height: t.lineHeightSm)');
        writer.line(`.foregroundStyle(${bubbleColor})`);
        writer.line(`.padding(.horizontal, ${bubblePaddingInline})`);
        writer.line(`.padding(.vertical, ${bubblePaddingBlock})`);
        writer.line(`.background(WerewolfRoundedRectangle(cornerRadius: ${bubbleRadius}, theme: t).fill(${bubbleBackground}))`);
        writer.block('.overlay {', () => {
          writer.line(`WerewolfRoundedRectangle(cornerRadius: ${bubbleRadius}, theme: t)`);
          writer.line(`.strokeBorder(${bubbleBorderColor}, lineWidth: ${bubbleBorderWidth})`);
        });
      });
      writer.line('}');
    });
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.block('WerewolfMessageScroll(', () => {
        writer.line('label: label,');
        writer.line('stickToBottom: stickToBottom,');
        writer.line(`contentGap: ${contentGap},`);
        writer.line(`contentPadding: ${contentPadding},`);
        writer.line(`viewportCornerRadius: ${viewportRadius},`);
        writer.line(`jumpPadding: ${contentPadding},`);
        writer.line(`jumpDuration: ${jumpDuration},`);
        writer.line(`jumpEasing: ${jumpEasing},`);
        writer.block('content: {', () => {
          writer.line('content');
          writer.block('if isTyping {', () => {
            writer.block(`HStack(alignment: .top, spacing: ${typingGap}) {`, () => {
              writer.block('if hasTypingAvatar {', () => {
                writer.line('resolvedTypingAvatar');
                writer.line('.frame(minWidth: t.spacing2xl)');
              });
              writer.block(`HStack(alignment: .center, spacing: ${typingGap}) {`, () => {
                writer.line('typingBubble');
                writer.block('if !typingNames.isEmpty {', () => {
                  writer.line('Text(typingWords)');
                  writer.line(`.werewolfFont(.sans, size: ${typingTextFontSize}, weight: .regular)`);
                  writer.line(`.foregroundStyle(${typingTextColor})`);
                  writer.line('.lineLimit(1)');
                });
              });
            });
            writer.line('.accessibilityElement(children: .ignore)');
            writer.line('.accessibilityLabel(typingWords)');
            writer.line(`.transition(.opacity.animation(motion.animation(${typingEasing}, duration: ${typingDuration})))`);
          });
        }, '},');
        writer.block('jumpButton: { jump in', () => {
          writer.block('WerewolfButton(', () => {
            writer.line('iconOnly: true,');
            writer.line('accessibilityLabel: resolvedLabels.jumpToLatest,');
            writer.line('size: .sm,');
            writer.line('variant: .secondary,');
            writer.line('action: jump');
          }, ') {');
          writer.indent(() => {
            writer.line('icons.arrowDown');
          });
          writer.line('}');
        });
      }, ')');
      writer.block('.onChange(of: announcedTyping) { words in', () => {
        writer.line('if !words.isEmpty { UIAccessibility.post(notification: .announcement, argument: words) }');
      });
    });
  });
  writer.blank();
  return { path: 'WerewolfMessageList.swift', content: writer.toString() };
}

function emitComposer(ir, version) {
  const writer = new SwiftWriter();
  const maxRowsDefault = Number(ir.props?.maxRows?.default ?? 8);
  const autoFocusDefault = ir.props?.autoFocus?.default === true;
  const pendingDefault = ir.props?.pending?.default === true;
  const disabledDefault = ir.props?.disabled?.default === true;

  writer.line(`// Generated file, must not be edited by hand. Source: components/${ir.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  writer.block('public struct WerewolfComposerReply: Equatable {', () => {
    writer.line('public var author: String');
    writer.line('public var text: String');
    writer.blank();
    writer.block('public init(author: String, text: String) {', () => {
      writer.line('self.author = author');
      writer.line('self.text = text');
    });
  });
  writer.blank();
  writer.block('public struct WerewolfComposer: View {', () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.werewolfIcons) private var werewolfIcons');
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.line('@Environment(\\.isEnabled) private var isEnabled');
    writer.line('@State private var internalText: String');
    writer.line('@State private var isHovered = false');
    writer.line('@FocusState private var isFocused: Bool');
    writer.line('private let motion = WerewolfMotion()');
    writer.blank();
    writer.line('private let label: String');
    writer.line('private let value: String?');
    writer.line('private let defaultValue: String');
    writer.line('private let onValueChange: ((String) -> Void)?');
    writer.line('private let onSubmit: ((String) -> Void)?');
    writer.line('private let placeholder: String');
    writer.line('private let canSubmit: Bool?');
    writer.line('private let pending: Bool');
    writer.line('private let onStop: (() -> Void)?');
    writer.line('private let disabled: Bool');
    writer.line('private let maxRows: Int');
    writer.line('private let autoFocus: Bool');
    writer.line('private let actions: AnyView?');
    writer.line('private let attachments: AnyView?');
    writer.line('private let replyTo: WerewolfComposerReply?');
    writer.line('private let onCancelReply: (() -> Void)?');
    writer.line('private let sendLabel: String?');
    writer.line('private let stopLabel: String?');
    writer.line('private let replyingToLabel: String?');
    writer.line('private let cancelReplyLabel: String?');
    writer.blank();
    writer.block('public init(', () => {
      writer.line('label: String,');
      writer.line('value: String? = nil,');
      writer.line('defaultValue: String = "",');
      writer.line('onValueChange: ((String) -> Void)? = nil,');
      writer.line('onSubmit: ((String) -> Void)? = nil,');
      writer.line('placeholder: String = "",');
      writer.line('canSubmit: Bool? = nil,');
      writer.line(`pending: Bool = ${pendingDefault},`);
      writer.line('onStop: (() -> Void)? = nil,');
      writer.line(`disabled: Bool = ${disabledDefault},`);
      writer.line(`maxRows: Int = ${maxRowsDefault},`);
      writer.line(`autoFocus: Bool = ${autoFocusDefault},`);
      writer.line('actions: AnyView? = nil,');
      writer.line('attachments: AnyView? = nil,');
      writer.line('replyTo: WerewolfComposerReply? = nil,');
      writer.line('onCancelReply: (() -> Void)? = nil,');
      writer.line('sendLabel: String? = nil,');
      writer.line('stopLabel: String? = nil,');
      writer.line('replyingToLabel: String? = nil,');
      writer.line('cancelReplyLabel: String? = nil');
    }, ') {');
    writer.indent(() => {
      writer.line('self.label = label');
      writer.line('self.value = value');
      writer.line('self.defaultValue = defaultValue');
      writer.line('self.onValueChange = onValueChange');
      writer.line('self.onSubmit = onSubmit');
      writer.line('self.placeholder = placeholder');
      writer.line('self.canSubmit = canSubmit');
      writer.line('self.pending = pending');
      writer.line('self.onStop = onStop');
      writer.line('self.disabled = disabled');
      writer.line('self.maxRows = maxRows');
      writer.line('self.autoFocus = autoFocus');
      writer.line('self.actions = actions');
      writer.line('self.attachments = attachments');
      writer.line('self.replyTo = replyTo');
      writer.line('self.onCancelReply = onCancelReply');
      writer.line('self.sendLabel = sendLabel');
      writer.line('self.stopLabel = stopLabel');
      writer.line('self.replyingToLabel = replyingToLabel');
      writer.line('self.cancelReplyLabel = cancelReplyLabel');
      writer.line('self._internalText = State(initialValue: defaultValue)');
    });
    writer.line('}');
    writer.blank();
    writer.line('private var effectiveDisabled: Bool { disabled || !isEnabled }');
    writer.line('private var currentText: String { value ?? internalText }');
    writer.line('private var isControlled: Bool { value != nil }');
    writer.line('private var sendable: Bool { !effectiveDisabled && !pending && (canSubmit ?? !currentText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty) }');
    writer.line('private var stoppable: Bool { pending && onStop != nil && !effectiveDisabled }');
    writer.line('private var rootShape: RoundedRectangle { RoundedRectangle(cornerRadius: t.radiusContainer) }');
    writer.blank();
    writer.block('private var fieldBinding: Binding<String> {', () => {
      writer.block('Binding(', () => {
        writer.line('get: { currentText },');
        writer.block('set: { next in', () => {
          writer.line('if !isControlled { internalText = next }');
          writer.line('onValueChange?(next)');
        });
      }, ')');
    });
    writer.blank();
    writer.block('private var rootBorderColor: Color {', () => {
      writer.line('if isFocused && !effectiveDisabled { return t.colorFocusRing }');
      writer.line('if isHovered && !effectiveDisabled { return t.colorBorderControl }');
      writer.line('return t.colorBorderStrong');
    });
    writer.blank();
    writer.line('private var ringColor: Color? { isFocused && !effectiveDisabled ? t.colorBorder : nil }');
    writer.line('private var ringWidth: CGFloat? { isFocused && !effectiveDisabled ? t.outlineOffsetFocusRing + t.outlineWidthFocusRing : nil }');
    writer.line('private var rootFontFamily: String { t.fontFamilySans }');
    writer.line('private var inputColor: Color { effectiveDisabled ? t.colorTextDisabled : t.colorTextPrimary }');
    writer.line('private var placeholderColor: Color { effectiveDisabled ? t.colorTextDisabled : t.colorTextSecondary }');
    writer.line('private var stateKey: [Bool] { [isHovered, isFocused, effectiveDisabled] }');
    writer.line('private var rootDash: [CGFloat] { effectiveDisabled ? [t.spacing2xs, t.spacing2xs] : [] }');
    writer.line('private var rootShadows: [WerewolfShadowLayer]? { isFocused && !effectiveDisabled ? t.shadowGlowAccent : nil }');
    writer.line('private var rootFill: Color { effectiveDisabled ? .clear : (isFocused ? t.colorBackgroundRaised : t.colorBackgroundWell) }');
    writer.blank();
    writer.block('private func send() {', () => {
      writer.line('guard sendable else { return }');
      writer.line('let textToSend = currentText');
      writer.line('onSubmit?(textToSend)');
      writer.line('if !isControlled { internalText = "" }');
      writer.line('isFocused = true');
    });
    writer.blank();
    writer.line('@ViewBuilder');
    writer.block('private func replyBanner(_ reply: WerewolfComposerReply) -> some View {', () => {
      writer.block('HStack(spacing: t.spacingSm) {', () => {
        writer.line('werewolfIcons.arrowBackUp');
        writer.indent(() => {
          writer.line('.resizable()');
          writer.line('.scaledToFit()');
          writer.line('.frame(width: t.sizeIconMd, height: t.sizeIconMd)');
          writer.line('.foregroundStyle(t.colorIconSecondary)');
          writer.line('.accessibilityHidden(true)');
        });
        writer.block('VStack(alignment: .leading, spacing: 0) {', () => {
          writer.line('Text(reply.author)');
          writer.indent(() => {
            writer.line('.werewolfFont(.sans, size: t.fontSizeXs, weight: WerewolfFonts.weight(forToken: t.fontWeightMedium))');
            writer.line('.foregroundStyle(t.colorTextSecondary)');
            writer.line('.lineLimit(1)');
          });
          writer.line('Text(reply.text)');
          writer.indent(() => {
            writer.line('.werewolfFont(.sans, size: t.fontSizeXs, weight: .regular)');
            writer.line('.foregroundStyle(t.colorTextTertiary)');
            writer.line('.lineLimit(1)');
          });
        });
        writer.line('Spacer(minLength: 0)');
        writer.block('if let onCancelReply {', () => {
          writer.block('WerewolfButton(iconOnly: true, accessibilityLabel: cancelReplyLabel ?? strings.cancelReply, size: .sm, variant: .ghost, action: onCancelReply) {', () => {
            writer.line('werewolfIcons.x');
            writer.indent(() => {
              writer.line('.resizable()');
              writer.line('.scaledToFit()');
              writer.line('.frame(width: t.sizeIconMd, height: t.sizeIconMd)');
            });
          });
          writer.line('.disabled(effectiveDisabled)');
        });
      });
      writer.line('.padding(.leading, t.spacingSm)');
      writer.line('.overlay(alignment: .leading) { Rectangle().fill(t.colorBorderStrong).frame(width: t.borderWidth) }');
      writer.line('.transition(.opacity)');
    });
    writer.blank();
    writer.line('@ViewBuilder');
    writer.block('private var textField: some View {', () => {
      writer.block('ZStack(alignment: .topLeading) {', () => {
        writer.block('if currentText.isEmpty && !placeholder.isEmpty {', () => {
          writer.line('Text(placeholder)');
          writer.indent(() => {
            writer.line('.allowsHitTesting(false)');
            writer.line('.werewolfFont(.sans, size: t.fontSizeInput, weight: .regular, lineHeight: t.bodyLeading)');
            writer.line('.foregroundStyle(placeholderColor)');
          });
        });
        writer.line('TextField("", text: fieldBinding, axis: .vertical)');
        writer.indent(() => {
          writer.line('.textFieldStyle(.plain)');
          writer.line('.lineLimit(1...max(1, maxRows))');
          writer.line('.submitLabel(.send)');
          writer.line('.focused($isFocused)');
          writer.line('.disabled(effectiveDisabled)');
          writer.line('.werewolfFont(.sans, size: t.fontSizeInput, weight: .regular, lineHeight: t.bodyLeading)');
          writer.line('.foregroundStyle(inputColor)');
          writer.line('.accessibilityLabel(label)');
          writer.line('.accessibilityHint(replyTo.map { "\\(replyingToLabel ?? strings.replyingTo) \\($0.author): \\($0.text)" } ?? "")');
        });
      });
    });
    writer.blank();
    writer.line('@ViewBuilder');
    writer.block('private var toolbar: some View {', () => {
      writer.block('HStack(spacing: t.spacingSm) {', () => {
        writer.block('if let actions {', () => {
          writer.line('actions');
        });
        writer.line('Spacer(minLength: 0)');
        writer.block('if stoppable, let onStop {', () => {
          writer.block('WerewolfButton(iconOnly: true, accessibilityLabel: stopLabel ?? strings.stop, size: .sm, variant: .secondary, action: onStop) {', () => {
            writer.line('werewolfIcons.stop');
            writer.indent(() => {
              writer.line('.resizable()');
              writer.line('.scaledToFit()');
              writer.line('.frame(width: t.sizeIconMd, height: t.sizeIconMd)');
            });
          });
        }, '} else {');
        writer.indent(() => {
          writer.block('WerewolfButton(iconOnly: true, accessibilityLabel: sendLabel ?? strings.send, size: .sm, variant: .solid, action: send) {', () => {
            writer.line('werewolfIcons.send');
            writer.indent(() => {
              writer.line('.resizable()');
              writer.line('.scaledToFit()');
              writer.line('.frame(width: t.sizeIconMd, height: t.sizeIconMd)');
            });
          });
          writer.line('.disabled(!sendable)');
        });
        writer.line('}');
      });
    });
    writer.blank();
    writer.line('@ViewBuilder');
    writer.block('private var contentStack: some View {', () => {
      writer.block('VStack(alignment: .leading, spacing: t.spacingSm) {', () => {
        writer.block('if let replyTo {', () => {
          writer.line('replyBanner(replyTo)');
        });
        writer.block('if let attachments {', () => {
          writer.line('attachments');
        });
        writer.line('textField');
        writer.line('toolbar');
      });
    });
    writer.blank();
    writer.line('@ViewBuilder');
    writer.block('private var styledSurface: some View {', () => {
      writer.line('contentStack');
      writer.indent(() => {
        writer.line('.werewolfFont(.sans, size: t.fontSizeInput, weight: .regular)');
        writer.line('.padding(.horizontal, t.spacingMd)');
        writer.line('.padding(.vertical, t.spacingSm)');
        writer.line('.werewolfInsetShadow(rootShadows ?? [], in: rootShape, edge: t.borderWidth)');
        writer.line('.background(rootShape.fill(rootFill))');
        writer.line('.overlay(rootShape.strokeBorder(rootBorderColor, style: StrokeStyle(lineWidth: t.borderWidth, dash: rootDash)))');
        writer.line('.applyingShadows(rootShadows)');
        writer.line('.werewolfRing(ringColor, width: ringWidth, in: rootShape)');
      });
    });
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line('styledSurface');
      writer.indent(() => {
        writer.line('.contentShape(rootShape)');
        writer.line('.werewolfHitArea()');
        writer.line('.onTapGesture { if !effectiveDisabled { isFocused = true } }');
        writer.line('.onHover { isHovered = $0 }');
        writer.line('.animation(motion.animation(t.easeStandard, duration: t.durationFast), value: stateKey)');
        writer.line('.animation(motion.animation(t.easeEnter, duration: t.durationFast), value: replyTo != nil)');
        writer.block('.onAppear {', () => {
          writer.line('if autoFocus && !effectiveDisabled { isFocused = true }');
        });
      });
    });
  });
  writer.blank();
  emitHelpers(writer, writer.toString());
  return { path: 'WerewolfComposer.swift', content: writer.toString() };
}

function wave7Token(source, match, part, property, fallback) {
  const combination = source.combinations.find((entry) =>
    Object.entries(match).every(([key, value]) => entry[key] === value),
  );
  const bindings = (combination?.bindings ?? []).filter((entry) => entry.part === part && entry.property === property);
  const binding = bindings[bindings.length - 1];
  if (!binding?.token) return fallback;
  return tokenReference(binding.token, { platform: 'swift', type: binding.type });
}

function emitCollapsible(source, version) {
  const typeName = publicType(source.name);
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  writer.block(`public struct ${typeName}<TriggerContent: View, ContentContent: View>: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.blank();
    writer.line('private let open: Bool?');
    writer.line('private let defaultOpen: Bool');
    writer.line('private let onOpenChange: ((Bool) -> Void)?');
    writer.line('private let disabled: Bool');
    writer.line('private let trigger: (Bool) -> TriggerContent');
    writer.line('private let content: ContentContent');
    writer.blank();
    writer.block('public init(', () => {
      writer.line('open: Bool,');
      writer.line('onOpenChange: @escaping (Bool) -> Void,');
      writer.line('disabled: Bool = false,');
      writer.line('@ViewBuilder trigger: @escaping (Bool) -> TriggerContent,');
      writer.line('@ViewBuilder content: () -> ContentContent');
    }, ') {');
    writer.indent(() => {
      writer.line('self.open = open');
      writer.line('self.defaultOpen = open');
      writer.line('self.onOpenChange = onOpenChange');
      writer.line('self.disabled = disabled');
      writer.line('self.trigger = trigger');
      writer.line('self.content = content()');
    });
    writer.line('}');
    writer.blank();
    writer.block('public init(', () => {
      writer.line('defaultOpen: Bool = false,');
      writer.line('disabled: Bool = false,');
      writer.line('onOpenChange: ((Bool) -> Void)? = nil,');
      writer.line('@ViewBuilder trigger: @escaping (Bool) -> TriggerContent,');
      writer.line('@ViewBuilder content: () -> ContentContent');
    }, ') {');
    writer.indent(() => {
      writer.line('self.open = nil');
      writer.line('self.defaultOpen = defaultOpen');
      writer.line('self.onOpenChange = onOpenChange');
      writer.line('self.disabled = disabled');
      writer.line('self.trigger = trigger');
      writer.line('self.content = content()');
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line('WerewolfCollapsibleView(');
      writer.indent(() => {
        writer.line('open: open,');
        writer.line('defaultOpen: defaultOpen,');
        writer.line('onOpenChange: onOpenChange,');
        writer.line('disabled: disabled,');
        writer.line('style: style,');
        writer.line('trigger: trigger,');
        writer.line('content: { content }');
      });
      writer.line(')');
      writer.line('.werewolfPressScale(false)');
    });
    writer.blank();
    writer.block('private var style: WerewolfCollapsibleStyle {', () => {
      writer.line(`_ = ${wave7Token(source, { state: 'default' }, 'trigger', 'font-family', 't.fontFamilySans')}`);
      writer.line('return WerewolfCollapsibleStyle(');
      writer.indent(() => {
        writer.line(`triggerMinHeight: ${wave7Token(source, { state: 'default' }, 'trigger', 'min-height', 't.sizeElementSm')},`);
        writer.line(`triggerPaddingInline: ${wave7Token(source, { state: 'default' }, 'trigger', 'padding-inline', 't.spacingSm')},`);
        writer.line(`triggerPaddingBlock: ${wave7Token(source, { state: 'default' }, 'trigger', 'padding-block', 't.spacingXs')},`);
        writer.line(`triggerGap: ${wave7Token(source, { state: 'default' }, 'trigger', 'gap', 't.spacingXs')},`);
        writer.line(`triggerRadius: ${wave7Token(source, { state: 'default' }, 'trigger', 'border-radius', 't.radiusElement')},`);
        writer.line(`triggerFontSize: ${wave7Token(source, { state: 'default' }, 'trigger', 'font-size', 't.fontSizeSm')},`);
        writer.line(`triggerFontWeight: ${wave7Token(source, { state: 'default' }, 'trigger', 'font-weight', 't.fontWeightMedium')},`);
        writer.line(`triggerColor: ${wave7Token(source, { state: 'default' }, 'trigger', 'color', 't.colorTextPrimary')},`);
        writer.line(`triggerDisabledColor: ${wave7Token(source, { state: 'disabled' }, 'trigger', 'color', 't.colorTextDisabled')},`);
        writer.line(`triggerHoverOverlay: ${wave7Token(source, { state: 'hover' }, 'trigger', 'overlay', 't.colorOverlayHover')},`);
        writer.line(`triggerPressedOverlay: ${wave7Token(source, { state: 'pressed' }, 'trigger', 'overlay', 't.colorOverlayPressed')},`);
        writer.line(`triggerScalePressed: ${wave7Token(source, { state: 'pressed' }, 'trigger', 'scale', 't.scalePressed')},`);
        writer.line(`triggerTransitionDuration: ${wave7Token(source, { state: 'default' }, 'trigger', 'transition-duration', 't.durationFast')},`);
        writer.line(`triggerTransitionEasing: ${wave7Token(source, { state: 'default' }, 'trigger', 'transition-timing-function', 't.easeStandard')},`);
        writer.line(`iconColor: ${wave7Token(source, { state: 'default' }, 'icon', 'color', 't.colorIconSecondary')},`);
        writer.line(`iconDisabledColor: ${wave7Token(source, { state: 'disabled' }, 'icon', 'color', 't.colorIconDisabled')},`);
        writer.line(`focusRingColor: ${wave7Token(source, { state: 'focus-visible' }, 'trigger', 'outline-color', 't.colorFocusRing')},`);
        writer.line(`focusRingWidth: ${wave7Token(source, { state: 'focus-visible' }, 'trigger', 'outline-width', 't.outlineWidthFocusRing')},`);
        writer.line(`focusRingOffset: ${wave7Token(source, { state: 'focus-visible' }, 'trigger', 'outline-offset', 't.outlineOffsetFocusRing')},`);
        writer.line(`contentFontSize: ${wave7Token(source, { state: 'default' }, 'content', 'font-size', 't.fontSizeSm')},`);
        writer.line(`contentColor: ${wave7Token(source, { state: 'default' }, 'content', 'color', 't.colorTextSecondary')},`);
        writer.line(`contentTransitionDuration: ${wave7Token(source, { state: 'default' }, 'content', 'transition-duration', 't.durationMedium')},`);
        writer.line(`contentTransitionEasing: ${wave7Token(source, { state: 'default' }, 'content', 'transition-timing-function', 't.easeEnter')},`);
        writer.line(`bodyPaddingBlock: ${wave7Token(source, { state: 'default' }, 'body', 'padding-block', 't.spacingSm')}`);
      });
      writer.line(')');
    });
  });
  return { path: `${typeName}.swift`, content: writer.toString() };
}

function emitCopyButton(source, version) {
  const typeName = publicType(source.name);
  const timeoutDefault = Number(source.props?.timeout?.default ?? 2000);
  const iconOnlyDefault = source.props?.iconOnly?.default !== false;
  const variants = source.props?.variant?.values ?? ['ghost', 'secondary', 'soft'];
  const sizes = source.props?.size?.values ?? ['sm', 'md', 'lg', 'xl'];
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  writer.block('public enum WerewolfCopyButtonVariant {', () => {
    for (const v of variants) writer.line(`case ${swiftEnumCase(v)}`);
  });
  writer.blank();
  writer.block('public enum WerewolfCopyButtonSize {', () => {
    for (const s of sizes) writer.line(`case ${swiftEnumCase(s)}`);
  });
  writer.blank();
  writer.block(`public struct ${typeName}: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.blank();
    writer.line('private let value: String');
    writer.line('private let label: String?');
    writer.line('private let copiedLabel: String?');
    writer.line('private let variant: WerewolfCopyButtonVariant');
    writer.line('private let size: WerewolfCopyButtonSize');
    writer.line('private let iconOnly: Bool');
    writer.line('private let timeout: Int');
    writer.line('private let disabled: Bool');
    writer.line('private let onCopy: ((String) -> Void)?');
    writer.blank();
    writer.block('public init(', () => {
      writer.line('value: String,');
      writer.line('label: String? = nil,');
      writer.line('copiedLabel: String? = nil,');
      writer.line('variant: WerewolfCopyButtonVariant = .ghost,');
      writer.line('size: WerewolfCopyButtonSize = .md,');
      writer.line(`iconOnly: Bool = ${iconOnlyDefault},`);
      writer.line(`timeout: Int = ${timeoutDefault},`);
      writer.line('disabled: Bool = false,');
      writer.line('onCopy: ((String) -> Void)? = nil');
    }, ') {');
    writer.indent(() => {
      writer.line('self.value = value');
      writer.line('self.label = label');
      writer.line('self.copiedLabel = copiedLabel');
      writer.line('self.variant = variant');
      writer.line('self.size = size');
      writer.line('self.iconOnly = iconOnly');
      writer.line('self.timeout = timeout');
      writer.line('self.disabled = disabled');
      writer.line('self.onCopy = onCopy');
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line('WerewolfCopyButtonView(');
      writer.indent(() => {
        writer.line('value: value,');
        writer.line('label: label,');
        writer.line('copiedLabel: copiedLabel,');
        writer.line('iconOnly: iconOnly,');
        writer.line('timeout: timeout,');
        writer.line('disabled: disabled,');
        writer.line('onCopy: onCopy,');
        writer.line('style: style');
      });
      writer.line(')');
      writer.line('.werewolfPressScale(false)');
    });
    writer.blank();
    writer.block('private var style: WerewolfCopyButtonStyle {', () => {
      writer.line(`_ = ${wave7Token(source, { state: 'default', variant: 'ghost', size: 'md' }, 'root', 'font-family', 't.fontFamilySans')}`);
      writer.line('let height: CGFloat');
      writer.line('let paddingInline: CGFloat');
      writer.line('let gap: CGFloat');
      writer.line('let fontSize: CGFloat');
      writer.line('let iconWidth: CGFloat');
      writer.line('let iconHeight: CGFloat');
      writer.line('switch size {');
      for (const s of sizes) {
        writer.line(`// werewolf:size=${s}`);
        writer.line(`case .${swiftEnumCase(s)}:`);
        writer.indent(() => {
          writer.line(`height = ${wave7Token(source, { state: 'default', variant: 'ghost', size: s }, 'root', 'height', 't.sizeElementMd')}`);
          writer.line(`paddingInline = ${wave7Token(source, { state: 'default', variant: 'ghost', size: s }, 'root', 'padding-inline', 't.spacingMd')}`);
          writer.line(`gap = ${wave7Token(source, { state: 'default', variant: 'ghost', size: s }, 'root', 'gap', 't.spacingSm')}`);
          writer.line(`fontSize = ${wave7Token(source, { state: 'default', variant: 'ghost', size: s }, 'root', 'font-size', 't.fontSizeSm')}`);
          writer.line(`iconWidth = ${wave7Token(source, { state: 'default', variant: 'ghost', size: s }, 'icon', 'width', 't.sizeIconMd')}`);
          writer.line(`iconHeight = ${wave7Token(source, { state: 'default', variant: 'ghost', size: s }, 'icon', 'height', 't.sizeIconMd')}`);
        });
      }
      writer.line('}');
      writer.line('let backgroundColor: Color');
      writer.line('let isSeated: Bool');
      writer.line('let shadow: [WerewolfShadowLayer]?');
      writer.line('let textColor: Color');
      writer.line('let hoverTextColor: Color');
      writer.line('let iconColor: Color');
      writer.line('let hoverIconColor: Color');
      writer.line('let hoverOverlay: Color');
      writer.line('let pressedOverlay: Color');
      writer.line('switch variant {');
      for (const v of variants) {
        const bg = wave7Token(source, { state: 'default', variant: v, size: 'md' }, 'root', 'background-color', '.clear');
        const sh = wave7Token(source, { state: 'default', variant: v, size: 'md' }, 'root', 'box-shadow', 'nil');
        const tc = wave7Token(source, { state: 'default', variant: v, size: 'md' }, 'root', 'color', 't.colorTextPrimary');
        const htc = wave7Token(source, { state: 'hover', variant: v, size: 'md' }, 'root', 'color', tc);
        const ic = wave7Token(source, { state: 'default', variant: v, size: 'md' }, 'icon', 'color', 't.colorIconSecondary');
        const hic = wave7Token(source, { state: 'hover', variant: v, size: 'md' }, 'icon', 'color', ic);
        const ho = wave7Token(source, { state: 'hover', variant: v, size: 'md' }, 'root', 'overlay', 't.colorOverlayHover');
        const po = wave7Token(source, { state: 'pressed', variant: v, size: 'md' }, 'root', 'overlay', 't.colorOverlayPressed');
        writer.line(`// werewolf:variant=${v}`);
        writer.line(`case .${swiftEnumCase(v)}:`);
        writer.indent(() => {
          writer.line(`backgroundColor = ${bg}`);
          writer.line(`isSeated = ${v === 'secondary' ? 'true' : 'false'}`);
          writer.line(`shadow = ${sh}`);
          writer.line(`textColor = ${tc}`);
          writer.line(`hoverTextColor = ${htc}`);
          writer.line(`iconColor = ${ic}`);
          writer.line(`hoverIconColor = ${hic}`);
          writer.line(`hoverOverlay = ${ho}`);
          writer.line(`pressedOverlay = ${po}`);
        });
      }
      writer.line('}');
      writer.line('return WerewolfCopyButtonStyle(');
      writer.indent(() => {
        writer.line(`borderRadius: ${wave7Token(source, { state: 'default', variant: 'ghost', size: 'md' }, 'root', 'border-radius', 't.radiusElement')},`);
        writer.line(`borderWidth: ${wave7Token(source, { state: 'default', variant: 'ghost', size: 'md' }, 'root', 'border-width', 't.borderWidth')},`);
        writer.line('fontSize: fontSize,');
        writer.line(`fontWeight: ${wave7Token(source, { state: 'default', variant: 'ghost', size: 'md' }, 'root', 'font-weight', 't.fontWeightMedium')},`);
        writer.line('height: height,');
        writer.line('paddingInline: paddingInline,');
        writer.line('gap: gap,');
        writer.line('iconWidth: iconWidth,');
        writer.line('iconHeight: iconHeight,');
        writer.line('backgroundColor: backgroundColor,');
        writer.line('isSeated: isSeated,');
        writer.line('shadow: shadow,');
        writer.line('textColor: textColor,');
        writer.line('hoverTextColor: hoverTextColor,');
        writer.line('iconColor: iconColor,');
        writer.line('hoverIconColor: hoverIconColor,');
        writer.line('successColor: t.colorTextSuccess,');
        writer.line(`disabledBackgroundColor: ${wave7Token(source, { state: 'disabled', variant: 'ghost', size: 'md' }, 'root', 'background-color', 't.colorBackgroundDisabled')},`);
        writer.line(`disabledTextColor: ${wave7Token(source, { state: 'disabled', variant: 'ghost', size: 'md' }, 'root', 'color', 't.colorTextDisabled')},`);
        writer.line(`disabledIconColor: ${wave7Token(source, { state: 'disabled', variant: 'ghost', size: 'md' }, 'icon', 'color', 't.colorIconDisabled')},`);
        writer.line('hoverOverlay: hoverOverlay,');
        writer.line('pressedOverlay: pressedOverlay,');
        writer.line(`scalePressed: ${wave7Token(source, { state: 'pressed', variant: 'ghost', size: 'md' }, 'root', 'scale', 't.scalePressed')},`);
        writer.line(`transitionDuration: ${wave7Token(source, { state: 'default', variant: 'ghost', size: 'md' }, 'root', 'transition-duration', 't.durationFast')},`);
        writer.line(`transitionEasing: ${wave7Token(source, { state: 'default', variant: 'ghost', size: 'md' }, 'root', 'transition-timing-function', 't.easeStandard')},`);
        writer.line(`focusRingColor: ${wave7Token(source, { state: 'focus-visible', variant: 'ghost', size: 'md' }, 'root', 'outline-color', 't.colorFocusRing')},`);
        writer.line(`focusRingWidth: ${wave7Token(source, { state: 'focus-visible', variant: 'ghost', size: 'md' }, 'root', 'outline-width', 't.outlineWidthFocusRing')},`);
        writer.line(`focusRingOffset: ${wave7Token(source, { state: 'focus-visible', variant: 'ghost', size: 'md' }, 'root', 'outline-offset', 't.outlineOffsetFocusRing')}`);
      });
      writer.line(')');
    });
  });
  return { path: `${typeName}.swift`, content: writer.toString() };
}

function emitToolCall(source, version) {
  const typeName = publicType(source.name);
  const statuses = source.props?.status?.values ?? ['running', 'success', 'error'];
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  writer.block('public enum WerewolfToolCallStatus {', () => {
    for (const s of statuses) writer.line(`case ${swiftEnumCase(s)}`);
  });
  writer.blank();
  writer.block(`public struct ${typeName}<Content: View>: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.blank();
    writer.line('private let title: String');
    writer.line('private let tool: String?');
    writer.line('private let status: WerewolfToolCallStatus');
    writer.line('private let duration: String?');
    writer.line('private let input: String?');
    writer.line('private let output: String?');
    writer.line('private let open: Bool?');
    writer.line('private let defaultOpen: Bool');
    writer.line('private let onOpenChange: ((Bool) -> Void)?');
    writer.line('private let labels: WerewolfToolCallLabels?');
    writer.line('private let content: Content');
    writer.blank();
    writer.block('public init(', () => {
      writer.line('title: String,');
      writer.line('tool: String? = nil,');
      writer.line('status: WerewolfToolCallStatus = .success,');
      writer.line('duration: String? = nil,');
      writer.line('input: String? = nil,');
      writer.line('output: String? = nil,');
      writer.line('open: Bool? = nil,');
      writer.line('defaultOpen: Bool = false,');
      writer.line('onOpenChange: ((Bool) -> Void)? = nil,');
      writer.line('labels: WerewolfToolCallLabels? = nil,');
      writer.line('@ViewBuilder content: () -> Content');
    }, ') {');
    writer.indent(() => {
      writer.line('self.title = title');
      writer.line('self.tool = tool');
      writer.line('self.status = status');
      writer.line('self.duration = duration');
      writer.line('self.input = input');
      writer.line('self.output = output');
      writer.line('self.open = open');
      writer.line('self.defaultOpen = defaultOpen');
      writer.line('self.onOpenChange = onOpenChange');
      writer.line('self.labels = labels');
      writer.line('self.content = content()');
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line('WerewolfToolCallView(');
      writer.indent(() => {
        writer.line('title: title,');
        writer.line('tool: tool,');
        writer.line('kind: kind,');
        writer.line('duration: duration,');
        writer.line('input: input,');
        writer.line('output: output,');
        writer.line('hasContent: Content.self != EmptyView.self,');
        writer.line('open: open,');
        writer.line('defaultOpen: defaultOpen,');
        writer.line('onOpenChange: onOpenChange,');
        writer.line('labels: labels ?? WerewolfToolCallLabels(strings: strings),');
        writer.line('style: style,');
        writer.line('content: { content }');
      });
      writer.line(')');
    });
    writer.blank();
    writer.block('private var kind: WerewolfToolCallKind {', () => {
      writer.line('switch status {');
      for (const s of statuses) {
        const c = swiftEnumCase(s);
        writer.line(`// werewolf:status=${s}`);
        writer.line(`case .${c}:`);
        writer.indent(() => writer.line(`return .${c}`));
      }
      writer.line('}');
    });
    writer.blank();
    writer.block('private var style: WerewolfToolCallStyle {', () => {
      writer.line(`_ = ${wave7Token(source, { state: 'default', status: 'success' }, 'root', 'font-family', 't.fontFamilySans')}`);
      writer.line(`_ = ${wave7Token(source, { state: 'default', status: 'success' }, 'tool', 'font-family', 't.fontFamilyMono')}`);
      writer.line('let statusColor: Color');
      writer.line('let outputPayloadBorderColor: Color');
      writer.line('let outputPayloadBackgroundColor: Color');
      writer.line('let outputPayloadTextColor: Color');
      writer.line('switch status {');
      for (const s of statuses) {
        writer.line(`// werewolf:status=${s}`);
        writer.line(`case .${swiftEnumCase(s)}:`);
        writer.indent(() => {
          writer.line(`statusColor = ${wave7Token(source, { state: 'default', status: s }, 'status', 'color', 't.colorIconSecondary')}`);
          writer.line(`outputPayloadBorderColor = ${wave7Token(source, { state: 'default', status: s }, 'payload', 'border-color', 't.colorBorder')}`);
          writer.line(`outputPayloadBackgroundColor = ${wave7Token(source, { state: 'default', status: s }, 'payload', 'background-color', 't.colorBackgroundPage')}`);
          writer.line(`outputPayloadTextColor = ${wave7Token(source, { state: 'default', status: s }, 'payload', 'color', 't.colorTextSecondary')}`);
        });
      }
      writer.line('}');
      writer.line('return WerewolfToolCallStyle(');
      writer.indent(() => {
        writer.line(`rootBackgroundColor: ${wave7Token(source, { state: 'default', status: 'success' }, 'root', 'background-color', 't.colorBackgroundSunken')},`);
        writer.line(`rootBorderColor: ${wave7Token(source, { state: 'default', status: 'success' }, 'root', 'border-color', 't.colorBorder')},`);
        writer.line(`rootBorderWidth: ${wave7Token(source, { state: 'default', status: 'success' }, 'root', 'border-width', 't.borderWidth')},`);
        writer.line(`rootRadius: ${wave7Token(source, { state: 'default', status: 'success' }, 'root', 'border-radius', 't.radiusContainer')},`);
        writer.line(`rootTextColor: ${wave7Token(source, { state: 'default', status: 'success' }, 'root', 'color', 't.colorTextPrimary')},`);
        writer.line(`headerMinHeight: ${wave7Token(source, { state: 'default', status: 'success' }, 'header', 'min-height', 't.sizeElementMd')},`);
        writer.line(`headerPaddingInline: ${wave7Token(source, { state: 'default', status: 'success' }, 'header', 'padding-inline', 't.spacingMd')},`);
        writer.line(`headerPaddingBlock: ${wave7Token(source, { state: 'default', status: 'success' }, 'header', 'padding-block', 't.spacingSm')},`);
        writer.line(`headerGap: ${wave7Token(source, { state: 'default', status: 'success' }, 'header', 'gap', 't.spacingSm')},`);
        writer.line(`headerRadius: ${wave7Token(source, { state: 'default', status: 'success' }, 'header', 'border-radius', 't.radiusContainer')},`);
        writer.line(`headerHoverOverlay: ${wave7Token(source, { state: 'hover', status: 'success' }, 'header', 'overlay', 't.colorOverlayHover')},`);
        writer.line(`headerPressedOverlay: ${wave7Token(source, { state: 'pressed', status: 'success' }, 'header', 'overlay', 't.colorOverlayPressed')},`);
        writer.line(`headerTransitionDuration: ${wave7Token(source, { state: 'default', status: 'success' }, 'header', 'transition-duration', 't.durationFast')},`);
        writer.line(`headerTransitionEasing: ${wave7Token(source, { state: 'default', status: 'success' }, 'header', 'transition-timing-function', 't.easeStandard')},`);
        writer.line('statusColor: statusColor,');
        writer.line(`titleFontSize: ${wave7Token(source, { state: 'default', status: 'success' }, 'title', 'font-size', 't.fontSizeSm')},`);
        writer.line(`titleFontWeight: ${wave7Token(source, { state: 'default', status: 'success' }, 'title', 'font-weight', 't.fontWeightMedium')},`);
        writer.line(`titleColor: ${wave7Token(source, { state: 'default', status: 'success' }, 'title', 'color', 't.colorTextPrimary')},`);
        writer.line(`toolFontSize: ${wave7Token(source, { state: 'default', status: 'success' }, 'tool', 'font-size', 't.fontSizeXs')},`);
        writer.line(`toolColor: ${wave7Token(source, { state: 'default', status: 'success' }, 'tool', 'color', 't.colorTextTertiary')},`);
        writer.line(`durationFontSize: ${wave7Token(source, { state: 'default', status: 'success' }, 'duration', 'font-size', 't.fontSizeXs')},`);
        writer.line(`durationColor: ${wave7Token(source, { state: 'default', status: 'success' }, 'duration', 'color', 't.colorTextTertiary')},`);
        writer.line(`chevronColor: ${wave7Token(source, { state: 'default', status: 'success' }, 'chevron', 'color', 't.colorIconSecondary')},`);
        writer.line(`chevronTransitionDuration: ${wave7Token(source, { state: 'default', status: 'success' }, 'chevron', 'transition-duration', 't.durationMedium')},`);
        writer.line(`chevronTransitionEasing: ${wave7Token(source, { state: 'default', status: 'success' }, 'chevron', 'transition-timing-function', 't.easeStandard')},`);
        writer.line(`contentFontSize: ${wave7Token(source, { state: 'default', status: 'success' }, 'content', 'font-size', 't.fontSizeSm')},`);
        writer.line(`contentColor: ${wave7Token(source, { state: 'default', status: 'success' }, 'content', 'color', 't.colorTextSecondary')},`);
        writer.line(`contentTransitionDuration: ${wave7Token(source, { state: 'default', status: 'success' }, 'content', 'transition-duration', 't.durationMedium')},`);
        writer.line(`contentTransitionEasing: ${wave7Token(source, { state: 'default', status: 'success' }, 'content', 'transition-timing-function', 't.easeEnter')},`);
        writer.line(`bodyPadding: ${wave7Token(source, { state: 'default', status: 'success' }, 'body', 'padding', 't.spacingMd')},`);
        writer.line(`bodyGap: ${wave7Token(source, { state: 'default', status: 'success' }, 'body', 'gap', 't.spacingSm')},`);
        writer.line(`bodyBorderTopWidth: ${wave7Token(source, { state: 'default', status: 'success' }, 'body', 'border-top-width', 't.borderWidth')},`);
        writer.line(`bodyBorderColor: ${wave7Token(source, { state: 'default', status: 'success' }, 'body', 'border-color', 't.colorBorder')},`);
        writer.line(`labelFontSize: ${wave7Token(source, { state: 'default', status: 'success' }, 'label', 'font-size', 't.fontSizeXs')},`);
        writer.line(`labelFontWeight: ${wave7Token(source, { state: 'default', status: 'success' }, 'label', 'font-weight', 't.fontWeightMedium')},`);
        writer.line(`labelColor: ${wave7Token(source, { state: 'default', status: 'success' }, 'label', 'color', 't.colorTextSecondary')},`);
        writer.line(`payloadRadius: ${wave7Token(source, { state: 'default', status: 'success' }, 'payload', 'border-radius', 't.radiusInner')},`);
        writer.line(`payloadBorderWidth: ${wave7Token(source, { state: 'default', status: 'success' }, 'payload', 'border-width', 't.borderWidth')},`);
        writer.line(`payloadBorderColor: ${wave7Token(source, { state: 'default', status: 'success' }, 'payload', 'border-color', 't.colorBorder')},`);
        writer.line(`payloadBackgroundColor: ${wave7Token(source, { state: 'default', status: 'success' }, 'payload', 'background-color', 't.colorBackgroundPage')},`);
        writer.line(`payloadPaddingInline: ${wave7Token(source, { state: 'default', status: 'success' }, 'payload', 'padding-inline', 't.spacingSm')},`);
        writer.line(`payloadPaddingBlock: ${wave7Token(source, { state: 'default', status: 'success' }, 'payload', 'padding-block', 't.spacingXs')},`);
        writer.line(`payloadFontSize: ${wave7Token(source, { state: 'default', status: 'success' }, 'payload', 'font-size', 't.fontSizeXs')},`);
        writer.line(`payloadTextColor: ${wave7Token(source, { state: 'default', status: 'success' }, 'payload', 'color', 't.colorTextSecondary')},`);
        writer.line('outputPayloadBorderColor: outputPayloadBorderColor,');
        writer.line('outputPayloadBackgroundColor: outputPayloadBackgroundColor,');
        writer.line('outputPayloadTextColor: outputPayloadTextColor,');
        writer.line(`focusRingColor: ${wave7Token(source, { state: 'focus-visible', status: 'success' }, 'header', 'outline-color', 't.colorFocusRing')},`);
        writer.line(`focusRingWidth: ${wave7Token(source, { state: 'focus-visible', status: 'success' }, 'header', 'outline-width', 't.outlineWidthFocusRing')},`);
        writer.line(`focusRingOffset: ${wave7Token(source, { state: 'focus-visible', status: 'success' }, 'header', 'outline-offset', 't.outlineOffsetFocusRing')}`);
      });
      writer.line(')');
    });
  });
  writer.blank();
  writer.block(`public extension ${typeName} where Content == EmptyView {`, () => {
    writer.block('init(', () => {
      writer.line('title: String,');
      writer.line('tool: String? = nil,');
      writer.line('status: WerewolfToolCallStatus = .success,');
      writer.line('duration: String? = nil,');
      writer.line('input: String? = nil,');
      writer.line('output: String? = nil,');
      writer.line('open: Bool? = nil,');
      writer.line('defaultOpen: Bool = false,');
      writer.line('onOpenChange: ((Bool) -> Void)? = nil,');
      writer.line('labels: WerewolfToolCallLabels? = nil');
    }, ') {');
    writer.indent(() => {
      writer.line('self.init(');
      writer.indent(() => {
        writer.line('title: title,');
        writer.line('tool: tool,');
        writer.line('status: status,');
        writer.line('duration: duration,');
        writer.line('input: input,');
        writer.line('output: output,');
        writer.line('open: open,');
        writer.line('defaultOpen: defaultOpen,');
        writer.line('onOpenChange: onOpenChange,');
        writer.line('labels: labels,');
        writer.line('content: { EmptyView() }');
      });
      writer.line(')');
    });
    writer.line('}');
  });
  return { path: `${typeName}.swift`, content: writer.toString() };
}

function emitCitation(source, version) {
  const typeName = publicType(source.name);
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  writer.block(`public struct ${typeName}: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@State private var storedOpen: Bool');
    writer.blank();
    writer.line('private let title: String');
    writer.line('private let href: String');
    writer.line('private let index: String?');
    writer.line('private let domain: String?');
    writer.line('private let snippet: String?');
    writer.line('private let showDomain: Bool');
    writer.line('private let open: Bool?');
    writer.line('private let onOpenChange: ((Bool) -> Void)?');
    writer.line('private let accessibilityLabel: String?');
    writer.blank();
    writer.block('public init(', () => {
      writer.line('title: String,');
      writer.line('href: String,');
      writer.line('index: String? = nil,');
      writer.line('domain: String? = nil,');
      writer.line('snippet: String? = nil,');
      writer.line('showDomain: Bool = false,');
      writer.line('open: Bool? = nil,');
      writer.line('defaultOpen: Bool = false,');
      writer.line('onOpenChange: ((Bool) -> Void)? = nil,');
      writer.line('accessibilityLabel: String? = nil');
    }, ') {');
    writer.indent(() => {
      writer.line('self.title = title');
      writer.line('self.href = href');
      writer.line('self.index = index');
      writer.line('self.domain = domain');
      writer.line('self.snippet = snippet');
      writer.line('self.showDomain = showDomain');
      writer.line('self.open = open');
      writer.line('self._storedOpen = State(initialValue: defaultOpen)');
      writer.line('self.onOpenChange = onOpenChange');
      writer.line('self.accessibilityLabel = accessibilityLabel');
    });
    writer.line('}');
    writer.blank();
    writer.block('private var isOpenBinding: Binding<Bool> {', () => {
      writer.line('Binding(');
      writer.indent(() => {
        writer.line('get: { open ?? storedOpen },');
        writer.block('set: { next in', () => {
          writer.line('if open == nil { storedOpen = next }');
          writer.line('onOpenChange?(next)');
        });
      });
      writer.line(')');
    });
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line('let resolvedDomain = domain.flatMap { $0.isEmpty ? nil : $0 } ?? werewolfCitationDeriveDomain(href)');
      writer.line('let resolvedStyle = style');
      writer.block('WerewolfPopover(isPresented: isOpenBinding, side: .bottom) {', () => {
        writer.line('WerewolfCitationTriggerView(');
        writer.indent(() => {
          writer.line('index: index,');
          writer.line('title: title,');
          writer.line('resolvedDomain: resolvedDomain,');
          writer.line('showDomain: showDomain,');
          writer.line('accessibilityLabel: accessibilityLabel,');
          writer.line('style: resolvedStyle,');
          writer.line('onPress: { isOpenBinding.wrappedValue.toggle() }');
        });
        writer.line(')');
      }, '} content: {');
      writer.indent(() => {
        writer.line('WerewolfCitationContentView(');
        writer.indent(() => {
          writer.line('title: title,');
          writer.line('href: href,');
          writer.line('resolvedDomain: resolvedDomain,');
          writer.line('snippet: snippet,');
          writer.line('style: resolvedStyle');
        });
        writer.line(')');
      });
      writer.line('}');
    });
    writer.blank();
    writer.block('private var style: WerewolfCitationStyle {', () => {
      writer.line(`_ = ${wave7Token(source, { state: 'default' }, 'root', 'font-family', 't.fontFamilyMono')}`);
      writer.line(`_ = ${wave7Token(source, { state: 'default' }, 'link', 'font-family', 't.fontFamilySans')}`);
      writer.line('return WerewolfCitationStyle(');
      writer.indent(() => {
        writer.line(`rootMinHeight: ${wave7Token(source, { state: 'default' }, 'root', 'height', 't.sizeInlineSm')},`);
        writer.line(`rootRadius: ${wave7Token(source, { state: 'default' }, 'root', 'border-radius', 't.radiusFull')},`);
        writer.line(`rootBackgroundColor: ${wave7Token(source, { state: 'default' }, 'root', 'background-color', 't.colorBackgroundGray')},`);
        writer.line(`rootTextColor: ${wave7Token(source, { state: 'default' }, 'root', 'color', 't.colorTextSecondary')},`);
        writer.line(`rootFontSize: ${wave7Token(source, { state: 'default' }, 'root', 'font-size', 't.fontSizeXs')},`);
        writer.line(`rootFontWeight: ${wave7Token(source, { state: 'default' }, 'root', 'font-weight', 't.fontWeightMedium')},`);
        writer.line(`rootPaddingInline: ${wave7Token(source, { state: 'default' }, 'root', 'padding-inline', 't.spacingXs')},`);
        writer.line(`rootGap: ${wave7Token(source, { state: 'default' }, 'root', 'gap', 't.spacing2xs')},`);
        writer.line(`rootHoverOverlay: ${wave7Token(source, { state: 'hover' }, 'root', 'overlay', 't.colorOverlayHover')},`);
        writer.line(`rootPressedOverlay: ${wave7Token(source, { state: 'pressed' }, 'root', 'overlay', 't.colorOverlayPressed')},`);
        writer.line(`rootTransitionDuration: ${wave7Token(source, { state: 'default' }, 'root', 'transition-duration', 't.durationFast')},`);
        writer.line(`rootTransitionEasing: ${wave7Token(source, { state: 'default' }, 'root', 'transition-timing-function', 't.easeStandard')},`);
        writer.line(`contentGap: ${wave7Token(source, { state: 'default' }, 'content', 'gap', 't.spacingXs')},`);
        writer.line(`domainFontSize: ${wave7Token(source, { state: 'default' }, 'domain', 'font-size', 't.fontSizeXs')},`);
        writer.line(`domainColor: ${wave7Token(source, { state: 'default' }, 'domain', 'color', 't.colorTextTertiary')},`);
        writer.line(`domainGap: ${wave7Token(source, { state: 'default' }, 'domain', 'gap', 't.spacingSm')},`);
        writer.line(`linkRadius: ${wave7Token(source, { state: 'default' }, 'link', 'border-radius', 't.radiusInner')},`);
        writer.line(`linkFontSize: ${wave7Token(source, { state: 'default' }, 'link', 'font-size', 't.fontSizeSm')},`);
        writer.line(`linkFontWeight: ${wave7Token(source, { state: 'default' }, 'link', 'font-weight', 't.fontWeightMedium')},`);
        writer.line(`linkColor: ${wave7Token(source, { state: 'default' }, 'link', 'color', 't.colorTextPrimary')},`);
        writer.line(`linkTransitionDuration: ${wave7Token(source, { state: 'default' }, 'link', 'transition-duration', 't.durationFast')},`);
        writer.line(`linkTransitionEasing: ${wave7Token(source, { state: 'default' }, 'link', 'transition-timing-function', 't.easeStandard')},`);
        writer.line(`snippetFontSize: ${wave7Token(source, { state: 'default' }, 'snippet', 'font-size', 't.fontSizeXs')},`);
        writer.line(`snippetColor: ${wave7Token(source, { state: 'default' }, 'snippet', 'color', 't.colorTextSecondary')},`);
        writer.line(`focusRingColor: ${wave7Token(source, { state: 'focus-visible' }, 'root', 'outline-color', 't.colorFocusRing')},`);
        writer.line(`focusRingWidth: ${wave7Token(source, { state: 'focus-visible' }, 'root', 'outline-width', 't.outlineWidthFocusRing')},`);
        writer.line(`focusRingOffset: ${wave7Token(source, { state: 'focus-visible' }, 'root', 'outline-offset', 't.outlineOffsetFocusRing')}`);
      });
      writer.line(')');
    });
  });
  return { path: `${typeName}.swift`, content: writer.toString() };
}

function emitToolbar(source, version) {
  const typeName = publicType(source.name);
  const rootGap = calendarToken(source, 'default', 'root', 'gap', 't.spacingXs');
  const rootFontFamily = calendarToken(source, 'default', 'root', 'font-family', 't.fontFamilySans');
  const groupGap = calendarToken(source, 'default', 'group', 'gap', 't.spacingXs');
  const separatorColor = calendarToken(source, 'default', 'separator', 'border-color', 't.colorBorder');
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  writer.block('public enum WerewolfToolbarOrientation {', () => {
    writer.line('case horizontal');
    writer.line('case vertical');
  });
  writer.blank();
  writer.block('private struct WerewolfToolbarOrientationKey: EnvironmentKey {', () => {
    writer.line('static let defaultValue: WerewolfToolbarOrientation = .horizontal');
  });
  writer.blank();
  writer.block('private extension EnvironmentValues {', () => {
    writer.block('var werewolfToolbarOrientation: WerewolfToolbarOrientation {', () => {
      writer.line('get { self[WerewolfToolbarOrientationKey.self] }');
      writer.line('set { self[WerewolfToolbarOrientationKey.self] = newValue }');
    });
  });
  writer.blank();
  writer.block(`public struct ${typeName}<ControlsContent: View>: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('private let orientation: WerewolfToolbarOrientation');
    writer.line('private let accessibilityLabel: String?');
    writer.line('private let controls: ControlsContent');
    writer.blank();
    writer.block('public init(', () => {
      writer.line('orientation: WerewolfToolbarOrientation = .horizontal,');
      writer.line('accessibilityLabel: String? = nil,');
      writer.line('@ViewBuilder controls: () -> ControlsContent');
    }, ') {');
    writer.indent(() => {
      writer.line('self.orientation = orientation');
      writer.line('self.accessibilityLabel = accessibilityLabel');
      writer.line('self.controls = controls()');
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line('let label = accessibilityLabel.flatMap { $0.isEmpty ? nil : $0 }');
      writer.block('Group {', () => {
        writer.block('if orientation == .vertical {', () => {
          writer.block(`VStack(alignment: .center, spacing: ${rootGap}) {`, () => {
            writer.line('controls');
          });
          writer.line('.fixedSize(horizontal: true, vertical: false)');
        }, '} else {');
        writer.indent(() => {
          writer.block(`HStack(alignment: .center, spacing: ${rootGap}) {`, () => {
            writer.line('controls');
          });
          writer.line('.fixedSize(horizontal: false, vertical: true)');
        });
        writer.line('}');
      });
      writer.line('.environment(\\.werewolfToolbarOrientation, orientation)');
      writer.line('.applying(label) { $0.accessibilityElement(children: .contain).accessibilityLabel($1) }');
    });
    writer.blank();
    writer.line(`private var rootFontFamily: String { ${rootFontFamily} }`);
  });
  writer.blank();
  writer.block('public struct WerewolfToolbarGroup<ControlsContent: View>: View {', () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.werewolfToolbarOrientation) private var orientation');
    writer.line('private let accessibilityLabel: String?');
    writer.line('private let controls: ControlsContent');
    writer.blank();
    writer.block('public init(', () => {
      writer.line('accessibilityLabel: String? = nil,');
      writer.line('@ViewBuilder controls: () -> ControlsContent');
    }, ') {');
    writer.indent(() => {
      writer.line('self.accessibilityLabel = accessibilityLabel');
      writer.line('self.controls = controls()');
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line('let label = accessibilityLabel.flatMap { $0.isEmpty ? nil : $0 }');
      writer.block('Group {', () => {
        writer.block('if orientation == .vertical {', () => {
          writer.block(`VStack(alignment: .center, spacing: ${groupGap}) {`, () => {
            writer.line('controls');
          });
        }, '} else {');
        writer.indent(() => {
          writer.block(`HStack(alignment: .center, spacing: ${groupGap}) {`, () => {
            writer.line('controls');
          });
        });
        writer.line('}');
      });
      writer.line('.applying(label) { $0.accessibilityElement(children: .contain).accessibilityLabel($1) }');
    });
  });
  writer.blank();
  writer.block('public struct WerewolfToolbarSeparator: View {', () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.werewolfToolbarOrientation) private var orientation');
    writer.blank();
    writer.line('public init() {}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line('let isVertical = orientation == .vertical');
      writer.line('Rectangle()');
      writer.indent(() => {
        writer.line(`.fill(${separatorColor})`);
        writer.line('.frame(width: isVertical ? nil : t.borderWidth, height: isVertical ? t.borderWidth : nil)');
        writer.line('.frame(maxWidth: isVertical ? .infinity : nil, maxHeight: isVertical ? nil : .infinity)');
        writer.line('.padding(isVertical ? .vertical : .horizontal, t.spacing2xs)');
        writer.line('.accessibilityHidden(true)');
      });
    });
  });
  emitHelpers(writer, writer.toString());
  return { path: `${typeName}.swift`, content: writer.toString() };
}

function emitLogo(source, version) {
  const typeName = publicType(source.name);
  const sizes = source.props?.size?.values ?? ['sm', 'md', 'lg', 'xl'];
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  writer.block('public enum WerewolfLogoSize {', () => {
    for (const s of sizes) writer.line(`case ${swiftEnumCase(s)}`);
  });
  writer.blank();
  writer.block(`public struct ${typeName}: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.blank();
    writer.line('private let brand: WerewolfLogoBrand?');
    writer.line('private let country: WerewolfLogoCountry?');
    writer.line('private let size: WerewolfLogoSize');
    writer.line('private let colored: Bool');
    writer.line('private let label: String?');
    writer.blank();
    writer.block('public init(', () => {
      writer.line('name: WerewolfLogoBrand = .werewolf,');
      writer.line('size: WerewolfLogoSize = .md,');
      writer.line('colored: Bool = true,');
      writer.line('label: String? = nil');
    }, ') {');
    writer.indent(() => {
      writer.line('self.brand = name');
      writer.line('self.country = nil');
      writer.line('self.size = size');
      writer.line('self.colored = colored');
      writer.line('self.label = label');
    });
    writer.line('}');
    writer.blank();
    writer.block('public init(', () => {
      writer.line('country: WerewolfLogoCountry,');
      writer.line('size: WerewolfLogoSize = .md,');
      writer.line('label: String? = nil');
    }, ') {');
    writer.indent(() => {
      writer.line('self.brand = nil');
      writer.line('self.country = country');
      writer.line('self.size = size');
      writer.line('self.colored = true');
      writer.line('self.label = label');
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.block('if let country {', () => {
        writer.line('WerewolfLogoFlagView(country: country, label: label, style: style)');
      }, '} else {');
      writer.indent(() => {
        writer.line('WerewolfLogoBrandView(brand: brand ?? .werewolf, colored: colored, label: label, style: style)');
      });
      writer.line('}');
    });
    writer.blank();
    writer.block('private var width: CGFloat {', () => {
      writer.line('switch size {');
      for (const s of sizes) {
        const expr = s === 'sm' ? 't.sizeIconMd' : s === 'md' ? 't.sizeIconLg' : s === 'lg' ? 't.sizeInlineMd' : 't.sizeIconMd * 2';
        writer.line(`// werewolf:size=${s}`);
        writer.line(`case .${swiftEnumCase(s)}:`);
        writer.indent(() => writer.line(`return ${expr}`));
      }
      writer.line('}');
    });
    writer.blank();
    writer.block('private var style: WerewolfLogoStyle {', () => {
      writer.line('WerewolfLogoStyle(');
      writer.indent(() => {
        writer.line('width: width,');
        writer.line(`iconColor: ${wave7Token(source, { state: 'default', size: 'md' }, 'root', 'color', 't.colorIconPrimary')},`);
        writer.line(`borderColor: ${wave7Token(source, { state: 'default', size: 'md' }, 'root', 'border-color', 't.colorBorder')},`);
        writer.line(`borderWidth: ${wave7Token(source, { state: 'default', size: 'md' }, 'root', 'border-width', 't.borderWidth')},`);
        writer.line(`flagCornerRadius: ${wave7Token(source, { state: 'default', size: 'md' }, 'root', 'border-radius', 't.radiusInner')}`);
      });
      writer.line(')');
    });
  });
  return { path: `${typeName}.swift`, content: writer.toString() };
}

function emitPhoneInput(source, version) {
  const typeName = publicType(source.name);
  const sizes = source.props?.size?.values ?? ['sm', 'md', 'lg', 'xl'];
  const writer = new SwiftWriter();
  writer.line(`// Generated file, must not be edited by hand. Source: components/${source.name}.spec.json (werewolf-ui ${version}).`);
  writer.line('import SwiftUI');
  writer.blank();
  writer.block('public enum WerewolfPhoneInputSize {', () => {
    for (const s of sizes) writer.line(`case ${swiftEnumCase(s)}`);
  });
  writer.blank();
  writer.block(`public struct ${typeName}: View {`, () => {
    writer.line('@Environment(\\.werewolfTheme) private var t');
    writer.line('@Environment(\\.werewolfIcons) private var icons');
    writer.line('@Environment(\\.werewolfStrings) private var strings');
    writer.line('@State private var storedValue: String');
    writer.line('@State private var storedCountry: String');
    writer.line('@State private var isSheetOpen = false');
    writer.line('@State private var searchQuery = ""');
    writer.blank();
    writer.line('private let value: String?');
    writer.line('private let onValueChange: ((String) -> Void)?');
    writer.line('private let country: String?');
    writer.line('private let onCountryChange: ((String) -> Void)?');
    writer.line('private let countries: [String]?');
    writer.line('private let size: WerewolfPhoneInputSize');
    writer.line('private let placeholder: String');
    writer.line('private let disabled: Bool');
    writer.line('private let readOnly: Bool');
    writer.line('private let invalid: Bool');
    writer.line('private let labels: WerewolfPhoneInputLabels?');
    writer.line('private let accessibilityLabel: String?');
    writer.blank();
    writer.block('public init(', () => {
      writer.line('value: String? = nil,');
      writer.line('defaultValue: String = "",');
      writer.line('onValueChange: ((String) -> Void)? = nil,');
      writer.line('country: String? = nil,');
      writer.line('defaultCountry: String = "US",');
      writer.line('onCountryChange: ((String) -> Void)? = nil,');
      writer.line('countries: [String]? = nil,');
      writer.line('size: WerewolfPhoneInputSize = .md,');
      writer.line('placeholder: String = "",');
      writer.line('disabled: Bool = false,');
      writer.line('readOnly: Bool = false,');
      writer.line('invalid: Bool = false,');
      writer.line('labels: WerewolfPhoneInputLabels? = nil,');
      writer.line('accessibilityLabel: String? = nil');
    }, ') {');
    writer.indent(() => {
      writer.line('self.value = value');
      writer.line('self._storedValue = State(initialValue: defaultValue)');
      writer.line('self.onValueChange = onValueChange');
      writer.line('self.country = country');
      writer.line('self._storedCountry = State(initialValue: defaultCountry)');
      writer.line('self.onCountryChange = onCountryChange');
      writer.line('self.countries = countries');
      writer.line('self.size = size');
      writer.line('self.placeholder = placeholder');
      writer.line('self.disabled = disabled');
      writer.line('self.readOnly = readOnly');
      writer.line('self.invalid = invalid');
      writer.line('self.labels = labels');
      writer.line('self.accessibilityLabel = accessibilityLabel');
    });
    writer.line('}');
    writer.blank();
    writer.block('public var body: some View {', () => {
      writer.line('let available = WerewolfPhoneCountries.normalize(allowlist: countries)');
      writer.line('let currentCountry = WerewolfPhoneCountries.resolve(country ?? storedCountry, in: available)');
      writer.line('let currentValue = value ?? storedValue');
      writer.line('let resolvedLabels = labels ?? WerewolfPhoneInputLabels(strings: strings)');
      writer.line('let resolvedStyle = style');
      writer.line('WerewolfPhoneInputFieldView(');
      writer.indent(() => {
        writer.line('value: currentValue,');
        writer.block('onValueChange: { next in', () => {
          writer.line('if value == nil { storedValue = next }');
          writer.line('onValueChange?(next)');
        }, '},');
        writer.line('country: currentCountry,');
        writer.line('placeholder: placeholder,');
        writer.line('disabled: disabled,');
        writer.line('readOnly: readOnly,');
        writer.line('invalid: invalid,');
        writer.line('labels: resolvedLabels,');
        writer.line('accessibilityLabel: accessibilityLabel,');
        writer.line('style: resolvedStyle,');
        writer.block('onOpenPicker: {', () => {
          writer.line('searchQuery = ""');
          writer.line('isSheetOpen = true');
        });
      });
      writer.line(')');
      writer.line('.werewolfHitArea()');
      writer.block('.background {', () => {
        writer.block('WerewolfSheet(isPresented: $isSheetOpen, title: resolvedLabels.countrySelect, size: .lg) {', () => {
          writer.block('VStack(alignment: .leading, spacing: t.spacingSm) {', () => {
            writer.line('WerewolfInput(');
            writer.indent(() => {
              writer.line('value: searchQuery,');
              writer.line('onValueChange: { searchQuery = $0 },');
              writer.line('placeholder: resolvedLabels.searchPlaceholder,');
              writer.line('leadingIcon: icons.search.resizable().scaledToFit().frame(width: t.sizeIconMd, height: t.sizeIconMd),');
              writer.line('clearable: true,');
              writer.line('onClear: { searchQuery = "" },');
              writer.line('size: .md');
            });
            writer.line(')');
            writer.line('WerewolfPhoneCountryListView(');
            writer.indent(() => {
              writer.line('countries: available,');
              writer.line('selectedCode: currentCountry.code,');
              writer.line('query: searchQuery,');
              writer.line('labels: resolvedLabels,');
              writer.line('style: resolvedStyle,');
              writer.block('onSelect: { code in', () => {
                writer.line('if country == nil { storedCountry = code }');
                writer.line('onCountryChange?(code)');
                writer.line('isSheetOpen = false');
              });
            });
            writer.line(')');
          });
        });
      });
    });
    writer.blank();
    writer.block('private var style: WerewolfPhoneInputStyle {', () => {
      writer.line('let groupHeight: CGFloat');
      writer.line('let triggerPaddingInline: CGFloat');
      writer.line('let triggerGap: CGFloat');
      writer.line('let inputPaddingInline: CGFloat');
      writer.line('let flagWidth: CGFloat');
      writer.line('let chevronSize: CGFloat');
      writer.line('switch size {');
      for (const s of sizes) {
        writer.line(`// werewolf:size=${s}`);
        writer.line(`case .${swiftEnumCase(s)}:`);
        writer.indent(() => {
          writer.line(`groupHeight = ${wave7Token(source, { state: 'default', size: s }, 'group', 'height', 't.sizeElementMd')}`);
          writer.line(`triggerPaddingInline = ${wave7Token(source, { state: 'default', size: s }, 'trigger', 'padding-inline', 't.spacingSm')}`);
          writer.line(`triggerGap = ${wave7Token(source, { state: 'default', size: s }, 'trigger', 'gap', 't.spacingXs')}`);
          writer.line(`inputPaddingInline = ${wave7Token(source, { state: 'default', size: s }, 'input', 'padding-inline', 't.spacingMd')}`);
          writer.line(`flagWidth = ${s === 'xl' ? 't.sizeIconLg' : 't.sizeIconMd'}`);
          writer.line(`chevronSize = ${s === 'xl' ? 't.sizeIconLg' : 't.sizeIconMd'}`);
        });
      }
      writer.line('}');
      writer.line(`_ = ${wave7Token(source, { state: 'focus-visible', size: 'md' }, 'trigger', 'outline-color', 't.colorFocusRing')}`);
      writer.line('return WerewolfPhoneInputStyle(');
      writer.indent(() => {
        writer.line(`groupBackgroundColor: ${wave7Token(source, { state: 'default', size: 'md' }, 'group', 'background-color', 't.colorBackgroundWell')},`);
        writer.line(`groupFocusedBackgroundColor: ${wave7Token(source, { state: 'focus-visible', size: 'md' }, 'group', 'background-color', 't.colorBackgroundRaised')},`);
        writer.line(`groupBorderColor: ${wave7Token(source, { state: 'default', size: 'md' }, 'group', 'border-color', 't.colorBorderStrong')},`);
        writer.line(`groupHoverBorderColor: ${wave7Token(source, { state: 'hover', size: 'md' }, 'group', 'border-color', 't.colorBorderControl')},`);
        writer.line(`groupFocusedBorderColor: ${wave7Token(source, { state: 'focus-visible', size: 'md' }, 'group', 'border-color', 't.colorFocusRing')},`);
        writer.line(`groupInvalidBorderColor: ${wave7Token(source, { state: 'invalid', size: 'md' }, 'group', 'border-color', 't.colorBorderDanger')},`);
        writer.line(`groupDisabledBorderColor: ${wave7Token(source, { state: 'disabled', size: 'md' }, 'group', 'border-color', 't.colorBorderStrong')},`);
        writer.line(`groupBorderWidth: ${wave7Token(source, { state: 'default', size: 'md' }, 'group', 'border-width', 't.borderWidth')},`);
        writer.line(`groupCornerRadius: ${wave7Token(source, { state: 'default', size: 'md' }, 'group', 'border-radius', 't.radiusElement')},`);
        writer.line('groupHeight: groupHeight,');
        writer.line(`groupFocusRingColor: ${wave7Token(source, { state: 'focus-visible', size: 'md' }, 'group', 'ring-color', 't.colorBorder')},`);
        writer.line('groupFocusRingWidth: t.outlineOffsetFocusRing + t.outlineWidthFocusRing,');
        writer.line(`groupFocusShadow: ${wave7Token(source, { state: 'focus-visible', size: 'md' }, 'group', 'box-shadow', 't.shadowGlowAccent')},`);
        writer.line(`groupFontFamily: ${wave7Token(source, { state: 'default', size: 'md' }, 'group', 'font-family', 't.fontFamilySans')},`);
        writer.line(`groupFontSize: ${wave7Token(source, { state: 'default', size: 'md' }, 'group', 'font-size', 't.fontSizeInput')},`);
        writer.line(`groupTextColor: ${wave7Token(source, { state: 'default', size: 'md' }, 'group', 'color', 't.colorTextPrimary')},`);
        writer.line(`groupDisabledTextColor: ${wave7Token(source, { state: 'disabled', size: 'md' }, 'group', 'color', 't.colorTextDisabled')},`);
        writer.line(`transitionDuration: ${wave7Token(source, { state: 'default', size: 'md' }, 'group', 'transition-duration', 't.durationFast')},`);
        writer.line(`transitionEasing: ${wave7Token(source, { state: 'default', size: 'md' }, 'group', 'transition-timing-function', 't.easeStandard')},`);
        writer.line('triggerPaddingInline: triggerPaddingInline,');
        writer.line('triggerGap: triggerGap,');
        writer.line(`triggerDividerColor: ${wave7Token(source, { state: 'default', size: 'md' }, 'trigger', 'border-color', 't.colorBorder')},`);
        writer.line(`triggerHoverOverlay: ${wave7Token(source, { state: 'hover', size: 'md' }, 'trigger', 'overlay', 't.colorOverlayHover')},`);
        writer.line(`triggerPressedOverlay: ${wave7Token(source, { state: 'pressed', size: 'md' }, 'trigger', 'overlay', 't.colorOverlayPressed')},`);
        writer.line('flagWidth: flagWidth,');
        writer.line('chevronSize: chevronSize,');
        writer.line('chevronColor: t.colorIconSecondary,');
        writer.line('disabledChevronColor: t.colorIconDisabled,');
        writer.line('disabledFlagOpacity: t.opacityDisabled,');
        writer.line('inputPaddingInline: inputPaddingInline,');
        writer.line(`placeholderColor: ${wave7Token(source, { state: 'default', size: 'md' }, 'placeholder', 'color', 't.colorTextSecondary')},`);
        writer.line(`itemMinHeight: ${wave7Token(source, { state: 'default', size: 'md' }, 'item', 'height', 't.sizeElementMd')},`);
        writer.line(`itemCornerRadius: ${wave7Token(source, { state: 'default', size: 'md' }, 'item', 'border-radius', 't.radiusItem')},`);
        writer.line(`itemPaddingInline: ${wave7Token(source, { state: 'default', size: 'md' }, 'item', 'padding-inline', 't.spacingSm')},`);
        writer.line(`itemGap: ${wave7Token(source, { state: 'default', size: 'md' }, 'item', 'gap', 't.spacingSm')},`);
        writer.line(`itemFontSize: ${wave7Token(source, { state: 'default', size: 'md' }, 'item', 'font-size', 't.fontSizeSm')},`);
        writer.line(`itemTextColor: ${wave7Token(source, { state: 'default', size: 'md' }, 'item', 'color', 't.colorTextPrimary')},`);
        writer.line('itemDialCodeColor: t.colorTextSecondary,');
        writer.line('itemHoverOverlay: t.colorOverlayHover,');
        writer.line('itemPressedOverlay: t.colorOverlayPressed,');
        writer.line(`indicatorColor: ${wave7Token(source, { state: 'default', size: 'md' }, 'indicator', 'color', 't.colorIconPrimary')},`);
        writer.line('indicatorSize: t.sizeIconMd,');
        writer.line(`emptyPaddingInline: ${wave7Token(source, { state: 'default', size: 'md' }, 'empty', 'padding-inline', 't.spacingSm')},`);
        writer.line(`emptyPaddingBlock: ${wave7Token(source, { state: 'default', size: 'md' }, 'empty', 'padding-block', 't.spacingSm')},`);
        writer.line(`emptyFontSize: ${wave7Token(source, { state: 'default', size: 'md' }, 'empty', 'font-size', 't.fontSizeSm')},`);
        writer.line(`emptyColor: ${wave7Token(source, { state: 'default', size: 'md' }, 'empty', 'color', 't.colorTextSecondary')},`);
        writer.line('listFlagWidth: t.sizeIconLg,');
        writer.line('flagBorderColor: t.colorBorder,');
        writer.line('flagBorderWidth: t.borderWidth,');
        writer.line('flagCornerRadius: t.radiusInner,');
        writer.line('iconColor: t.colorIconPrimary');
      });
      writer.line(')');
    });
  });
  return { path: `${typeName}.swift`, content: writer.toString() };
}
