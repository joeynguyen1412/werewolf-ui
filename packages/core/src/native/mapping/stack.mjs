function findNode(node, part) {
  if (!node) return null;
  if (node.part === part) return node;
  for (const child of node.children ?? []) {
    const found = findNode(child, part);
    if (found) return found;
  }
  return null;
}

function firstOfKind(node, kind) {
  if (!node) return null;
  if (node.kind === kind) return node;
  for (const child of node.children ?? []) {
    const found = firstOfKind(child, kind);
    if (found) return found;
  }
  return null;
}

export function stackOf(ir) {
  const stack = ir.behavior?.stack;
  if (!stack) return null;
  const item = findNode(ir.structure?.root, stack.item);
  const more = findNode(ir.structure?.root, stack.more);
  return {
    count: stack.count,
    max: stack.max,
    item: stack.item,
    more: stack.more,
    label: stack.label,
    press: stack.press ?? null,
    slot: firstOfKind(item, 'slot')?.slot ?? null,
    hasText: firstOfKind(more, 'text') !== null,
  };
}
