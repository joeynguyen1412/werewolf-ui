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

function treeNames(node, found = new Set()) {
  if (!node) return found;
  if (node.slot) found.add(node.slot);
  const when = node.when?.split('=')[0];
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

function restrict(ir, parts, { states, axes }) {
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
    combinations: restrict(ir, treeParts(itemTree), { states: true, axes: itemAxes }),
  };
  return { select, group, item };
}
