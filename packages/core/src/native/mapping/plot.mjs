// The forms the chart runtime draws, in the order the addendum ships them. A form outside this list must be named in
// native.deferred.<type prop>, so a form cannot be forgotten (docs/specs/2026-11-19-native-chart-design.md).
export const plotForms = ['line', 'area', 'bar', 'sparkline', 'composition', 'donut'];

export const plotDraws = ['plot', 'key'];

const PLOT_PROPS = {
  type: 'enum',
  data: 'object',
  height: 'number',
  interactive: 'boolean',
  pending: 'boolean',
  formatValue: 'function',
};

export function plotPropTypes(draws) {
  if (draws === 'key') return { type: PLOT_PROPS.type };
  return PLOT_PROPS;
}

export function plotOf(ir) {
  const found = [];
  const visit = (node, tree) => {
    if (node.kind === 'plot') found.push({ ...node, tree });
    for (const child of node.children ?? []) visit(child, tree);
  };
  if (ir.structure?.root) visit(ir.structure.root, 'root');
  if (ir.structure?.item) visit(ir.structure.item, 'item');
  return found;
}

export function hideOf(ir) {
  const hide = ir.behavior?.hide;
  if (!hide) return null;
  return { prop: hide.prop, fallback: hide.default ?? null, event: hide.event, item: hide.item };
}
