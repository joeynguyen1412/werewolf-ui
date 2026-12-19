const STATE_ENVIRONMENT = new Set(['disabled', 'hover', 'pressed', 'focus-visible']);

export const behaviorKeys = ['busy', 'cells', 'clear', 'cluster', 'code', 'color', 'disclose', 'hide', 'mark', 'navigate', 'page', 'paginate', 'present', 'progress', 'pulse', 'range', 'rate', 'records', 'reveal', 'select', 'sort', 'stack', 'step', 'tip', 'toggle', 'tokenize'];

const emittedBehaviors = new Set(['busy', 'cells', 'clear', 'cluster', 'code', 'color', 'disclose', 'hide', 'mark', 'navigate', 'page', 'paginate', 'present', 'progress', 'pulse', 'range', 'rate', 'records', 'reveal', 'select', 'sort', 'stack', 'step', 'tip', 'toggle', 'tokenize']);

export function behaviorWarnings(behavior) {
  const warnings = [];
  for (const name of Object.keys(behavior ?? {}).sort()) {
    if (!behaviorKeys.includes(name)) {
      warnings.push(`${name} behavior is outside the closed vocabulary and is not emitted yet`);
    } else if (!emittedBehaviors.has(name)) {
      warnings.push(`${name} behavior is not emitted yet`);
    }
  }
  return warnings;
}

export function colorOf(ir) {
  const color = ir.behavior?.color;
  if (!color) return null;
  return { ...color };
}

export function navigateOf(ir) {
  const nav = ir.behavior?.navigate;
  if (!nav) return null;
  return { ...nav };
}

export function paginateOf(ir) {
  const pag = ir.behavior?.paginate;
  if (!pag) return null;
  return { ...pag };
}

export function sortOf(ir) {
  const sort = ir.behavior?.sort;
  if (!sort) return null;
  return { ...sort };
}

export function tokenizeOf(ir) {
  const tokenize = ir.behavior?.tokenize;
  if (!tokenize) return null;
  return { ...tokenize };
}

export function clearOf(ir) {
  const clear = ir.behavior?.clear;
  if (!clear) return null;
  return { when: clear.when, part: clear.part ?? null };
}

export function discloseOf(ir) {
  const disclose = ir.behavior?.disclose;
  if (!disclose) return null;
  return {
    prop: disclose.prop,
    fallback: disclose.default ?? null,
    event: disclose.event,
    collapsible: disclose.collapsible ?? null,
    trigger: disclose.trigger,
    content: disclose.content,
    indicator: disclose.indicator ?? null,
  };
}

export function markOf(ir) {
  const mark = ir.behavior?.mark;
  if (!mark) return null;
  return { part: mark.part, label: mark.label, ring: mark.ring ?? null, ringPart: mark.ringPart ?? null };
}

export function pageOf(ir) {
  const page = ir.behavior?.page;
  if (!page) return null;
  const viewport = findPart(ir.structure?.root, page.viewport);
  return {
    prop: page.prop,
    fallback: page.default ?? null,
    event: page.event,
    count: page.count,
    loop: page.loop,
    label: page.label,
    viewport: page.viewport,
    pill: page.pill,
    dot: page.dot,
    icon: page.icon,
    slot: firstSlot(viewport),
  };
}

export function presentOf(ir) {
  const present = ir.behavior?.present;
  if (!present) return null;
  return {
    layer: present.layer,
    prop: present.prop ?? null,
    event: present.event ?? null,
    fallback: present.default ?? null,
    dismissOnScrim: present.dismissOnScrim ?? true,
    swipe: present.swipe ?? null,
  };
}

export function pulseOf(ir) {
  const pulse = ir.behavior?.pulse;
  if (!pulse) return null;
  return { part: pulse.part, duration: pulse.duration };
}

export function rangeOf(ir) {
  const range = ir.behavior?.range;
  if (!range) return null;
  return {
    prop: range.prop,
    fallback: range.default,
    event: range.event,
    commit: range.commit ?? null,
    min: range.min,
    max: range.max,
    step: range.step,
    variant: range.variant,
    steps: range.steps ?? 'steps',
    label: range.label,
    haptics: range.haptics ?? null,
    disabled: range.disabled ?? null,
  };
}

export function rateOf(ir) {
  const rate = ir.behavior?.rate;
  if (!rate) return null;
  return {
    prop: rate.prop,
    fallback: rate.default,
    event: rate.event,
    max: rate.max,
    size: rate.size,
    readOnly: rate.readOnly,
    disabled: rate.disabled,
    label: rate.label,
  };
}

function firstSlot(node) {
  if (!node) return null;
  if (node.kind === 'slot') return node.slot;
  for (const child of node.children ?? []) {
    const found = firstSlot(child);
    if (found) return found;
  }
  return null;
}

function findPart(node, part) {
  if (!node) return null;
  if (node.part === part) return node;
  for (const child of node.children ?? []) {
    const found = findPart(child, part);
    if (found) return found;
  }
  return null;
}

export function recordsOf(ir) {
  const records = ir.behavior?.records;
  if (!records) return null;
  const root = ir.structure?.root;
  return {
    label: records.label,
    pending: records.pending,
    pendingLabel: records.pendingLabel,
    empty: records.empty,
    selecting: records.selecting,
    parts: { body: records.bodyPart, empty: records.emptyPart, bar: records.barPart },
    slots: {
      body: firstSlot(findPart(root, records.bodyPart)),
      empty: firstSlot(findPart(root, records.emptyPart)),
      bar: firstSlot(findPart(root, records.barPart)),
    },
  };
}

export function revealOf(ir) {
  const reveal = ir.behavior?.reveal;
  if (!reveal) return null;
  return { when: reveal.when, prop: reveal.prop ?? null };
}

export function tipOf(ir) {
  const tip = ir.behavior?.tip;
  if (!tip) return null;
  return {
    content: tip.content,
    side: tip.side,
    align: tip.align,
    disabled: tip.disabled,
    open: tip.open ?? null,
    onOpenChange: tip.onOpenChange ?? null,
  };
}

export function toggleOf(ir) {
  const toggle = ir.behavior?.toggle;
  if (!toggle) return null;
  return {
    prop: toggle.prop,
    event: toggle.event,
    fallback: toggle.default ?? null,
    on: toggle.on ?? 'press',
  };
}

export function withStateBooleans(ir, states) {
  const props = { ...(ir.props ?? {}) };
  const added = [];
  for (const state of states) {
    if (state === 'default') continue;
    for (const atom of state.split('+')) {
      if (STATE_ENVIRONMENT.has(atom) || added.includes(atom)) continue;
      const name = atom.replace(/-([a-z])/g, (_, character) => character.toUpperCase());
      if (props[name]?.type === 'boolean' || props[atom]?.type === 'boolean') continue;
      props[name] = { type: 'boolean', default: false };
      added.push(name);
    }
  }
  if (added.length === 0) return { ir, added };
  return { ir: { ...ir, props }, added };
}

const SYSTEM_SHEET_EDGE = new Set(['border-color', 'border-top-radius', 'border-top-width', 'box-shadow']);

export function runtimeOwned(ir, binding, platform) {
  const present = ir.behavior?.present;
  if (present) {
    if (present.layer === 'menu') return true;
    if (binding.property.startsWith('transition-')) return true;
    if (platform !== 'swift' || present.layer !== 'sheet') return false;
    if (binding.part === 'handle') return true;
    return binding.part === (ir.structure.root.part ?? 'root') && SYSTEM_SHEET_EDGE.has(binding.property);
  }
  if ((ir.behavior?.tip || ir.behavior?.range || ir.behavior?.records) && binding.property.startsWith('transition-')) return true;
  return false;
}
