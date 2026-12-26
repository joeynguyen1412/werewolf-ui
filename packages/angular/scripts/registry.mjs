#!/usr/bin/env node
// Writes registry/werewolf/angular/registry.json from the Angular component files, and parts.json beside it: the parts
// each file ships and their selectors, which the docs read to print Angular code. Usage: node scripts/registry.mjs [--check]
// Each file under registry/werewolf/angular/ui is one item. Its registry dependencies and npm dependencies come from its
// imports; its title, description and categories from the React item of the same name.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const ANGULAR = 'registry/werewolf/angular';
const OUT = `${ANGULAR}/registry.json`;
const PARTS = `${ANGULAR}/parts.json`;

// The versions an app gets. The @angular packages and rxjs are the app's own dependencies and are never added.
const PACKAGES = {
  '@floating-ui/dom': '@floating-ui/dom@^1.8.0',
  cn: 'cn@0.4.0',
  '@tabler/icons-angular': '@tabler/icons-angular@^3.62.0',
  'class-variance-authority': 'class-variance-authority@^0.7.1',
  'date-fns': 'date-fns@^4',
  '@tiptap/core': '@tiptap/core@3.32.0',
  '@tiptap/pm': '@tiptap/pm@3.32.0',
  '@tiptap/starter-kit': '@tiptap/starter-kit@3.32.0',
};
const OWN = /^(?:@angular\/|rxjs$)/;
// Framework-free support files React and Angular share, installed under the same names, and the Angular helpers parts
// share.
const LIB_ITEMS = {
  utils: {
    title: 'cn',
    description: 'Class joining and Tailwind conflict resolution, configured with every class Werewolf generates from its tokens, and the shared class constants of the raised field box (field-surface). And agent-control: what components use to register with an AgentBridge, on agent-core, the framework-free part React and Angular share; without a bridge on the page they register nothing.',
    dependencies: ['cn@0.4.0'],
    files: ['registry/werewolf/lib/utils.ts', 'registry/werewolf/lib/field-surface.ts', 'registry/werewolf/lib/agent-core.ts', `${ANGULAR}/lib/agent-control.ts`],
  },
  // Added by the app, not by a component, so it is listed whether or not a component imports it.
  'agent-bridge': { from: 'agent-bridge', always: true },
  collection: { title: 'Collection', description: 'The items of an Angular group in the order they stand on the page, also when an app component wraps them.' },
  'composite-focus': { title: 'Composite focus', description: 'useCompositeFocus for Angular: one Tab stop for a row or list of controls, and arrow keys between them.' },
  content: { title: 'Content', description: 'For Angular parts that take text or a template: what tells the two apart, and what draws an element only when something was put inside it.' },
  form: { title: 'Form part', description: 'What every Angular form control here takes (name, disabled, required, invalid, touched), so it works with signal forms, reactive forms and ngModel, and its form reset.' },
  icon: { title: 'Icon', description: 'svg[wwIcon] for Angular: draws a Tabler icon in the svg it is on.' },
  id: { title: 'Id', description: 'useId for Angular: an id to point an ARIA attribute or a label at.' },
  indicator: { title: 'Indicator', description: 'useIndicatorBox for Angular: where the selected item is, so a highlight can slide to it.' },
  'mark-swap': { title: 'Mark swap', description: 'wwMarkSwap for Angular: crossfades between the marks of a status, such as copy and copied.' },
  overlay: { title: 'Overlay', description: 'What Angular overlays are built on: a portal, placement next to an anchor, focus, dismissal, and the page behind a modal layer.' },
  part: { title: 'Part', description: 'The base of Angular parts: classes merged over the defaults, and attributes passed on to the element inside.' },
  presence: { title: 'Presence', description: 'useInitial and usePresence for Angular: tells what was already on at the first render, so its entrance does not play, and keeps a part mounted while its exit animation runs.' },
  reveal: { title: 'Reveal', description: 'ww-reveal for Angular: content that opens and closes by height, and stays on the page until it has closed.' },
  'roving-focus': { title: 'Roving focus', description: 'One Tab stop for a set of Angular options (tabs, radios, toggles), and arrow keys between them.' },
  typeahead: { title: 'Typeahead', description: 'useTypeahead for Angular: finds an item of a menu or a list by the first letters of its words.' },
};

const read = (root, file) => fs.readFileSync(path.join(root, file), 'utf8');
const imports = (source) => [...source.matchAll(/^(?:import|export)\b[^;"']*?\bfrom\s+["']([^"']+)["']/gm)].map((m) => m[1]);

function packageOf(specifier) {
  if (specifier.startsWith('.') || specifier.startsWith('@/') || OWN.test(specifier)) return null;
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}

/** What a file needs from the rest of the registry, from npm, and as files of its own. */
function needs(root, file, { react, twin, sharedLibs, libNames }) {
  const registryDependencies = new Set();
  const dependencies = new Set();
  const libFiles = new Set();
  for (const specifier of imports(read(root, file))) {
    const ui = /^@\/registry\/werewolf\/angular\/ui\/([a-z0-9-]+)$/.exec(specifier);
    const lib = /^@\/registry\/werewolf\/angular\/lib\/([a-z0-9-]+)$/.exec(specifier);
    // A lib folder (angular/lib/chart) belongs to the one component that draws with it, as React's lib/chart does.
    const libFolder = /^@\/registry\/werewolf\/angular\/lib\/([a-z0-9-]+)\/[a-z0-9-]+$/.exec(specifier);
    const shared = specifier.startsWith('@/registry/werewolf/lib/') ? `${specifier.slice(2)}.ts` : null;
    const pkg = packageOf(specifier);
    if (ui) registryDependencies.add(`@werewolf/${ui[1]}`);
    else if (LIB_ITEMS.utils.files.includes(lib ? `${ANGULAR}/lib/${lib[1]}.ts` : shared)) registryDependencies.add('@werewolf/utils');
    else if (lib) {
      if (!LIB_ITEMS[lib[1]]) throw new Error(`${file} imports ${specifier}; describe it in LIB_ITEMS in packages/angular/scripts/registry.mjs.`);
      registryDependencies.add(`@werewolf/${lib[1]}`);
      libNames.add(lib[1]);
    } else if (libFolder) {
      for (const entry of fs.readdirSync(path.join(root, ANGULAR, 'lib', libFolder[1])).sort()) libFiles.add(`${ANGULAR}/lib/${libFolder[1]}/${entry}`);
    } else if (shared) {
      // A framework-free React lib item (material) is a lib item of the Angular registry too, under the same name. A data
      // file the React item ships as its own (Logo's brand and flag data) comes with the Angular item too.
      const reactLib = react.items.find((item) => item.type === 'registry:lib' && item.files.some((f) => f.path === shared));
      if (reactLib) {
        registryDependencies.add(`@werewolf/${reactLib.name}`);
        sharedLibs.set(reactLib.name, reactLib);
      } else if (twin?.files.some((f) => f.path === shared)) libFiles.add(shared);
      else throw new Error(`${file} imports ${specifier}, which is not shared with Angular.`);
    } else if (pkg) {
      if (!PACKAGES[pkg]) throw new Error(`${file} imports ${pkg}; add its version to PACKAGES in packages/angular/scripts/registry.mjs.`);
      dependencies.add(PACKAGES[pkg]);
    }
  }
  return { registryDependencies, dependencies, libFiles };
}

const registryFile = (file, type) => {
  const subpath = /^registry\/werewolf\/(?:angular\/)?lib\/(.+\/.+)$/.exec(file);
  return { path: file, type, ...(subpath && { target: `lib/${subpath[1]}` }) };
};

export function buildAngularRegistry(root = ROOT) {
  const react = JSON.parse(read(root, 'registry.json'));
  const reactItems = new Map(react.items.map((item) => [item.name, item]));
  const names = fs.readdirSync(path.join(root, ANGULAR, 'ui')).filter((file) => file.endsWith('.ts')).map((file) => file.slice(0, -3)).sort();
  const libNames = new Set();
  const sharedLibs = new Map();
  const items = names.map((name) => {
    const twin = reactItems.get(name);
    if (!twin || twin.type !== 'registry:ui') throw new Error(`${ANGULAR}/ui/${name}.ts has no React component of the same name.`);
    const file = `${ANGULAR}/ui/${name}.ts`;
    const all = needs(root, file, { react, twin, sharedLibs, libNames });
    // What a lib folder of the component imports, the component needs.
    for (const own of [...all.libFiles].filter((f) => f.startsWith(`${ANGULAR}/lib/`))) {
      const inner = needs(root, own, { react, twin, sharedLibs, libNames });
      for (const key of ['registryDependencies', 'dependencies', 'libFiles']) for (const value of inner[key]) all[key].add(value);
    }
    return {
      name,
      type: 'registry:ui',
      title: twin.title,
      description: twin.description,
      ...(twin.categories && { categories: twin.categories }),
      dependencies: [...all.dependencies].sort(),
      registryDependencies: [...new Set(['@werewolf/utils', '@werewolf/tokens', ...all.registryDependencies])],
      files: [registryFile(file, 'registry:ui'), ...[...all.libFiles].sort().map((f) => registryFile(f, 'registry:lib'))],
    };
  });
  const libs = new Map();
  // A lib item can need another: overlay needs presence.
  const addLib = (name) => {
    if (libs.has(name)) return;
    const item = LIB_ITEMS[name];
    const files = item.files ?? [`${ANGULAR}/lib/${name}.ts`];
    const dependencies = new Set(item.dependencies ?? []);
    const registryDependencies = new Set();
    const found = new Set();
    libs.set(name, null);
    for (const file of files) {
      const inner = needs(root, file, { react, sharedLibs, libNames: found });
      for (const dependency of inner.dependencies) dependencies.add(dependency);
      for (const dependency of inner.registryDependencies) if (dependency !== `@werewolf/${name}`) registryDependencies.add(dependency);
    }
    // An item that mirrors a React lib item takes its title and description.
    const { title, description } = item.from ? reactItems.get(item.from) : item;
    libs.set(name, {
      name,
      type: 'registry:lib',
      title,
      description,
      dependencies: [...dependencies].sort(),
      ...(registryDependencies.size && { registryDependencies: [...registryDependencies].sort() }),
      files: files.map((file) => ({ path: file, type: 'registry:lib' })),
    });
    for (const other of found) addLib(other);
  };
  addLib('utils');
  for (const [name, item] of Object.entries(LIB_ITEMS)) if (item.always) addLib(name);
  for (const name of libNames) addLib(name);
  const shared = [...sharedLibs.values()].map((item) => ({ name: item.name, type: 'registry:lib', title: item.title, description: item.description, dependencies: item.dependencies ?? [], files: item.files }));
  const byName = (a, b) => a.name.localeCompare(b.name);
  return {
    $schema: react.$schema,
    name: 'werewolf-angular',
    homepage: react.homepage,
    items: [libs.get('utils'), ...[...libs.values()].filter((item) => item.name !== 'utils').sort(byName), ...shared.sort(byName), { ...reactItems.get('tokens') }, ...items],
  };
}

/** The parts of each Angular component and the selector each is written with: { "card": { "CardTitle": "[wwCardTitle]" } }. */
export function buildAngularParts(registry, root = ROOT) {
  const decorator = /@(?:Component|Directive)\(\{\s*selector:\s*"([^"]+)"[\s\S]*?\n(?:\}\)\n)?(export )?class (\w+)/g;
  const declared = (file) => [...read(root, file).matchAll(decorator)].flatMap(([, selector, exported, name]) => (exported ? [[name, selector]] : []));
  // ContextMenuItem is DropdownMenuItem under a name and a selector of its own.
  const renamed = (file) =>
    [...read(root, file).matchAll(/^export \{([^}]+)\} from "@\/registry\/werewolf\/angular\/ui\/([a-z0-9-]+)"/gm)].flatMap(([, names, from]) => {
      const parts = new Map(declared(`${ANGULAR}/ui/${from}.ts`));
      return [...names.matchAll(/(\w+) as (\w+)/g)].filter(([, part]) => parts.has(part)).map(([, part, name]) => [name, parts.get(part)]);
    });
  const kebab = (name) => name.replace(/([a-z])(?=[A-Z])/g, '$1-').toLowerCase();
  const own = (name, selector) => {
    const mine = selector.split(', ').filter((one) => one.includes(`[ww${name}]`) || one === `ww-${kebab(name)}`);
    return mine.length ? mine.join(', ') : selector;
  };
  return Object.fromEntries(
    registry.items
      .filter((item) => item.type === 'registry:ui')
      .map(({ name, files: [{ path: file }] }) => [
        name,
        Object.fromEntries([...declared(file), ...renamed(file)].map(([part, selector]) => [part, own(part, selector)]).sort(([a], [b]) => a.localeCompare(b))),
      ]),
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const registry = buildAngularRegistry();
  const outputs = [
    [OUT, JSON.stringify(registry, null, 2) + '\n'],
    [PARTS, JSON.stringify(buildAngularParts(registry), null, 2) + '\n'],
  ];
  if (process.argv.includes('--check')) {
    const stale = outputs.filter(([out, next]) => {
      const file = path.join(ROOT, out);
      return (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '') !== next;
    });
    for (const [out] of stale) console.error(`${out} is out of date. Run npm run registry -w @werewolf-ui/angular and commit it.`);
    if (stale.length) process.exit(1);
  } else {
    for (const [out, next] of outputs) {
      fs.writeFileSync(path.join(ROOT, out), next);
      console.log(`Wrote ${out}`);
    }
  }
}
