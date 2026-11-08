import { evaluate } from './expr.mjs';

export function resolveSpec(spec, { bindingProperties, tokens }) {
  const deferredVariants = new Set(spec.native?.deferred?.variant ?? []);
  const deferredProps = new Set(spec.native?.deferred?.props ?? []);
  const numbers = numericTokens(tokens.defaults);
  const skipped = [];
  const seenSkips = new Set();
  const variantValues = axisValues(spec, 'variant', deferredVariants);
  const sizeValues = axisValues(spec, 'size', new Set());
  const states = spec.states?.length ? spec.states : ['default'];
  const combinations = [];

  for (const variant of variantValues ?? [undefined]) {
    for (const size of sizeValues ?? [undefined]) {
      const selection = {};
      if (variant !== undefined) selection.variant = variant;
      if (size !== undefined) selection.size = size;
      for (const state of states) {
        const bindings = [];
        collect(spec.tokens?.base, selection, bindings, skipped, seenSkips, bindingProperties, tokens.defaults, numbers);
        for (const [prop, byValue] of Object.entries(spec.tokens?.variants ?? {})) {
          const value = selection[prop] ?? defaultValue(spec, prop);
          if (byValue[value]) collect(byValue[value], selection, bindings, skipped, seenSkips, bindingProperties, tokens.defaults, numbers);
        }
        for (const compound of spec.tokens?.compoundVariants ?? []) {
          const matches = Object.entries(compound.when).every(([prop, value]) => (selection[prop] ?? defaultValue(spec, prop)) === value);
          if (matches) collect(compound.bindings, selection, bindings, skipped, seenSkips, bindingProperties, tokens.defaults, numbers);
        }
        if (spec.tokens?.states?.[state]) collect(spec.tokens.states[state], selection, bindings, skipped, seenSkips, bindingProperties, tokens.defaults, numbers);
        for (const [prop, byValue] of Object.entries(spec.tokens?.variantStates ?? {})) {
          const value = selection[prop] ?? defaultValue(spec, prop);
          const forState = byValue[value]?.[state];
          if (forState) collect(forState, selection, bindings, skipped, seenSkips, bindingProperties, tokens.defaults, numbers);
        }
        combinations.push({
          ...(variant !== undefined ? { variant } : {}),
          ...(size !== undefined ? { size } : {}),
          state,
          bindings,
        });
      }
    }
  }

  return {
    name: spec.name,
    status: spec.native?.status ?? {},
    props: nativeProps(spec, deferredProps, deferredVariants),
    deferred: { variant: [...deferredVariants], props: [...deferredProps] },
    parts: partsFrom(spec.structure),
    ...(spec.behavior ? { behavior: structuredClone(spec.behavior) } : {}),
    skipped,
    combinations,
  };
}

function nativeProps(spec, deferredProps, deferredVariants) {
  const props = {};
  for (const [name, prop] of Object.entries(spec.props ?? {})) {
    if (deferredProps.has(name) || webOnly(prop)) continue;
    const copy = structuredClone(prop);
    if (name === 'variant' && Array.isArray(copy.values)) {
      copy.values = copy.values.filter(value => !deferredVariants.has(value));
    }
    props[name] = copy;
  }
  return props;
}

function webOnly(prop) {
  return Array.isArray(prop.platforms) && !prop.platforms.some(platform => platform === 'ios' || platform === 'android');
}

function axisValues(spec, prop, deferred) {
  const definition = spec.props?.[prop];
  if (!definition || definition.type !== 'enum' || !Array.isArray(definition.values)) return null;
  return definition.values.filter(value => !deferred.has(value));
}

function defaultValue(spec, prop) {
  const value = spec.props?.[prop]?.default;
  return value === undefined ? undefined : String(value);
}

function partsFrom(structure) {
  if (!structure?.root) return [];
  const parts = [];
  const visit = (node, part) => {
    parts.push({ part, kind: node.kind });
    for (const child of node.children ?? []) visit(child, child.part);
  };
  visit(structure.root, 'root');
  return parts;
}

function collect(bindings, selection, into, skipped, seenSkips, bindingProperties, defaults, numbers) {
  for (const [part, properties] of Object.entries(bindings ?? {})) {
    for (const [property, raw] of Object.entries(properties ?? {})) {
      const definition = bindingProperties[property];
      if (!definition) throw new Error(`Unknown binding property ${property}.`);
      const expr = raw && typeof raw === 'object' ? raw.expr : undefined;
      const token = typeof raw === 'string' ? raw : undefined;
      if (definition.native === 'skip') {
        const entry = { part, property, role: definition.role, ...(expr ? { expr } : { token }) };
        const key = JSON.stringify(entry);
        if (!seenSkips.has(key)) {
          seenSkips.add(key);
          skipped.push(entry);
        }
        continue;
      }
      const value = expr ? evaluate(expr, { tokens: numbers, props: selection }) : present(lookup(token, defaults));
      into.push({ part, role: definition.role, property, ...(expr ? { expr } : { token }), value });
    }
  }
}

function lookup(name, defaults) {
  if (Object.hasOwn(defaults.touch ?? {}, name)) return defaults.touch[name];
  if (Object.hasOwn(defaults.dark ?? {}, name)) return defaults.dark[name];
  throw new Error(`Unknown token ${name}.`);
}

function present(raw) {
  if (typeof raw === 'number') return raw;
  if (typeof raw === 'string') {
    const px = /^(-?\d+(?:\.\d+)?)px$/.exec(raw);
    if (px) return Number(px[1]);
  }
  return raw;
}

function numericTokens(defaults) {
  const names = new Set([...Object.keys(defaults.dark ?? {}), ...Object.keys(defaults.touch ?? {})]);
  const tokens = {};
  for (const name of names) {
    const value = present(lookup(name, defaults));
    if (typeof value === 'number') tokens[name] = value;
  }
  return tokens;
}
