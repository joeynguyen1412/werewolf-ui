import { discloseOf } from './behaviors.mjs';
import { whenName } from './when.mjs';

export function selectOf(ir) {
  const select = ir.behavior?.select;
  if (!select) return null;
  return { prop: select.prop, itemProp: select.itemProp ?? select.prop, fallback: select.default ?? null, event: select.event, item: select.item, indicator: select.indicator ?? null, clearable: select.clearable === true };
}

function treeParts(root, found = new Set(), isRoot = true) {
  if (!root) return found;
  const part = root.part ?? (isRoot ? 'root' : null);
  if (part) found.add(part);
  for (const child of root.children ?? []) treeParts(child, found, false);
  return found;
}

// A mark that slides (structure `slides`) takes its timing from a part outside the item tree, so the item keeps that part's
// bindings too.
export function slideParts(root, found = new Set()) {
  if (!root) return found;
  if (root.slides) found.add(root.slides);
  for (const child of root.children ?? []) slideParts(child, found);
  return found;
}

function treeNames(node, found = new Set()) {
  if (!node) return found;
  if (node.slot) found.add(node.slot);
  if (node.fills) found.add(node.fills);
  const when = whenName(node.when);
  if (when) found.add(when);
  for (const child of node.children ?? []) treeNames(child, found);
  return found;
}

function changesState(ir, row, keep) {
  const shown = (candidate) => JSON.stringify(candidate.bindings.filter(binding => keep.has(binding.part)));
  const same = (other) => Object.entries(row).every(([key, value]) => key === 'state' || key === 'bindings' || other[key] === value);
  const base = ir.combinations.find(other => other.state === 'default' && same(other));
  return !base || shown(base) !== shown(row);
}

function restrict(ir, parts, { states, axes, also = () => false }) {
  const keep = new Set([...parts, 'hitArea']);
  const first = new Map();
  for (const name of axes) {
    const values = ir.combinations.map(row => row[name]);
    first.set(name, values[0]);
  }
  const combinations = [];
  for (const row of ir.combinations) {
    if (states === false && row.state !== 'default') continue;
    if (states === 'bound' && row.state !== 'default' && !changesState(ir, row, keep)) continue;
    if ([...first].some(([name, value]) => row[name] !== value)) continue;
    const next = { ...row, bindings: row.bindings.filter(binding => keep.has(binding.part) || also(binding)) };
    for (const name of axes) delete next[name];
    combinations.push(next);
  }
  return combinations;
}

function axisNames(ir) {
  const names = new Set();
  for (const row of ir.combinations) {
    for (const key of Object.keys(row)) if (key !== 'state' && key !== 'bindings') names.add(key);
  }
  return [...names];
}

function inheritedAxes(ir, candidates, itemParts) {
  const keep = new Set([...itemParts, 'hitArea']);
  const inherited = [];
  for (const name of candidates) {
    const seen = new Map();
    let differs = false;
    for (const row of ir.combinations) {
      const others = Object.entries(row).filter(([key]) => key !== name && key !== 'bindings');
      const key = JSON.stringify(others);
      const bindings = JSON.stringify(row.bindings.filter(binding => keep.has(binding.part)));
      if (seen.has(key) && seen.get(key) !== bindings) differs = true;
      seen.set(key, bindings);
    }
    if (differs) inherited.push(name);
  }
  return inherited.sort();
}

// The props a box fills by (structure `fills`), anywhere in a tree.
export function fillProps(node, found = new Set()) {
  if (!node) return found;
  if (node.fills) found.add(node.fills);
  for (const child of node.children ?? []) fillProps(child, found);
  return found;
}

function groupNamesHas(ir, name) {
  return treeNames(ir.structure.root).has(name);
}

export function splitSelect(ir) {
  const select = selectOf(ir);
  const itemTree = ir.structure.item;
  const groupTree = { root: ir.structure.root };
  const itemNames = treeNames(itemTree);
  const groupNames = treeNames(ir.structure.root);
  const itemOnly = ['iconOnly', 'accessibilityLabel'].filter(name => ir.props?.[name] && !groupNamesHas(ir, name));
  const itemProps = new Set([select.itemProp, 'disabled', ...itemNames, ...itemOnly]);
  const groupProps = new Set([select.prop, select.event, ...(select.fallback ? [select.fallback] : []), 'disabled', ...groupNames]);
  const pick = (names) => Object.fromEntries(Object.entries(ir.props ?? {}).filter(([name]) => names.has(name)));
  const slotsOf = (names) => Object.fromEntries(Object.entries(ir.slots ?? {}).filter(([name]) => names.has(name)));
  const axes = axisNames(ir);
  const itemParts = treeParts(itemTree);
  const inherited = inheritedAxes(ir, axes.filter(name => !itemProps.has(name) && ir.props?.[name]?.type === 'enum'), itemParts);
  // A prop that both the group's box and the item's box fill by is set once on the group, like size, and the
  // items read it there, so every item takes an equal share of a row that fills.
  const groupFills = fillProps(ir.structure.root);
  for (const name of [...fillProps(itemTree)].sort()) {
    if (groupFills.has(name) && ir.props?.[name]?.type === 'boolean' && !inherited.includes(name)) inherited.push(name);
  }
  inherited.sort();
  for (const name of inherited) itemProps.add(name);
  const groupParts = treeParts(ir.structure.root);
  const groupAffecting = inheritedAxes(ir, axes.filter(name => !groupProps.has(name) && ir.props?.[name]?.type === 'enum'), groupParts);
  for (const name of [...inherited, ...groupAffecting]) groupProps.add(name);
  const itemAxes = axes.filter(name => !itemProps.has(name));
  const groupAxes = axes.filter(name => !groupProps.has(name));
  const group = {
    ...ir,
    selectRole: 'group',
    selectBase: ir.name,
    selectInherited: inherited,
    structure: groupTree,
    props: pick(groupProps),
    slots: slotsOf(groupNames),
    parts: ir.parts?.filter(entry => treeParts(ir.structure.root).has(entry.part)),
    combinations: restrict(ir, treeParts(ir.structure.root), { states: 'bound', axes: groupAxes }),
  };
  const item = {
    ...ir,
    name: `${ir.name}-${select.item === 'root' ? 'item' : select.item}`,
    selectRole: 'item',
    selectBase: ir.name,
    selectInherited: inherited,
    structure: { root: itemTree },
    props: pick(itemProps),
    slots: slotsOf(itemNames),
    combinations: restrict(ir, new Set([...treeParts(itemTree), ...slideParts(itemTree)]), { states: true, axes: itemAxes }),
  };
  if (slideParts(itemTree).size > 0) group.selectSlides = true;
  return { select, group, item };
}

export function splitDisclose(ir) {
  const disclose = discloseOf(ir);
  const itemTree = ir.structure.item;
  const groupTree = { root: ir.structure.root };
  const itemNames = treeNames(itemTree);
  const groupNames = treeNames(ir.structure.root);
  const itemProps = new Set([disclose.prop, 'disabled', ...itemNames]);
  const groupProps = new Set([
    disclose.prop,
    disclose.event,
    ...(disclose.fallback ? [disclose.fallback] : []),
    ...(disclose.collapsible ? [disclose.collapsible] : []),
    'disabled',
    ...groupNames,
  ]);
  const pick = (names) => Object.fromEntries(Object.entries(ir.props ?? {}).filter(([name]) => names.has(name)));
  const slotsOf = (names) => Object.fromEntries(Object.entries(ir.slots ?? {}).filter(([name]) => names.has(name)));
  const axes = axisNames(ir);
  const itemParts = treeParts(itemTree);
  const groupParts = treeParts(ir.structure.root);
  const itemAxes = axes.filter((name) => !itemProps.has(name));
  const groupAxes = axes.filter((name) => !groupProps.has(name));
  const group = {
    ...ir,
    discloseRole: 'group',
    discloseBase: ir.name,
    structure: groupTree,
    props: pick(groupProps),
    slots: slotsOf(groupNames),
    parts: ir.parts?.filter((entry) => groupParts.has(entry.part)),
    combinations: restrict(ir, groupParts, { states: 'bound', axes: groupAxes }),
  };
  const item = {
    ...ir,
    name: `${ir.name}-item`,
    discloseRole: 'item',
    discloseBase: ir.name,
    structure: { root: itemTree },
    props: pick(itemProps),
    slots: slotsOf(itemNames),
    combinations: restrict(ir, itemParts, { states: true, axes: itemAxes }),
  };
  return { disclose, group, item };
}

// A list has selection and swipe actions; any other spec with structure.item is a static list of items that only
// share a size with their container, such as Timeline.
export function itemsOf(ir) {
  if (!ir.structure?.item || ir.behavior?.select || ir.structure.item.kind === 'wheel' || ir.structure.item.kind === 'calendar') return null;
  if (ir.props?.selectionMode) return { item: ir.structure.item.part ?? 'item', kind: 'list' };
  if (ir.props?.readOnly && ir.behavior?.progress) return { item: ir.structure.item.part ?? 'item', kind: 'checklist' };
  return { item: ir.structure.item.part ?? 'item', kind: 'static' };
}

const ITEM_OWNED = /^On [A-Z][A-Za-z]*Item\b/;

function pascalName(name) {
  return name.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join('');
}

// Which props belong to the container and which to the item follows the docs convention that every spec already
// writes: a description that starts with "On TimelineItem" is an item prop, "On Timeline" a container prop.
export function splitStaticItems(ir) {
  const itemTree = ir.structure.item;
  const groupTree = { root: ir.structure.root };
  const itemNames = treeNames(itemTree);
  const groupNames = treeNames(ir.structure.root);
  const groupOwned = new RegExp(`^On ${pascalName(ir.name)}(?![A-Za-z])`);
  const owned = (pattern) => Object.entries(ir.props ?? {}).filter(([, prop]) => pattern.test(prop.description ?? '')).map(([name]) => name);
  const itemOwned = new Set(owned(ITEM_OWNED));
  const itemProps = new Set([...itemNames, ...itemOwned]);
  const action = ir.a11y?.native?.action;
  if (action) {
    for (const name of [action.event, whenName(action.when), action.label].filter(Boolean)) itemProps.add(name);
  }
  const groupProps = new Set([...groupNames, ...owned(groupOwned)]);
  const slotsOf = (names) => Object.fromEntries(Object.entries(ir.slots ?? {}).filter(([name]) => names.has(name)));
  const pick = (names) => Object.fromEntries(Object.entries(ir.props ?? {}).filter(([name]) => names.has(name)));
  const axes = axisNames(ir);
  const itemParts = treeParts(itemTree);
  const inherited = inheritedAxes(ir, axes.filter(name => !itemOwned.has(name) && ir.props?.[name]?.type === 'enum'), itemParts);
  for (const [name, prop] of Object.entries(ir.props ?? {})) {
    if (!itemOwned.has(name) && prop.type === 'enum' && groupNames.has(name) && itemNames.has(name) && !inherited.includes(name)) {
      inherited.push(name);
    }
  }
  inherited.sort();
  for (const name of inherited) {
    itemProps.add(name);
    groupProps.add(name);
  }
  const itemAxes = axes.filter(name => !itemProps.has(name));
  const groupAxes = axes.filter(name => !groupProps.has(name));
  const contentSlot = Object.entries(ir.slots ?? {}).find(([name, slot]) => slot.required === true && ir.props?.[name]?.type === 'node' && itemNames.has(name))?.[0] ?? null;
  const itemPropMap = pick(itemProps);
  if (contentSlot) delete itemPropMap[contentSlot];
  const itemSlots = slotsOf(itemNames);
  if (contentSlot) itemSlots[contentSlot] = ir.slots[contentSlot];
  const groupParts = treeParts(ir.structure.root);
  const group = {
    ...ir,
    staticRole: 'group',
    itemsBase: ir.name,
    itemsInherited: inherited,
    itemsSkip: ['label'],
    structure: groupTree,
    props: pick(groupProps),
    slots: slotsOf(groupNames),
    parts: ir.parts?.filter(entry => groupParts.has(entry.part)),
    combinations: restrict(ir, groupParts, { states: 'bound', axes: groupAxes }),
  };
  const actionSkips = action ? [action.event, action.label].filter(Boolean) : [];
  const item = {
    ...ir,
    name: `${ir.name}-item`,
    staticRole: 'item',
    itemsBase: ir.name,
    itemsInherited: inherited,
    ...(actionSkips.length > 0 ? { itemsSkip: actionSkips } : {}),
    structure: { root: itemTree },
    props: itemPropMap,
    slots: itemSlots,
    combinations: restrict(ir, itemParts, { states: true, axes: itemAxes }),
  };
  return { group, item };
}

const ITEM_HANDLED = ['onPress', 'selected', 'disabled'];

export function splitItems(ir) {
  const itemTree = ir.structure.item;
  const groupTree = { root: ir.structure.root };
  const itemNames = treeNames(itemTree);
  const groupNames = treeNames(ir.structure.root);
  const handled = new Set(['onSelectedChange', 'leadingActions', 'trailingActions']);
  const itemProps = new Set([...itemNames, ...ITEM_HANDLED]);
  const groupProps = new Set(['label', 'selectionMode', 'disabled', ...groupNames]);
  const slotsOf = (names) => Object.fromEntries(Object.entries(ir.slots ?? {}).filter(([name]) => names.has(name)));
  const pick = (names, extra = {}) => ({
    ...Object.fromEntries(Object.entries(ir.props ?? {}).filter(([name]) => names.has(name))),
    ...extra,
  });
  const axes = axisNames(ir);
  const itemParts = treeParts(itemTree);
  const inherited = inheritedAxes(ir, axes.filter(name => !itemProps.has(name) || ir.props?.[name]?.type === 'enum'), itemParts);
  for (const name of inherited) itemProps.add(name);
  const groupParts = treeParts(ir.structure.root);
  const groupAffecting = inheritedAxes(ir, axes.filter(name => !groupProps.has(name) && ir.props?.[name]?.type === 'enum'), groupParts);
  for (const name of [...inherited, ...groupAffecting]) groupProps.add(name);
  const itemAxes = axes.filter(name => !itemProps.has(name));
  const groupAxes = axes.filter(name => !groupProps.has(name));
  const leadingDivider = itemTree.children?.[0]?.kind === 'divider' ? itemTree.children[0].part : null;
  const dividerWidth = binding => binding.part === leadingDivider && binding.property === 'border-top-width';
  const contentSlot = Object.entries(ir.props ?? {}).find(([name, prop]) => prop.type === 'node' && prop.required === true && itemNames.has(name))?.[0] ?? null;
  const itemPropMap = pick(itemProps);
  if (contentSlot) delete itemPropMap[contentSlot];
  const itemSlots = slotsOf(itemNames);
  if (contentSlot && ir.slots?.[contentSlot]) itemSlots[contentSlot] = ir.slots[contentSlot];
  const group = {
    ...ir,
    itemsRole: 'group',
    itemsBase: ir.name,
    itemsInherited: inherited,
    itemsSkip: ['label', 'selectionMode'],
    itemsLeadingDivider: leadingDivider,
    structure: groupTree,
    props: pick(groupProps),
    slots: slotsOf(groupNames),
    parts: ir.parts?.filter(entry => groupParts.has(entry.part)),
    combinations: restrict(ir, groupParts, { states: 'bound', axes: groupAxes, also: dividerWidth }),
  };
  const item = {
    ...ir,
    name: `${ir.name}-item`,
    itemsRole: 'item',
    itemsBase: ir.name,
    itemsInherited: inherited,
    itemsHandled: [...handled],
    itemsContent: contentSlot,
    structure: { root: itemTree },
    props: itemPropMap,
    slots: itemSlots,
    combinations: restrict(ir, itemParts, { states: true, axes: itemAxes }),
  };
  return { group, item, handledProps: Object.fromEntries([...handled].map(name => [name, ir.props?.[name]])) };
}

// A picker is a trigger that opens a bottom Sheet holding a List of options (overlay addendum, decision 10).
// The spec says so with its props: a native-only options list and the title that names the Sheet.
export function pickerOf(ir) {
  if (ir.behavior?.select || !ir.props?.options || !ir.props?.sheetTitle || !ir.structure?.item) return null;
  return {
    options: 'options',
    title: 'sheetTitle',
    size: ir.props.sheetSize ? 'sheetSize' : null,
    sizes: ir.props.sheetSize?.values ?? [],
    sizeDefault: ir.props.sheetSize?.default ?? null,
    searchable: Boolean(ir.props.emptyText),
    emptyText: ir.props.emptyText ? 'emptyText' : null,
    query: ir.props.query ? 'query' : null,
    onQueryChange: ir.props.onQueryChange ? 'onQueryChange' : null,
  };
}

const PICKER_TRIGGER_PROPS = ['size', 'invalid', 'leadingIcon'];

export function splitPicker(ir) {
  const picker = pickerOf(ir);
  const triggerParts = treeParts(ir.structure.root);
  const markParts = treeParts(ir.structure.item);
  const keep = (names) => Object.fromEntries(Object.entries(ir.props).filter(([name]) => names.includes(name)));
  const axes = axisNames(ir);
  const outsideTrigger = axes.filter(name => !PICKER_TRIGGER_PROPS.includes(name));
  const { slots, ...rest } = ir;
  void slots;
  const trigger = {
    ...rest,
    name: `${ir.name}-trigger`,
    pickerRole: 'trigger',
    pickerBase: ir.name,
    structure: { root: ir.structure.root },
    props: {
      ...keep(PICKER_TRIGGER_PROPS),
      placeholder: { type: 'boolean', default: false },
      valueText: { type: 'string', required: true },
      onPress: { type: 'function', description: 'Opens the options.' },
    },
    parts: ir.parts?.filter(entry => triggerParts.has(entry.part)),
    combinations: restrict(ir, triggerParts, { states: true, axes: outsideTrigger }),
  };
  const mark = {
    ...rest,
    name: `${ir.name}-indicator`,
    pickerRole: 'indicator',
    pickerBase: ir.name,
    structure: { root: ir.structure.item },
    props: {},
    parts: ir.parts?.filter(entry => markParts.has(entry.part)),
    combinations: restrict(ir, markParts, { states: false, axes }),
  };
  return { picker, trigger, mark };
}

export function datePickerOf(ir) {
  if (ir.structure?.item?.kind !== 'calendar') return null;
  return {
    mode: 'mode',
    value: 'value',
    onValueChange: 'onValueChange',
    minDate: 'minDate',
    maxDate: 'maxDate',
    weekStartsOn: 'weekStartsOn',
    rangeStartLabel: 'rangeStartLabel',
    rangeEndLabel: 'rangeEndLabel',
    placeholder: 'placeholder',
    sheetTitle: 'sheetTitle',
  };
}

const DATE_PICKER_TRIGGER_PROPS = ['size', 'invalid'];

export function splitDatePicker(ir) {
  const triggerParts = treeParts(ir.structure.root);
  const keep = (names) => Object.fromEntries(Object.entries(ir.props).filter(([name]) => names.includes(name)));
  const axes = axisNames(ir);
  const outsideTrigger = axes.filter((name) => !DATE_PICKER_TRIGGER_PROPS.includes(name));
  const baseCombinations = restrict(ir, triggerParts, { states: true, axes: outsideTrigger });
  const { slots, ...rest } = ir;
  void slots;
  const trigger = {
    ...rest,
    name: `${ir.name}-trigger`,
    pickerRole: 'trigger',
    pickerBase: ir.name,
    structure: { root: ir.structure.root },
    props: {
      ...keep(DATE_PICKER_TRIGGER_PROPS),
      placeholder: { type: 'boolean', default: false },
      valueText: { type: 'string', required: true },
      onPress: { type: 'function', description: 'Opens the date picker.' },
    },
    parts: ir.parts?.filter((entry) => triggerParts.has(entry.part)),
    combinations: baseCombinations,
  };
  return { trigger };
}

export function wheelOf(ir) {
  if (ir.structure?.item?.kind !== 'wheel') return null;
  return {
    value: 'value',
    onValueChange: 'onValueChange',
    minuteStep: 'minuteStep',
    placeholder: 'placeholder',
    hourLabel: 'hourLabel',
    minuteLabel: 'minuteLabel',
    sheetTitle: 'sheetTitle',
  };
}

const TIME_PICKER_TRIGGER_PROPS = ['size', 'invalid'];

export function splitTimePicker(ir) {
  const triggerParts = treeParts(ir.structure.root);
  const keep = (names) => Object.fromEntries(Object.entries(ir.props).filter(([name]) => names.includes(name)));
  const axes = axisNames(ir);
  const outsideTrigger = axes.filter((name) => !TIME_PICKER_TRIGGER_PROPS.includes(name));
  const baseCombinations = restrict(ir, triggerParts, { states: true, axes: outsideTrigger });
  const { slots, ...rest } = ir;
  void slots;
  const trigger = {
    ...rest,
    name: `${ir.name}-trigger`,
    pickerRole: 'trigger',
    pickerBase: ir.name,
    structure: { root: ir.structure.root },
    props: {
      ...keep(TIME_PICKER_TRIGGER_PROPS),
      placeholder: { type: 'boolean', default: false },
      valueText: { type: 'string', required: true },
      onPress: { type: 'function', description: 'Opens the time picker.' },
    },
    parts: ir.parts?.filter((entry) => triggerParts.has(entry.part)),
    combinations: baseCombinations,
  };
  return { trigger };
}
