export function stepOf(ir) {
  const step = ir.behavior?.step;
  if (!step) return null;
  return {
    prop: step.prop,
    fallback: step.default ?? null,
    event: step.event,
    min: step.min ?? null,
    max: step.max ?? null,
    step: step.step ?? null,
    decrement: step.decrement,
    increment: step.increment,
    display: step.display,
    nullable: step.nullable === true,
    clampOnBlur: step.clampOnBlur ?? null,
  };
}

function hasField(node) {
  if (!node) return false;
  if (node.kind === 'field') return true;
  return (node.children ?? []).some(hasField);
}

function findNode(node, part) {
  if (!node) return null;
  if (node.part === part) return node;
  for (const child of node.children ?? []) {
    const found = findNode(child, part);
    if (found) return found;
  }
  return null;
}

function treeParts(node, found = new Set()) {
  if (!node) return found;
  if (node.part) found.add(node.part);
  for (const child of node.children ?? []) treeParts(child, found);
  return found;
}

function removeNodes(node, parts) {
  return {
    ...node,
    children: (node.children ?? []).map(child => (parts.has(child.part) ? { ...child, children: [] } : removeNodes(child, parts))),
  };
}

function buttonRows(ir, part, parts) {
  const keep = new Set(parts);
  const shown = (row) => JSON.stringify(row.bindings.filter(binding => keep.has(binding.part)));
  const rows = [];
  for (const row of ir.combinations) {
    const base = ir.combinations.find(other => other.state === 'default' && other.size === row.size);
    if (row.state !== 'default' && base && shown(base) === shown(row)) continue;
    rows.push({
      ...row,
      bindings: row.bindings.filter(binding => keep.has(binding.part)),
    });
  }
  return rows;
}

export function splitStep(ir) {
  const step = stepOf(ir);
  const root = ir.structure.root;
  const display = findNode(root, step.display);
  const buttonIr = (direction) => {
    const part = step[direction];
    const node = findNode(root, part);
    const icon = (node.children ?? [])[0];
    const iconPart = icon.part;
    const sizeProp = ir.props.size;
    return {
      ...ir,
      name: `${ir.name}-${direction}`,
      stepRole: 'button',
      stepBase: ir.name,
      // Buttons stacked beside a text field split the field's height, which already meets the hit area; a hit area of
      // their own would stack two minimum heights and make the field about twice as tall.
      stepInField: hasField(root),
      behavior: undefined,
      a11y: { ...ir.a11y, role: 'button' },
      structure: { root: node },
      props: {
        size: sizeProp,
        onPress: { type: 'function', params: [], description: 'Called when the button is pressed.' },
      },
      slots: {},
      parts: [{ part, kind: 'box' }, { part: iconPart, kind: 'icon' }],
      combinations: buttonRows(ir, part, [part, iconPart]),
    };
  };
  const stepParts = new Set([step.decrement, step.increment]);
  const groupParts = treeParts(removeNodes(root, stepParts));
  groupParts.add('root');
  const keepGroup = new Set([...groupParts, 'hitArea']);
  for (const part of stepParts) keepGroup.delete(part);
  const groupRows = [];
  const shown = (row) => JSON.stringify(row.bindings.filter(binding => keepGroup.has(binding.part)));
  for (const row of ir.combinations) {
    const base = ir.combinations.find(other => other.state === 'default' && other.size === row.size);
    if (row.state !== 'default' && base && shown(base) === shown(row)) continue;
    groupRows.push({ ...row, bindings: row.bindings.filter(binding => keepGroup.has(binding.part)) });
  }
  const group = {
    ...ir,
    stepRole: 'group',
    stepBase: ir.name,
    parts: ir.parts?.filter(entry => groupParts.has(entry.part)),
    combinations: groupRows,
  };
  return { step, group, decrement: buttonIr('decrement'), increment: buttonIr('increment'), display };
}
