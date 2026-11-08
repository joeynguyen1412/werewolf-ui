export function resolveBindings(spec, selection = {}) {
  const { base, variants = {}, states = {}, variantStates = {}, compoundVariants = [] } = spec.tokens;
  return [
    ...flatten(base, 'base'),
    ...Object.entries(variants).flatMap(([prop, byValue]) => {
      const value = valueOf(spec, selection, prop);
      return byValue[value] ? flatten(byValue[value], `${prop}=${value}`) : [];
    }),
    ...compoundVariants
      .filter(({ when }) => Object.entries(when).every(([prop, value]) => valueOf(spec, selection, prop) === value))
      .flatMap(({ when, bindings }) => flatten(bindings, Object.entries(when).map(([prop, value]) => `${prop}=${value}`).join(', '))),
    ...Object.entries(states).flatMap(([state, bindings]) => flatten(bindings, state, state)),
    ...Object.entries(variantStates).flatMap(([prop, byValue]) => {
      const value = valueOf(spec, selection, prop);
      return Object.entries(byValue[value] ?? {}).flatMap(([state, bindings]) => flatten(bindings, `${state} (${prop}=${value})`, state));
    }),
  ];
}

function flatten(bindings, scope, state) {
  return Object.entries(bindings).flatMap(([part, properties]) =>
    Object.entries(properties).map(([property, token]) => (
      state === undefined ? { scope, part, property, token } : { scope, state, part, property, token }
    )),
  );
}

function valueOf(spec, selection, prop) {
  return selection[prop] ?? String(spec.props[prop]?.default);
}
