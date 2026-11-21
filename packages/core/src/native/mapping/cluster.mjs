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

export function clusterOf(ir) {
  const cluster = ir.behavior?.cluster;
  if (!cluster) return null;
  const item = findNode(ir.structure?.root, cluster.item);
  const more = findNode(ir.structure?.root, cluster.more);
  return {
    count: cluster.count,
    item: cluster.item,
    more: cluster.more,
    label: cluster.label,
    slot: firstOfKind(item, 'slot')?.slot ?? null,
    hasText: firstOfKind(more, 'text') !== null,
  };
}
