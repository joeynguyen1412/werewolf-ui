function visit(node, inside, found) {
  if (!node) return;
  const within = inside || Boolean(node.press);
  if (within && node.part) found.add(node.part);
  for (const child of node.children ?? []) visit(child, within, found);
}

export function pressParts(ir) {
  const found = new Set();
  visit(ir.structure?.root, false, found);
  visit(ir.structure?.item, false, found);
  return found;
}

const sameBinding = (left, right) => left.part === right.part && left.property === right.property && left.token === right.token;

// A pressed box draws the platform's own pressed feedback, so the state bindings of its parts must not
// make the root track hover, press or focus. The default bindings stay.
export function withoutPressStates(ir) {
  const parts = pressParts(ir);
  if (parts.size === 0) return ir;
  const combinations = [];
  for (const row of ir.combinations) {
    if (row.state === 'default') {
      combinations.push(row);
      continue;
    }
    const base = ir.combinations.find(other => other.state === 'default' && JSON.stringify({ ...other, state: 0, bindings: 0 }) === JSON.stringify({ ...row, state: 0, bindings: 0 }));
    const bindings = row.bindings.filter(binding => !parts.has(binding.part) || (base?.bindings ?? []).some(candidate => sameBinding(candidate, binding)));
    const differs = bindings.length !== (base?.bindings.length ?? -1) || bindings.some(binding => !(base?.bindings ?? []).some(candidate => sameBinding(candidate, binding)));
    if (differs) combinations.push({ ...row, bindings });
  }
  return { ...ir, combinations };
}
