function findNode(node, part) {
  if (!node) return null;
  if (node.part === part) return node;
  for (const child of node.children ?? []) {
    const found = findNode(child, part);
    if (found) return found;
  }
  return null;
}

function findKind(node, kind) {
  if (!node) return null;
  if (node.kind === kind) return node;
  for (const child of node.children ?? []) {
    const found = findKind(child, kind);
    if (found) return found;
  }
  return null;
}

export function cellsOf(ir) {
  const cells = ir.behavior?.cells;
  if (!cells) return null;
  const cellNode = findNode(ir.structure?.root, cells.cell);
  const caretNode = findNode(cellNode, cells.caret);
  const textNode = findKind(cellNode, 'text');
  const fieldNode = findKind(ir.structure?.root, 'field');
  return {
    prop: cells.prop,
    event: cells.event,
    complete: cells.complete ?? null,
    length: cells.length,
    variant: cells.variant ?? null,
    pattern: cells.pattern ?? null,
    group: cells.group,
    cell: cells.cell,
    caret: cells.caret,
    separator: cells.separator ?? null,
    field: fieldNode?.part ?? null,
    hasField: Boolean(fieldNode),
    hasText: Boolean(textNode),
    hasCaret: Boolean(caretNode),
  };
}
