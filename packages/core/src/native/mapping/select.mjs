export function selectOf(ir) {
  const select = ir.behavior?.select;
  if (!select) return null;
  return { prop: select.prop, fallback: select.default ?? null, event: select.event, item: select.item };
}

function treeParts(root, found = new Set(), isRoot = true) {
  if (!root) return found;
  const part = root.part ?? (isRoot ? 'root' : null);
  if (part) found.add(part);
  for (const child of root.children ?? []) treeParts(child, found, false);
  return found;
}

function treeNames(node, found = new Set()) {
  if (!node) return found;
  if (node.slot) found.add(node.slot);
  const when = node.when?.split('=')[0];
  if (when) found.add(when);
  for (const child of node.children ?? []) treeNames(child, found);
  return found;
}

function restrict(ir, parts, { states, axes }) {
  const keep = new Set([...parts, 'hitArea']);
  const first = new Map();
  for (const name of axes) {
    const values = ir.combinations.map(row => row[name]);
    first.set(name, values[0]);
  }
  const combinations = [];
  for (const row of ir.combinations) {
    if (!states && row.state !== 'default') continue;
    if ([...first].some(([name, value]) => row[name] !== value)) continue;
    const next = { ...row, bindings: row.bindings.filter(binding => keep.has(binding.part)) };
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

export function splitSelect(ir) {
  const select = selectOf(ir);
  const itemTree = ir.structure.item;
  const groupTree = { root: ir.structure.root };
  const itemNames = treeNames(itemTree);
  const groupNames = treeNames(ir.structure.root);
  const itemProps = new Set([select.prop, 'disabled', ...itemNames]);
  const groupProps = new Set([select.prop, select.event, ...(select.fallback ? [select.fallback] : []), 'disabled', ...groupNames]);
  const pick = (names) => Object.fromEntries(Object.entries(ir.props ?? {}).filter(([name]) => names.has(name)));
  const slotsOf = (names) => Object.fromEntries(Object.entries(ir.slots ?? {}).filter(([name]) => names.has(name)));
  const axes = axisNames(ir);
  const itemAxes = axes.filter(name => !itemProps.has(name));
  const groupAxes = axes.filter(name => !groupProps.has(name));
  const group = {
    ...ir,
    selectRole: 'group',
    structure: groupTree,
    props: pick(groupProps),
    slots: slotsOf(groupNames),
    parts: ir.parts?.filter(entry => treeParts(ir.structure.root).has(entry.part)),
    combinations: restrict(ir, treeParts(ir.structure.root), { states: false, axes: groupAxes }),
  };
  const item = {
    ...ir,
    name: `${ir.name}-item`,
    selectRole: 'item',
    structure: { root: itemTree },
    props: pick(itemProps),
    slots: slotsOf(itemNames),
    combinations: restrict(ir, treeParts(itemTree), { states: true, axes: itemAxes }),
  };
  return { select, group, item };
}
