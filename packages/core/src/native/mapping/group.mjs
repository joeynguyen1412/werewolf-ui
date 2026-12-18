// A component whose spec names button-group in native.groupedBy reads the group's context: the group's size and
// variant stand in for its own when it sets none, and an attached group squares its corners and drops its shadow.
export function joinsButtonGroup(model) {
  return model.ir.groupedBy === 'button-group';
}
