export const DEPENDENCY_CEILING = Object.freeze({ npm: 7, registry: 10 });

const localName = dependency => dependency.replace(/^@werewolf\//, '');

export function packageName(specifier) {
  const at = specifier.lastIndexOf('@');
  return at > 0 ? specifier.slice(0, at) : specifier;
}

export function dependencyCounts(items) {
  const byName = new Map(items.map(item => [item.name, item]));
  const registryOf = name => {
    const item = byName.get(name);
    if (!item) throw new Error(`Unresolved registry dependency: ${name}`);
    return (item.registryDependencies ?? []).map(localName);
  };
  const closures = new Map();
  function closure(name, active = new Set()) {
    if (closures.has(name)) return closures.get(name);
    if (active.has(name)) throw new Error(`Circular registry dependency: ${name}`);
    active.add(name);
    const names = new Set();
    for (const dependency of registryOf(name)) {
      names.add(dependency);
      for (const nested of closure(dependency, active)) names.add(nested);
    }
    active.delete(name);
    closures.set(name, names);
    return names;
  }
  const packagesOf = name => (byName.get(name).dependencies ?? []).map(packageName);
  return new Map(items.map(({ name }) => {
    const pulled = closure(name);
    const packages = new Set([name, ...pulled].flatMap(packagesOf));
    return [name, {
      npm: { direct: new Set(packagesOf(name)).size, total: packages.size },
      registry: { direct: new Set(registryOf(name)).size, total: pulled.size },
    }];
  }));
}
