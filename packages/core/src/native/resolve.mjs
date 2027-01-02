import { evaluate } from './expr.mjs';

function stateLayers(state) {
  const atoms = state.split('+');
  return atoms.length > 1 ? [...atoms, state] : [state];
}

function withoutShadow(bindings) {
  if (!bindings) return bindings;
  return Object.fromEntries(Object.entries(bindings).map(([part, properties]) => [part, Object.fromEntries(Object.entries(properties ?? {}).filter(([property]) => property !== 'box-shadow'))]));
}

export function resolveSpec(spec, { bindingProperties, tokens }) {
  const deferredVariants = new Set(spec.native?.deferred?.variant ?? []);
  const deferredProps = new Set(spec.native?.deferred?.props ?? []);
  const deferredParts = new Set(spec.native?.deferred?.parts ?? []);
  const darkNumbers = numericTokens(tokens.defaults, 'dark');
  const lightNumbers = numericTokens(tokens.defaults, 'light');
  const types = tokenTypes(tokens.alias);
  const skipped = [];
  const seenSkips = new Set();
  const hidden = new Set((spec.native?.deferred?.bindings ?? []).filter(name => name.includes('.')));
  const deferredStates = new Set(spec.native?.deferred?.states ?? []);
  const listed = (spec.states?.length ? spec.states : ['default']).filter(state => !deferredStates.has(state));
  const states = listed.length ? listed : ['default'];
  const axes = combinationAxes(spec, deferredProps, deferredVariants);
  const combinations = [];

  for (const selection of product(axes)) {
    for (const state of states) {
      const bindings = [];
      collect(spec.tokens?.base, selection, bindings, skipped, seenSkips, bindingProperties, tokens.defaults, darkNumbers, lightNumbers, types, hidden);
      for (const prop of Object.keys(spec.tokens?.variants ?? {}).sort()) {
        const value = selection[prop] ?? defaultValue(spec, prop);
        if (spec.tokens.variants[prop][value]) {
          collect(spec.tokens.variants[prop][value], selection, bindings, skipped, seenSkips, bindingProperties, tokens.defaults, darkNumbers, lightNumbers, types, hidden);
        }
      }
      for (const compound of spec.tokens?.compoundVariants ?? []) {
        const matches = Object.entries(compound.when).every(([prop, value]) => (selection[prop] ?? defaultValue(spec, prop)) === value);
        if (matches) collect(compound.bindings, selection, bindings, skipped, seenSkips, bindingProperties, tokens.defaults, darkNumbers, lightNumbers, types, hidden);
      }
      // A compound state such as checked+pressed holds both of its states, as the web's selectors do: each part
      // applies first, then the compound entry overrides it.
      const stateParts = state.split('+');
      const isDisabled = stateParts.includes('disabled');
      const isSelected = stateParts.includes('selected');
      const disabledCompound = state.includes('+') && isDisabled;
      const disabledBgParts = new Set();
      const disabledExplicitShadow = new Set();
      const disabledExplicitBorder = new Set();
      const selectedSeatParts = new Set();
      const selectedExplicitBorder = new Set();
      for (const layer of stateLayers(state)) {
        const layerStart = bindings.length;
        const layerBindings = disabledCompound && layer !== 'disabled' && layer !== state ? withoutShadow(spec.tokens?.states?.[layer]) : spec.tokens?.states?.[layer];
        if (layerBindings) collect(layerBindings, selection, bindings, skipped, seenSkips, bindingProperties, tokens.defaults, darkNumbers, lightNumbers, types, hidden);
        for (const prop of Object.keys(spec.tokens?.variantStates ?? {}).sort()) {
          const value = selection[prop] ?? defaultValue(spec, prop);
          const forState = spec.tokens.variantStates[prop][value]?.[layer];
          if (forState) collect(forState, selection, bindings, skipped, seenSkips, bindingProperties, tokens.defaults, darkNumbers, lightNumbers, types, hidden);
        }
        const layerParts = layer.split('+');
        const layerIsDisabled = layerParts.includes('disabled');
        const layerIsSelected = layerParts.includes('selected');
        for (let i = layerStart; i < bindings.length; i++) {
          const entry = bindings[i];
          if (layerIsDisabled) {
            if (entry.property === 'background-color' && entry.token === 'color-background-disabled') disabledBgParts.add(entry.part);
            if (entry.property === 'box-shadow') disabledExplicitShadow.add(entry.part);
            if (entry.property === 'border-color') disabledExplicitBorder.add(entry.part);
          }
          if (layerIsSelected) {
            if (entry.property === 'background-color' && ['color-background-seat-top', 'color-background-picked-top'].includes(entry.token)) selectedSeatParts.add(entry.part);
            if (entry.property === 'border-color') selectedExplicitBorder.add(entry.part);
          }
        }
      }
      // native.disabledDrops: bindings the web leaves off a disabled selection, such as the fill of a variant that has none.
      const disabledDrops = isDisabled
        ? (spec.native?.disabledDrops ?? []).filter(drop => Object.entries(drop.when).every(([prop, value]) => selection[prop] === value))
        : [];
      // native.stateDrops: bindings the web takes off in a state, such as the border and inset of a checked box
      // (aria-checked:border-transparent).
      const stateDrops = (spec.native?.stateDrops ?? []).filter(drop => stateParts.includes(drop.state));
      const cleaned = bindings.filter(binding => {
        if (deferredParts.has(binding.part)) return false;
        if (isDisabled && disabledBgParts.has(binding.part)) {
          if (binding.property === 'box-shadow' && !disabledExplicitShadow.has(binding.part)) return false;
          if (binding.property === 'border-color' && !disabledExplicitBorder.has(binding.part)) return false;
        }
        if (isSelected && selectedSeatParts.has(binding.part) && binding.property === 'border-color' && !selectedExplicitBorder.has(binding.part)) {
          return false;
        }
        if (disabledDrops.some(drop => drop.part === binding.part && drop.properties.includes(binding.property))) return false;
        if (stateDrops.some(drop => drop.part === binding.part && drop.properties.includes(binding.property))) return false;
        return true;
      });
      const combination = {};
      for (const name of Object.keys(selection).sort()) combination[name] = selection[name];
      combination.state = state;
      combination.bindings = cleaned;
      combinations.push(combination);
    }
  }

  const placeholderToken = typeof spec.tokens?.base?.placeholder?.color === 'string' && !spec.tokens?.states?.placeholder
    ? spec.tokens.base.placeholder.color
    : null;
  if (placeholderToken && spec.props?.options && spec.props?.sheetTitle && spec.structure?.item) {
    const rootPart = spec.structure.root?.part ?? 'root';
    const placeholderBinding = {
      part: rootPart,
      role: bindingProperties.color.role,
      property: 'color',
      token: placeholderToken,
      ...(types?.get(placeholderToken) ? { type: types.get(placeholderToken) } : {}),
      value: tokenValue(placeholderToken, tokens.defaults),
    };
    for (const row of combinations.filter(entry => entry.state === 'default')) {
      const bindings = row.bindings.filter(binding => !(binding.part === rootPart && binding.property === 'color'));
      bindings.push(placeholderBinding);
      combinations.push({ ...row, state: 'placeholder', bindings });
    }
  }

  return {
    name: spec.name,
    status: spec.native?.status ?? {},
    ...(spec.native?.groupedBy ? { groupedBy: spec.native.groupedBy } : {}),
    ...(spec.native?.disabledDashed ? { disabledDashed: spec.native.disabledDashed } : {}),
    props: nativeProps(spec, deferredProps, deferredVariants),
    deferred: {
      variant: [...deferredVariants],
      props: [...deferredProps],
      ...(Array.isArray(spec.native?.deferred?.components) && spec.native.deferred.components.length > 0
        ? { components: [...spec.native.deferred.components] }
        : {}),
    },
    parts: partsFrom(spec.structure),
    ...(spec.structure ? { structure: structuredClone(spec.structure) } : {}),
    a11y: accessibility(spec),
    ...(spec.slots ? { slots: structuredClone(spec.slots) } : {}),
    ...(spec.behavior ? { behavior: structuredClone(spec.behavior) } : {}),
    skipped,
    combinations,
  };
}

function accessibility(spec) {
  const native = spec.native?.a11y;
  return { role: spec.a11y?.role ?? 'generic', ...(native ? { native: structuredClone(native) } : {}) };
}

const typeIndexes = new WeakMap();

function tokenTypes(alias) {
  if (!alias || typeof alias !== 'object') return undefined;
  if (typeIndexes.has(alias)) return typeIndexes.get(alias);
  const types = new Map();
  const visit = (node, path) => {
    if (node && typeof node === 'object' && Object.hasOwn(node, '$value')) {
      if (typeof node.$type === 'string') types.set(path.filter(part => part !== '$root').join('-'), node.$type);
      return;
    }
    for (const [key, child] of Object.entries(node ?? {})) {
      if (key === 'DEFAULT') throw new Error('Root token must be named "$root", not "DEFAULT".');
      if (!key.startsWith('$') || key === '$root') visit(child, [...path, key]);
    }
  };
  visit(alias, []);
  typeIndexes.set(alias, types);
  return types;
}

function nativeProps(spec, deferredProps, deferredVariants) {
  const props = {};
  for (const [name, prop] of Object.entries(spec.props ?? {})) {
    if (deferredProps.has(name) || webOnly(prop) || onlyValue(spec, name) !== undefined) continue;
    const copy = structuredClone(prop);
    if (Array.isArray(copy.values)) {
      copy.values = copy.values.filter(value => !isDeferredValue(spec, name, value, deferredVariants));
    }
    props[name] = copy;
  }
  return props;
}

function webOnly(prop) {
  return Array.isArray(prop.platforms) && !prop.platforms.some(platform => platform === 'ios' || platform === 'android');
}

function combinationAxes(spec, deferredProps, deferredVariants) {
  const names = new Set([
    ...Object.keys(spec.tokens?.variants ?? {}),
    ...(spec.tokens?.compoundVariants ?? []).flatMap(compound => Object.keys(compound.when ?? {})),
    ...expressionProps(spec),
  ]);
  return [...names]
    .filter(name => !deferredProps.has(name))
    .sort()
    .map(name => ({ name, values: valuesFor(spec, name, deferredVariants) }))
    .filter(axis => axis.values.length > 0);
}

function expressionProps(spec) {
  const names = new Set();
  const visit = (node) => {
    if (typeof node === 'string' || !node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (typeof node.expr === 'string') {
      for (const match of node.expr.matchAll(/\$\{([A-Za-z][A-Za-z0-9]*)\}/g)) names.add(match[1]);
    }
    for (const value of Object.values(node)) visit(value);
  };
  visit(spec.tokens);
  return names;
}

function valuesFor(spec, name, deferredVariants) {
  const prop = spec.props?.[name] ?? {};
  const fromVariants = Object.keys(spec.tokens?.variants?.[name] ?? {});
  const fromCompounds = [];
  for (const compound of spec.tokens?.compoundVariants ?? []) {
    const value = compound.when?.[name];
    if (value !== undefined && !fromCompounds.includes(value)) fromCompounds.push(value);
  }
  const values = Array.isArray(prop.values) && prop.values.length > 0 ? prop.values.map(String) : [...fromVariants];
  for (const value of fromCompounds) {
    if (!values.includes(String(value))) values.push(String(value));
  }
  return values.filter(value => !isDeferredValue(spec, name, value, deferredVariants));
}

const DEFERRED_META = new Set(['props', 'variant', 'bindings', 'components', 'parts', 'keyboard', 'states']);

function isDeferredValue(spec, name, value, deferredVariants) {
  if (name === 'variant' && deferredVariants.has(value)) return true;
  if (DEFERRED_META.has(name)) return false;
  const named = spec.native?.deferred?.[name];
  return Array.isArray(named) && named.includes(String(value));
}

function product(axes) {
  let rows = [{}];
  for (const axis of axes) {
    const next = [];
    for (const row of rows) {
      for (const value of axis.values) next.push({ ...row, [axis.name]: value });
    }
    rows = next;
  }
  return rows;
}

function onlyValue(spec, prop) {
  const definition = spec.props?.[prop];
  const named = spec.native?.deferred?.[prop];
  if (definition?.type !== 'enum' || !Array.isArray(named) || DEFERRED_META.has(prop)) return undefined;
  if (definition.default === undefined || !named.includes(String(definition.default))) return undefined;
  const left = (definition.values ?? []).map(String).filter(value => !named.includes(value));
  return left.length === 1 ? left[0] : undefined;
}

function defaultValue(spec, prop) {
  const fixed = onlyValue(spec, prop);
  if (fixed !== undefined) return fixed;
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

const SAFE_AREA_TOKEN = /^spacing-safe-(top|bottom|left|right)$/;

function collect(bindings, selection, into, skipped, seenSkips, bindingProperties, defaults, darkNumbers, lightNumbers, types, hidden) {
  for (const [part, properties] of Object.entries(bindings ?? {})) {
    for (const [property, raw] of Object.entries(properties ?? {})) {
      const definition = bindingProperties[property];
      if (!definition) throw new Error(`Unknown binding property ${property}.`);
      const expr = raw && typeof raw === 'object' ? raw.expr : undefined;
      const token = typeof raw === 'string' ? raw : undefined;
      const safeArea = token !== undefined && SAFE_AREA_TOKEN.test(token);
      if (definition.native === 'skip' || definition.native === 'deferred' || safeArea || hidden.has(`${part}.${property}`)) {
        const entry = { part, property, role: definition.role, ...(expr ? { expr } : { token }) };
        const key = JSON.stringify(entry);
        if (!seenSkips.has(key)) {
          seenSkips.add(key);
          skipped.push(entry);
        }
        continue;
      }
      const value = expr ? expressionValue(expr, selection, darkNumbers, lightNumbers) : tokenValue(token, defaults);
      const type = token ? types?.get(token) : undefined;
      into.push({ part, role: definition.role, property, ...(expr ? { expr } : { token }), ...(type ? { type } : {}), value });
    }
  }
}

function expressionValue(expr, selection, darkNumbers, lightNumbers) {
  const dark = evaluate(expr, { tokens: darkNumbers, props: selection });
  const light = evaluate(expr, { tokens: lightNumbers, props: selection });
  return same(dark, light) ? dark : { light, dark };
}

function tokenValue(name, defaults) {
  const dark = present(pick(name, 'dark', defaults));
  const light = present(pick(name, 'light', defaults));
  return same(dark, light) ? dark : { light, dark };
}

function pick(name, mode, defaults) {
  if (Object.hasOwn(defaults.touch ?? {}, name)) return defaults.touch[name];
  if (Object.hasOwn(defaults[mode] ?? {}, name)) return defaults[mode][name];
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

function same(left, right) {
  return Object.is(left, right);
}

function numericTokens(defaults, mode) {
  const names = new Set([
    ...Object.keys(defaults.dark ?? {}),
    ...Object.keys(defaults.light ?? {}),
    ...Object.keys(defaults.touch ?? {}),
  ]);
  const tokens = {};
  for (const name of names) {
    const value = present(pick(name, mode, defaults));
    if (typeof value === 'number') tokens[name] = value;
  }
  return tokens;
}
