import { WerewolfError } from '../errors.mjs';
import { parse } from './expr.mjs';
import { stackOf } from './mapping/stack.mjs';
import { clusterOf } from './mapping/cluster.mjs';
import { cellsOf } from './mapping/cells.mjs';
import { states as stateTable } from './mapping/states.mjs';
import { whenParts } from './mapping/when.mjs';
import { plotDraws, plotForms, plotOf, plotPropTypes } from './mapping/plot.mjs';
import { pageOf } from './mapping/behaviors.mjs';

const DEFERRED_META = new Set(['props', 'bindings', 'components', 'parts', 'keyboard', 'states', 'effects']);
const NON_NODE_PARTS = new Set(['hitArea']);

function fail(spec, rule, message, place) {
  throw new WerewolfError('WW_NATIVE_SPEC', `${spec.name}: ${message}`, {
    details: { component: spec.name, rule, ...(place ? { place } : {}) },
  });
}

export function checkNativeSpec(spec, { bindingProperties, tokens }) {
  if (!spec?.native) return;
  const deferred = spec.native.deferred ?? {};
  const context = { spec, bindingProperties: bindingProperties ?? {}, tokenNames: tokenNames(tokens), deferred };

  checkStructure(context);
  checkAspectRatio(context);
  checkSelect(context);
  checkSlides(context);
  checkDisclose(context);
  checkProgress(context);
  checkRange(context);
  checkRate(context);
  checkStep(context);
  checkStack(context);
  checkCluster(context);
  checkCells(context);
  checkCode(context);
  checkHide(context);
  checkPlot(context);
  checkMark(context);
  checkPage(context);
  checkPresent(context);
  checkTip(context);
  checkRecords(context);
  checkSpeak(context);
  checkFills(context);
  checkA11yAction(context);
  const groups = bindingGroups(spec.tokens ?? {}, deferred);
  checkEnumValues(context, groups);
  checkParts(context, groups);
  checkStates(context);
  checkExpressions(context, groups);
  checkSkippedBindings(context, groups);
  checkProps(context);
  checkDeferred(context);
}

function tokenNames(tokens) {
  const defaults = tokens?.defaults ?? {};
  return new Set([...Object.keys(defaults.dark ?? {}), ...Object.keys(defaults.light ?? {}), ...Object.keys(defaults.touch ?? {})]);
}

function checkStructure({ spec }) {
  if (!spec.structure?.root) fail(spec, 'structure', 'a native-ready spec needs a structure with a root node.', 'structure');
}

function checkAspectRatio({ spec }) {
  const propName = spec.structure?.root?.aspectRatio;
  if (!propName) return;
  const prop = spec.props?.[propName];
  if (prop?.type !== 'enum' || !Array.isArray(prop.values) || prop.values.length === 0) {
    fail(spec, 'aspect-ratio', `structure.root.aspectRatio names ${propName}, which is not an enum prop with values.`, 'structure.root.aspectRatio');
  }
  for (const value of prop.values) {
    if (!/^\d+:\d+$/.test(String(value))) {
      fail(spec, 'aspect-ratio', `structure.root.aspectRatio prop ${propName} has value "${value}", expected "<width>:<height>".`, `props.${propName}.values`);
    }
  }
}

function usesProgress(node) {
  if (!node) return false;
  if (node.kind === 'meter' || node.percent === true) return true;
  return (node.children ?? []).some(usesProgress);
}

function checkProgress({ spec }) {
  const progress = spec.behavior?.progress;
  if (!progress) {
    if (usesProgress(spec.structure?.root) || usesProgress(spec.structure?.item)) {
      fail(spec, 'progress', 'a meter or a percent text needs the progress behavior.', 'behavior.progress');
    }
    return;
  }
  for (const key of ['value', 'max']) {
    if (spec.props?.[progress[key]]?.type !== 'number') {
      fail(spec, 'progress', `behavior.progress.${key} names ${progress[key]}, which is not a number prop.`, `behavior.progress.${key}`);
    }
  }
}

function checkRange({ spec }) {
  const range = spec.behavior?.range;
  if (!range) return;
  for (const key of ['prop', 'default', 'min', 'max', 'step']) {
    if (spec.props?.[range[key]]?.type !== 'number') {
      fail(spec, 'range', `behavior.range.${key} names ${range[key]}, which is not a number prop.`, `behavior.range.${key}`);
    }
  }
  for (const key of ['event', ...(range.commit !== undefined ? ['commit'] : [])]) {
    if (spec.props?.[range[key]]?.type !== 'function') {
      fail(spec, 'range', `behavior.range.${key} names ${range[key]}, which is not a function prop.`, `behavior.range.${key}`);
    }
  }
  const variant = spec.props?.[range.variant];
  if (variant?.type !== 'enum') {
    fail(spec, 'range', `behavior.range.variant names ${range.variant}, which is not an enum prop.`, 'behavior.range.variant');
  } else if (!(variant.values ?? []).includes(range.steps ?? 'steps')) {
    fail(spec, 'range', `behavior.range.steps is ${range.steps ?? 'steps'}, which is not in props.${range.variant}.values.`, 'behavior.range.steps');
  }
  if (spec.props?.[range.label]?.type !== 'string') {
    fail(spec, 'range', `behavior.range.label names ${range.label}, which is not a string prop.`, 'behavior.range.label');
  }
  for (const key of ['haptics', 'disabled']) {
    if (range[key] !== undefined && spec.props?.[range[key]]?.type !== 'boolean') {
      fail(spec, 'range', `behavior.range.${key} names ${range[key]}, which is not a boolean prop.`, `behavior.range.${key}`);
    }
  }
}

function checkRate({ spec }) {
  const rate = spec.behavior?.rate;
  if (!rate) return;
  for (const key of ['prop', 'default', 'max']) {
    if (spec.props?.[rate[key]]?.type !== 'number') {
      fail(spec, 'rate', `behavior.rate.${key} names ${rate[key]}, which is not a number prop.`, `behavior.rate.${key}`);
    }
  }
  if (spec.props?.[rate.event]?.type !== 'function') {
    fail(spec, 'rate', `behavior.rate.event names ${rate.event}, which is not a function prop.`, 'behavior.rate.event');
  }
  if (spec.props?.[rate.size]?.type !== 'enum') {
    fail(spec, 'rate', `behavior.rate.size names ${rate.size}, which is not an enum prop.`, 'behavior.rate.size');
  }
  for (const key of ['readOnly', 'disabled']) {
    if (spec.props?.[rate[key]]?.type !== 'boolean') {
      fail(spec, 'rate', `behavior.rate.${key} names ${rate[key]}, which is not a boolean prop.`, `behavior.rate.${key}`);
    }
  }
  if (spec.props?.[rate.label]?.type !== 'string') {
    fail(spec, 'rate', `behavior.rate.label names ${rate.label}, which is not a string prop.`, 'behavior.rate.label');
  }
}

function checkStep({ spec }) {
  const step = spec.behavior?.step;
  if (!step) return;
  const valueKeys = ['prop', 'default'];
  for (const key of valueKeys) {
    if (step[key] === undefined) continue;
    const prop = spec.props?.[step[key]];
    const ok = prop?.type === 'number' || (step.nullable === true && prop?.type === 'object');
    if (!ok) {
      fail(spec, 'step', `behavior.step.${key} names ${step[key]}, which is not a number prop.`, `behavior.step.${key}`);
    }
  }
  for (const key of ['min', 'max', 'step']) {
    if (step[key] === undefined) continue;
    if (spec.props?.[step[key]]?.type !== 'number') {
      fail(spec, 'step', `behavior.step.${key} names ${step[key]}, which is not a number prop.`, `behavior.step.${key}`);
    }
  }
  if (step.clampOnBlur !== undefined && spec.props?.[step.clampOnBlur]?.type !== 'boolean') {
    fail(spec, 'step', `behavior.step.clampOnBlur names ${step.clampOnBlur}, which is not a boolean prop.`, 'behavior.step.clampOnBlur');
  }
  if (!spec.props?.[step.event]) fail(spec, 'step', `behavior.step.event names ${step.event}, which is not a prop.`, 'behavior.step.event');
  const parts = structureParts(spec);
  for (const key of ['decrement', 'increment', 'display']) {
    if (!parts.has(step[key])) fail(spec, 'step', `behavior.step.${key} names ${step[key]}, which is not a part of structure.`, `behavior.step.${key}`);
  }
}

function checkStack({ spec }) {
  const stack = spec.behavior?.stack;
  if (!stack) return;
  for (const key of ['count', 'max']) {
    if (spec.props?.[stack[key]]?.type !== 'number') {
      fail(spec, 'stack', `behavior.stack.${key} names ${stack[key]}, which is not a number prop.`, `behavior.stack.${key}`);
    }
  }
  if (spec.props?.[stack.label]?.type !== 'string') {
    fail(spec, 'stack', `behavior.stack.label names ${stack.label}, which is not a string prop.`, 'behavior.stack.label');
  }
  if (stack.press !== undefined && spec.props?.[stack.press]?.type !== 'function') {
    fail(spec, 'stack', `behavior.stack.press names ${stack.press}, which is not a function prop.`, 'behavior.stack.press');
  }
  const parts = structureParts(spec);
  for (const key of ['item', 'more']) {
    if (!parts.has(stack[key])) fail(spec, 'stack', `behavior.stack.${key} names ${stack[key]}, which is not a part of structure.`, `behavior.stack.${key}`);
  }
  const shape = stackOf(spec);
  if (!shape.slot) fail(spec, 'stack', `the ${stack.item} part holds no slot node, so there is nothing to repeat.`, 'behavior.stack.item');
  if (!shape.hasText) fail(spec, 'stack', `the ${stack.more} part holds no text node to write +N.`, 'behavior.stack.more');
}

function checkCluster({ spec }) {
  const cluster = spec.behavior?.cluster;
  if (!cluster) return;
  if (spec.props?.[cluster.count]?.type !== 'number') {
    fail(spec, 'cluster', `behavior.cluster.count names ${cluster.count}, which is not a number prop.`, 'behavior.cluster.count');
  }
  if (spec.props?.[cluster.label]?.type !== 'string') {
    fail(spec, 'cluster', `behavior.cluster.label names ${cluster.label}, which is not a string prop.`, 'behavior.cluster.label');
  }
  const parts = structureParts(spec);
  for (const key of ['item', 'more']) {
    if (!parts.has(cluster[key])) fail(spec, 'cluster', `behavior.cluster.${key} names ${cluster[key]}, which is not a part of structure.`, `behavior.cluster.${key}`);
  }
  const shape = clusterOf(spec);
  if (!shape.slot) fail(spec, 'cluster', `the ${cluster.item} part holds no slot node, so there is nothing to repeat.`, 'behavior.cluster.item');
  if (!shape.hasText) fail(spec, 'cluster', `the ${cluster.more} part holds no text node to write +N.`, 'behavior.cluster.more');
}

function checkCells({ spec }) {
  const cells = spec.behavior?.cells;
  if (!cells) return;
  if (spec.props?.[cells.prop]?.type !== 'string') {
    fail(spec, 'cells', `behavior.cells.prop names ${cells.prop}, which is not a string prop.`, 'behavior.cells.prop');
  }
  if (spec.props?.[cells.event]?.type !== 'function') {
    fail(spec, 'cells', `behavior.cells.event names ${cells.event}, which is not a function prop.`, 'behavior.cells.event');
  }
  if (cells.complete !== undefined && spec.props?.[cells.complete]?.type !== 'function') {
    fail(spec, 'cells', `behavior.cells.complete names ${cells.complete}, which is not a function prop.`, 'behavior.cells.complete');
  }
  if (spec.props?.[cells.length]?.type !== 'number') {
    fail(spec, 'cells', `behavior.cells.length names ${cells.length}, which is not a number prop.`, 'behavior.cells.length');
  }
  for (const key of ['variant', 'pattern']) {
    if (cells[key] !== undefined && spec.props?.[cells[key]]?.type !== 'enum') {
      fail(spec, 'cells', `behavior.cells.${key} names ${cells[key]}, which is not an enum prop.`, `behavior.cells.${key}`);
    }
  }
  const parts = structureParts(spec);
  for (const key of ['group', 'cell', 'caret', ...(cells.separator !== undefined ? ['separator'] : [])]) {
    if (!parts.has(cells[key])) fail(spec, 'cells', `behavior.cells.${key} names ${cells[key]}, which is not a part of structure.`, `behavior.cells.${key}`);
  }
  const shape = cellsOf(spec);
  if (!shape.hasField) fail(spec, 'cells', 'structure holds no field node to receive text entry.', 'structure');
  if (!shape.hasText) fail(spec, 'cells', `the ${cells.cell} part holds no text node to display a character.`, 'behavior.cells.cell');
  if (!shape.hasCaret) fail(spec, 'cells', `the ${cells.cell} part holds no ${cells.caret} caret node.`, 'behavior.cells.caret');
}

function checkCode({ spec }) {
  const code = spec.behavior?.code;
  if (!code) return;
  if (spec.props?.[code.prop]?.type !== 'string') {
    fail(spec, 'code', `behavior.code.prop names ${code.prop}, which is not a string prop.`, 'behavior.code.prop');
  }
  if (code.lineNumbers !== undefined && spec.props?.[code.lineNumbers]?.type !== 'boolean') {
    fail(spec, 'code', `behavior.code.lineNumbers names ${code.lineNumbers}, which is not a boolean prop.`, 'behavior.code.lineNumbers');
  }
  if (code.startLine !== undefined && spec.props?.[code.startLine]?.type !== 'number') {
    fail(spec, 'code', `behavior.code.startLine names ${code.startLine}, which is not a number prop.`, 'behavior.code.startLine');
  }
  const parts = structureParts(spec);
  if (!parts.has(code.line)) {
    fail(spec, 'code', `behavior.code.line names ${code.line}, which is not a part of structure.`, 'behavior.code.line');
  }
  if (code.lineNumber !== undefined && !parts.has(code.lineNumber)) {
    fail(spec, 'code', `behavior.code.lineNumber names ${code.lineNumber}, which is not a part of structure.`, 'behavior.code.lineNumber');
  }
}

function arrayProp(prop) {
  return prop?.type === 'object' && /(\[\]|^Array<|^Set<)/.test(prop.tsType ?? '');
}

function checkHide({ spec }) {
  const hide = spec.behavior?.hide;
  if (!hide) return;
  if (!spec.structure?.item) fail(spec, 'hide', 'a hide behavior needs structure.item, the tree of one legend item.', 'structure.item');
  for (const key of ['prop', ...(hide.default !== undefined ? ['default'] : []), 'item']) {
    if (!arrayProp(spec.props?.[hide[key]])) {
      fail(spec, 'hide', `behavior.hide.${key} names ${hide[key]}, which is not an array prop.`, `behavior.hide.${key}`);
    }
  }
  if (spec.props?.[hide.event]?.type !== 'function') {
    fail(spec, 'hide', `behavior.hide.event names ${hide.event}, which is not a function prop.`, 'behavior.hide.event');
  }
}

function checkPlot({ spec, deferred }) {
  const plots = plotOf(spec);
  if (plots.length === 0) return;
  for (const node of plots) {
    const where = node.part ? `structure part ${node.part}` : 'structure';
    if (!plotDraws.includes(node.draws)) {
      fail(spec, 'plot', `${where} draws ${node.draws}, which is not one of ${plotDraws.join(', ')}.`, 'structure');
    }
    const wanted = node.draws === 'plot' ? 'root' : 'item';
    if (node.tree !== wanted) {
      fail(spec, 'plot', `${where} draws ${node.draws}, which belongs in structure.${wanted}.`, 'structure');
    }
    for (const [prop, type] of Object.entries(plotPropTypes(node.draws))) {
      const name = node[prop];
      if (name === undefined) {
        if (prop === 'formatValue') continue;
        fail(spec, 'plot', `${where} draws ${node.draws} and needs ${prop}.`, 'structure');
      }
      if (spec.props?.[name]?.type !== type) {
        fail(spec, 'plot', `${where} ${prop} names ${name}, which is not a ${type} prop.`, 'structure');
      }
    }
  }
  const draws = plots.filter(node => node.draws === 'plot');
  if (draws.length !== 1) fail(spec, 'plot', `structure draws plot ${draws.length} times; a chart has exactly one plot.`, 'structure');
  const form = spec.props[draws[0].type];
  const left = Array.isArray(deferred[draws[0].type]) ? deferred[draws[0].type] : [];
  for (const value of form.values ?? []) {
    if (!plotForms.includes(value) && !left.includes(value)) {
      fail(spec, 'plot-forms', `form ${value} is neither drawn by the runtime nor listed in native.deferred.${draws[0].type}.`, `native.deferred.${draws[0].type}`);
    }
  }
  for (const value of left) {
    if (plotForms.includes(value)) {
      fail(spec, 'plot-forms', `form ${value} is drawn by the runtime, so it cannot be deferred.`, `native.deferred.${draws[0].type}`);
    }
  }
  for (const value of plotForms) {
    if (!(form.values ?? []).includes(value)) {
      fail(spec, 'plot-forms', `the runtime draws ${value}, which is not in props.${draws[0].type}.values.`, `props.${draws[0].type}`);
    }
  }
}

function checkMark({ spec }) {
  const mark = spec.behavior?.mark;
  if (!mark) return;
  if (!structureParts(spec).has(mark.part)) {
    fail(spec, 'mark', `behavior.mark.part names ${mark.part}, which is not a part of structure.`, 'behavior.mark.part');
  }
  if (spec.props?.[mark.label]?.type !== 'string') {
    fail(spec, 'mark', `behavior.mark.label names ${mark.label}, which is not a string prop.`, 'behavior.mark.label');
  }
  if ((mark.ring === undefined) !== (mark.ringPart === undefined)) {
    fail(spec, 'mark', 'behavior.mark.ring and behavior.mark.ringPart go together.', 'behavior.mark');
  }
  if (mark.ring === undefined) return;
  if (spec.props?.[mark.ring]?.type !== 'boolean') {
    fail(spec, 'mark', `behavior.mark.ring names ${mark.ring}, which is not a boolean prop.`, 'behavior.mark.ring');
  }
  if (!spec.tokens?.base?.[mark.ringPart]) {
    fail(spec, 'mark', `behavior.mark.ringPart names ${mark.ringPart}, which has no base bindings.`, 'behavior.mark.ringPart');
  }
}

function checkPage({ spec }) {
  const page = spec.behavior?.page;
  if (!page) return;
  for (const key of ['prop', ...(page.default !== undefined ? ['default'] : []), 'count']) {
    if (spec.props?.[page[key]]?.type !== 'number') {
      fail(spec, 'page', `behavior.page.${key} names ${page[key]}, which is not a number prop.`, `behavior.page.${key}`);
    }
  }
  if (spec.props?.[page.event]?.type !== 'function') {
    fail(spec, 'page', `behavior.page.event names ${page.event}, which is not a function prop.`, 'behavior.page.event');
  }
  if (spec.props?.[page.loop]?.type !== 'boolean') {
    fail(spec, 'page', `behavior.page.loop names ${page.loop}, which is not a boolean prop.`, 'behavior.page.loop');
  }
  if (spec.props?.[page.label]?.type !== 'string') {
    fail(spec, 'page', `behavior.page.label names ${page.label}, which is not a string prop.`, 'behavior.page.label');
  }
  const parts = structureParts(spec);
  for (const key of ['viewport', 'pill', 'dot', 'icon']) {
    if (!parts.has(page[key])) {
      fail(spec, 'page', `behavior.page.${key} names ${page[key]}, which is not a part of structure.`, `behavior.page.${key}`);
    }
  }
  const shape = pageOf(spec);
  if (!shape?.slot) {
    fail(spec, 'page', `the ${page.viewport} part holds no slot node, so there are no slides to page.`, 'behavior.page.viewport');
  }
}

const PRESENT_LAYERS = ['sheet', 'dialog', 'popover', 'menu'];

function checkPresent({ spec }) {
  const present = spec.behavior?.present;
  if (!present) return;
  if (!PRESENT_LAYERS.includes(present.layer)) {
    fail(spec, 'present', `behavior.present.layer is ${present.layer}, which is not one of ${PRESENT_LAYERS.join(', ')}.`, 'behavior.present.layer');
  }
  if (present.layer !== 'menu') {
    if (present.prop === undefined) {
      fail(spec, 'present', `behavior.present.prop is required for layer ${present.layer}.`, 'behavior.present.prop');
    }
    if (present.event === undefined) {
      fail(spec, 'present', `behavior.present.event is required for layer ${present.layer}.`, 'behavior.present.event');
    }
  }
  for (const key of ['prop', 'default', 'swipe']) {
    if (present[key] === undefined) continue;
    if (spec.props?.[present[key]]?.type !== 'boolean') {
      fail(spec, 'present', `behavior.present.${key} names ${present[key]}, which is not a boolean prop.`, `behavior.present.${key}`);
    }
  }
  if (present.event !== undefined && spec.props?.[present.event]?.type !== 'function') {
    fail(spec, 'present', `behavior.present.event names ${present.event}, which is not a function prop.`, 'behavior.present.event');
  }
  if (present.dismissOnScrim !== undefined && typeof present.dismissOnScrim !== 'boolean') {
    fail(spec, 'present', 'behavior.present.dismissOnScrim is not a boolean.', 'behavior.present.dismissOnScrim');
  }
  if (spec.props?.title && spec.props.title.type !== 'string') {
    fail(spec, 'present', 'a presented surface names itself with title, so the title prop must be a string.', 'props.title');
  }
}

function checkTip({ spec }) {
  const tip = spec.behavior?.tip;
  if (!tip) return;
  const contentType = spec.props?.[tip.content]?.type;
  if (contentType !== 'string' && contentType !== 'node') {
    fail(spec, 'tip', `behavior.tip.content names ${tip.content}, which is not a string or node prop.`, 'behavior.tip.content');
  }
  for (const key of ['side', 'align']) {
    if (spec.props?.[tip[key]]?.type !== 'enum') {
      fail(spec, 'tip', `behavior.tip.${key} names ${tip[key]}, which is not an enum prop.`, `behavior.tip.${key}`);
    }
  }
  for (const key of ['disabled', 'open']) {
    if (tip[key] === undefined) continue;
    if (spec.props?.[tip[key]]?.type !== 'boolean') {
      fail(spec, 'tip', `behavior.tip.${key} names ${tip[key]}, which is not a boolean prop.`, `behavior.tip.${key}`);
    }
  }
  if (tip.onOpenChange !== undefined && spec.props?.[tip.onOpenChange]?.type !== 'function') {
    fail(spec, 'tip', `behavior.tip.onOpenChange names ${tip.onOpenChange}, which is not a function prop.`, 'behavior.tip.onOpenChange');
  }
}

function checkRecords({ spec }) {
  const records = spec.behavior?.records;
  if (!records) return;
  const types = { label: 'string', pendingLabel: 'string', pending: 'boolean', empty: 'boolean', selecting: 'boolean' };
  for (const [key, type] of Object.entries(types)) {
    if (spec.props?.[records[key]]?.type !== type) {
      fail(spec, 'records', `behavior.records.${key} names ${records[key]}, which is not a ${type} prop.`, `behavior.records.${key}`);
    }
  }
  const find = (node, part) => {
    if (!node) return null;
    if (node.part === part) return node;
    for (const child of node.children ?? []) {
      const found = find(child, part);
      if (found) return found;
    }
    return null;
  };
  const slotOf = (node) => {
    if (!node) return null;
    if (node.kind === 'slot') return node.slot;
    for (const child of node.children ?? []) {
      const found = slotOf(child);
      if (found) return found;
    }
    return null;
  };
  for (const key of ['bodyPart', 'emptyPart', 'barPart']) {
    const node = find(spec.structure?.root, records[key]);
    if (!node) fail(spec, 'records', `behavior.records.${key} names ${records[key]}, which is not a part of structure.`, `behavior.records.${key}`);
    const slot = slotOf(node);
    if (!slot || spec.props?.[slot]?.type !== 'node') {
      fail(spec, 'records', `behavior.records.${key} names ${records[key]}, which holds no slot that is a node prop.`, `behavior.records.${key}`);
    }
  }
}

function* nodesOf(spec) {
  const walk = function* (node) {
    yield node;
    for (const child of node.children ?? []) yield* walk(child);
  };
  yield* walk(spec.structure.root);
  if (spec.structure.item) yield* walk(spec.structure.item);
}

function checkSpeak({ spec }) {
  for (const node of nodesOf(spec)) {
    for (const name of node.speak ?? []) {
      if (spec.props?.[name]?.type !== 'string') {
        fail(spec, 'speak', `a speak list names ${name}, which is not a string prop.`, 'structure');
      }
    }
  }
}

function checkFills({ spec }) {
  for (const node of nodesOf(spec)) {
    if (node.fills && spec.props?.[node.fills]?.type !== 'boolean') {
      fail(spec, 'fills', `a box fills by ${node.fills}, which is not a boolean prop.`, 'structure');
    }
  }
}

function checkA11yAction({ spec }) {
  const action = spec.native?.a11y?.action;
  if (!action) return;
  if (spec.props?.[action.event]?.type !== 'function') {
    fail(spec, 'a11y-action', `native.a11y.action.event names ${action.event}, which is not a function prop.`, 'native.a11y.action.event');
  }
  const { name, expected } = whenParts(action.when);
  const whenProp = spec.props?.[name];
  if (!whenProp) {
    fail(spec, 'a11y-action', `native.a11y.action.when names ${name}, which is not a prop.`, 'native.a11y.action.when');
  }
  if (expected !== undefined && whenProp.type === 'enum' && !(whenProp.values ?? []).includes(expected)) {
    fail(spec, 'a11y-action', `native.a11y.action.when uses ${expected}, which is not in props.${name}.values.`, 'native.a11y.action.when');
  }
  if (expected !== undefined && whenProp.type === 'boolean' && expected !== 'true' && expected !== 'false') {
    fail(spec, 'a11y-action', `native.a11y.action.when uses ${expected}, which is not true or false.`, 'native.a11y.action.when');
  }
  if (action.label !== undefined && spec.props?.[action.label]?.type !== 'string') {
    fail(spec, 'a11y-action', `native.a11y.action.label names ${action.label}, which is not a string prop.`, 'native.a11y.action.label');
  }
}

function checkSelect({ spec }) {
  const select = spec.behavior?.select;
  if (!select) return;
  if (!spec.structure?.item) fail(spec, 'select', 'a select behavior needs structure.item, the tree of one option.', 'structure.item');
  for (const key of ['prop', 'event', ...(select.itemProp ? ['itemProp'] : [])]) {
    if (!spec.props?.[select[key]]) fail(spec, 'select', `behavior.select.${key} names ${select[key]}, which is not a prop.`, `behavior.select.${key}`);
  }
  if (select.default !== undefined && !spec.props?.[select.default]) {
    fail(spec, 'select', `behavior.select.default names ${select.default}, which is not a prop.`, 'behavior.select.default');
  }
  const optionParts = new Set();
  const visit = (node) => {
    if (node.part) optionParts.add(node.part);
    for (const child of node.children ?? []) visit(child);
  };
  visit(spec.structure.item);
  if (select.indicator !== undefined && !structureParts(spec).has(select.indicator)) {
    fail(spec, 'select', `behavior.select.indicator names ${select.indicator}, which is not a part of structure.`, 'behavior.select.indicator');
  }
  if (!optionParts.has(select.item)) {
    fail(spec, 'select', `behavior.select.item names ${select.item}, which is not a part of structure.item.`, 'behavior.select.item');
  }
}

function checkDisclose({ spec }) {
  const disclose = spec.behavior?.disclose;
  if (!disclose) return;
  if (!spec.structure?.item) fail(spec, 'disclose', 'a disclose behavior needs structure.item, the tree of one section.', 'structure.item');
  if (!spec.props?.[disclose.prop]) fail(spec, 'disclose', `behavior.disclose.prop names ${disclose.prop}, which is not a prop.`, 'behavior.disclose.prop');
  if (spec.props?.[disclose.event]?.type !== 'function') {
    fail(spec, 'disclose', `behavior.disclose.event names ${disclose.event}, which is not a function prop.`, 'behavior.disclose.event');
  }
  if (disclose.default !== undefined && !spec.props?.[disclose.default]) {
    fail(spec, 'disclose', `behavior.disclose.default names ${disclose.default}, which is not a prop.`, 'behavior.disclose.default');
  }
  if (disclose.collapsible !== undefined && spec.props?.[disclose.collapsible]?.type !== 'boolean') {
    fail(spec, 'disclose', `behavior.disclose.collapsible names ${disclose.collapsible}, which is not a boolean prop.`, 'behavior.disclose.collapsible');
  }
  const itemParts = new Set();
  const visit = (node) => {
    if (node.part) itemParts.add(node.part);
    for (const child of node.children ?? []) visit(child);
  };
  visit(spec.structure.item);
  for (const key of ['trigger', 'content']) {
    if (!itemParts.has(disclose[key])) {
      fail(spec, 'disclose', `behavior.disclose.${key} names ${disclose[key]}, which is not a part of structure.item.`, `behavior.disclose.${key}`);
    }
  }
  if (disclose.indicator !== undefined && !itemParts.has(disclose.indicator)) {
    fail(spec, 'disclose', `behavior.disclose.indicator names ${disclose.indicator}, which is not a part of structure.item.`, 'behavior.disclose.indicator');
  }
}

function structureParts(spec) {
  const parts = new Set();
  const root = spec.structure.root;
  if (!root.part) parts.add('root');
  const visit = (node) => {
    if (node.part) parts.add(node.part);
    if (node.kind === 'meter' && node.indicator) parts.add(node.indicator);
    if (node.slides) parts.add(node.slides);
    for (const child of node.children ?? []) visit(child);
  };
  visit(root);
  if (spec.structure.item) visit(spec.structure.item);
  return parts;
}

// A sliding mark is the selected item's own shape, drawn behind the box after it and moved from the item selected
// before. The emitters rely on that exact shape: an overlay item of the select behavior, the mark first and a box next.
function checkSlides({ spec }) {
  const item = spec.structure?.item;
  const visit = (node, parent) => {
    for (const child of node.children ?? []) visit(child, node);
    if (!node.slides) return;
    const place = `structure.item: ${node.part ?? node.kind}.slides`;
    const children = parent?.children ?? [];
    const next = children[children.indexOf(node) + 1];
    if (!spec.behavior?.select || parent !== item || item.axis !== 'overlay' || children[0] !== node || node.kind !== 'shape' || !node.when || next?.kind !== 'box' || children.length !== 2) {
      fail(spec, 'slides', 'slides goes on the first child of an overlay select item: a shape with when, followed by one box.', place);
    }
    const base = spec.tokens?.base?.[node.slides] ?? {};
    if (!base['transition-duration'] || !base['transition-timing-function']) {
      fail(spec, 'slides', `slides names ${node.slides}, which binds no transition-duration and transition-timing-function in tokens.base.`, place);
    }
  };
  if (item) visit(item, null);
  const rootVisit = (node) => {
    if (node.slides) fail(spec, 'slides', 'slides only goes on structure.item.', 'structure.root');
    for (const child of node.children ?? []) rootVisit(child);
  };
  if (spec.structure?.root) rootVisit(spec.structure.root);
}

function bindingGroups(tokens, deferred) {
  const isDeferred = (prop, value) => Array.isArray(deferred[prop]) && deferred[prop].includes(value);
  const groups = [];
  if (tokens.base) groups.push({ place: 'tokens.base', bindings: tokens.base, uses: [], skipped: false });
  for (const [prop, byValue] of Object.entries(tokens.variants ?? {})) {
    for (const [value, bindings] of Object.entries(byValue)) {
      groups.push({ place: `tokens.variants.${prop}.${value}`, bindings, uses: [[prop, value]], skipped: isDeferred(prop, value) });
    }
  }
  for (const [state, bindings] of Object.entries(tokens.states ?? {})) {
    groups.push({ place: `tokens.states.${state}`, bindings, uses: [], state, skipped: false });
  }
  for (const [prop, byValue] of Object.entries(tokens.variantStates ?? {})) {
    for (const [value, byState] of Object.entries(byValue)) {
      for (const [state, bindings] of Object.entries(byState)) {
        groups.push({ place: `tokens.variantStates.${prop}.${value}.${state}`, bindings, uses: [[prop, value]], state, skipped: isDeferred(prop, value) });
      }
    }
  }
  (tokens.compoundVariants ?? []).forEach((compound, index) => {
    const uses = Object.entries(compound.when ?? {});
    groups.push({
      place: `tokens.compoundVariants[${index}]`,
      bindings: compound.bindings,
      uses,
      skipped: uses.some(([prop, value]) => isDeferred(prop, value)),
    });
  });
  return groups;
}

function enumValues(spec, prop, place) {
  const definition = spec.props?.[prop];
  if (!definition) fail(spec, 'enum-value', `${place}: unknown prop ${prop}.`, place);
  if (definition.type === 'boolean') return ['true', 'false'];
  if (definition.type !== 'enum') fail(spec, 'enum-value', `${place}: prop ${prop} is not an enum.`, place);
  return definition.values ?? [];
}

function checkEnumValues({ spec }, groups) {
  for (const group of groups) {
    for (const [prop, value] of group.uses) {
      const values = enumValues(spec, prop, group.place.startsWith('tokens.compoundVariants') ? group.place : `tokens.${group.place.split('.')[1]}.${prop}`);
      if (!values.includes(value)) {
        fail(spec, 'enum-value', `${group.place} uses ${value}, which is not in props.${prop}.values.`, group.place);
      }
    }
  }
}

function checkParts({ spec, deferred }, groups) {
  const known = structureParts(spec);
  for (const name of Array.isArray(deferred.parts) ? deferred.parts : []) known.add(name);
  for (const name of spec.native?.parts ?? []) known.add(name);
  if (spec.behavior?.mark?.ringPart) known.add(spec.behavior.mark.ringPart);
  for (const group of groups) {
    if (group.skipped) continue;
    for (const part of Object.keys(group.bindings ?? {})) {
      if (known.has(part) || NON_NODE_PARTS.has(part)) continue;
      fail(spec, 'part', `${group.place} binds part ${part}, which is not in structure.`, group.place);
    }
  }
}

function checkStates({ spec }) {
  const names = new Set(spec.states ?? []);
  for (const state of Object.keys(spec.tokens?.states ?? {})) names.add(state);
  for (const byValue of Object.values(spec.tokens?.variantStates ?? {})) {
    for (const byState of Object.values(byValue)) for (const state of Object.keys(byState)) names.add(state);
  }
  for (const name of names) {
    if (!Object.hasOwn(stateTable, name)) {
      fail(spec, 'state-source', `state ${name} has no native source in mapping/states.mjs.`, 'states');
    }
  }
}

function tokenTokens(node, found = []) {
  if (node.type === 'token') found.push(node.raw);
  if (node.arg) tokenTokens(node.arg, found);
  if (node.left) tokenTokens(node.left, found);
  if (node.right) tokenTokens(node.right, found);
  return found;
}

function expandPlaceholders(spec, raw, source, place) {
  const props = [...raw.matchAll(/\$\{([A-Za-z][A-Za-z0-9]*)\}/g)].map((match) => match[1]);
  let names = [raw];
  for (const prop of new Set(props)) {
    const definition = spec.props?.[prop];
    if (!definition) fail(spec, 'expr-token', `${place}: expression "${source}" names unknown prop ${prop}.`, place);
    if (definition.type !== 'enum') {
      fail(spec, 'expr-token', `${place}: expression "${source}" uses \${${prop}}, but prop ${prop} is not an enum.`, place);
    }
    names = names.flatMap((name) => (definition.values ?? []).map((value) => name.replaceAll(`\${${prop}}`, value)));
  }
  return names;
}

function* expressionsIn(node, place) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const [index, item] of node.entries()) yield* expressionsIn(item, `${place}[${index}]`);
    return;
  }
  if (typeof node.expr === 'string') {
    yield { source: node.expr, place };
    return;
  }
  for (const [key, value] of Object.entries(node)) yield* expressionsIn(value, `${place}.${key}`);
}

function checkExpressions({ spec, tokenNames: known }, groups) {
  for (const group of groups) {
    for (const { source, place } of expressionsIn(group.bindings, group.place)) {
      let ast;
      try {
        ast = parse(source);
      } catch (cause) {
        throw new WerewolfError('WW_NATIVE_SPEC', `${spec.name}: ${place} has an invalid expression "${source}": ${cause.message}`, {
          cause,
          details: { component: spec.name, rule: 'expr-token', place },
        });
      }
      for (const raw of tokenTokens(ast)) {
        for (const name of expandPlaceholders(spec, raw, source, place)) {
          if (!known.has(name)) fail(spec, 'expr-token', `${place}: expression "${source}" uses unknown token ${name}.`, place);
        }
      }
    }
  }
}

function checkSkippedBindings({ spec, bindingProperties, deferred }, groups) {
  const listed = new Set(Array.isArray(deferred.bindings) ? deferred.bindings : []);
  for (const group of groups) {
    if (group.skipped) continue;
    for (const [part, properties] of Object.entries(group.bindings ?? {})) {
      for (const property of Object.keys(properties ?? {})) {
        const definition = bindingProperties[property];
        if (!definition) fail(spec, 'skipped-binding', `${group.place}: unknown binding property ${property} on part ${part}.`, group.place);
        if ((definition.native === 'skip' || definition.native === 'deferred') && !listed.has(property)) {
          fail(spec, 'skipped-binding', `${group.place}: binding property ${property} (role ${definition.role}) is ${definition.native === 'skip' ? 'skipped' : 'deferred'} on native; list it in native.deferred.bindings.`, group.place);
        }
      }
    }
  }
}

function webOnly(prop) {
  return Array.isArray(prop.platforms) && !prop.platforms.some((platform) => platform === 'ios' || platform === 'android');
}

function checkProps({ spec, deferred }) {
  const listed = new Set(Array.isArray(deferred.props) ? deferred.props : []);
  for (const [name, prop] of Object.entries(spec.props ?? {})) {
    if (webOnly(prop) && !listed.has(name)) {
      fail(spec, 'prop-deferred', `prop ${name} is web only; list it in native.deferred.props.`, `props.${name}`);
    }
  }
}

function checkDeferred({ spec, bindingProperties, deferred }) {
  const keyRows = new Set((spec.a11y?.keyboard ?? []).map(row => row.keys));
  for (const keys of Array.isArray(deferred.keyboard) ? deferred.keyboard : []) {
    if (!keyRows.has(keys)) fail(spec, 'deferred-entry', `deferred keyboard row ${keys} is not a keys entry of a11y.keyboard.`, 'native.deferred.keyboard');
  }
  for (const name of Array.isArray(deferred.parts) ? deferred.parts : []) {
    if (spec.anatomy && !Object.hasOwn(spec.anatomy, name)) fail(spec, 'deferred-entry', `deferred part ${name} is not a part in the anatomy.`, 'native.deferred.parts');
  }
  for (const name of Array.isArray(deferred.props) ? deferred.props : []) {
    if (!spec.props?.[name]) fail(spec, 'deferred-entry', `deferred prop ${name} is not a prop of this component.`, 'native.deferred.props');
  }
  for (const name of Array.isArray(deferred.states) ? deferred.states : []) {
    if (!(spec.states ?? []).includes(name)) fail(spec, 'deferred-entry', `deferred state ${name} is not one of the states of this component.`, 'native.deferred.states');
  }
  for (const name of Array.isArray(deferred.bindings) ? deferred.bindings : []) {
    const [part, property] = name.includes('.') ? name.split('.') : [null, name];
    if (!bindingProperties[property]) fail(spec, 'deferred-entry', `unknown binding property ${property} in native.deferred.bindings.`, 'native.deferred.bindings');
    if (part !== null && !structureParts(spec).has(part)) fail(spec, 'deferred-entry', `deferred binding ${name} names ${part}, which is not a part of structure.`, 'native.deferred.bindings');
  }
  for (const entry of Array.isArray(deferred.effects) ? deferred.effects : []) {
    if (!/^(ios|android):[a-z][a-z-]*$/.test(entry)) fail(spec, 'deferred-entry', `deferred effect ${entry} is not platform:name, such as android:glass.`, 'native.deferred.effects');
  }
  for (const [key, values] of Object.entries(deferred)) {
    if (DEFERRED_META.has(key) || (Array.isArray(values) && values.length === 0)) continue;
    const definition = spec.props?.[key];
    if (!definition) fail(spec, 'deferred-entry', `deferred ${key}: unknown prop ${key}.`, `native.deferred.${key}`);
    if (definition.type !== 'enum') fail(spec, 'deferred-entry', `deferred ${key}: prop ${key} is not an enum.`, `native.deferred.${key}`);
    for (const value of values) {
      if (!definition.values.includes(value)) {
        fail(spec, 'deferred-entry', `deferred value ${value} is not in props.${key}.values.`, `native.deferred.${key}`);
      }
    }
  }
}
