#!/usr/bin/env node
// Writes registry/werewolf/svelte/registry.json from the Svelte component folders, and parts.json beside it: the parts
// each folder ships, which the docs read to print Svelte code. Usage: node scripts/registry.mjs [--check]
// Each folder under registry/werewolf/svelte/ui is one item with every file in it. Its registry dependencies and npm
// dependencies come from its imports; its title, description and categories from the React item of the same name.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const SVELTE = 'registry/werewolf/svelte';
const OUT = `${SVELTE}/registry.json`;
const PARTS = `${SVELTE}/parts.json`;

// The versions an app gets. svelte itself is the app's own dependency and is never added.
const PACKAGES = {
  'bits-ui': 'bits-ui@^2.24.3',
  '@tabler/icons-svelte-runes': '@tabler/icons-svelte-runes@^3.61.0',
  'class-variance-authority': 'class-variance-authority@^0.7.1',
  'date-fns': 'date-fns@^4',
  '@tiptap/core': '@tiptap/core@3.32.0',
  '@tiptap/pm': '@tiptap/pm@3.32.0',
  '@tiptap/starter-kit': '@tiptap/starter-kit@3.32.0',
};
// Framework-free support files React and Svelte share, installed under the same names, and the Svelte helpers parts
// share. A lib file in a .svelte.ts module (runes) is imported without its .ts, as Svelte resolves it.
const LIB_ITEMS = {
  utils: {
    title: 'cn',
    description: 'Class joining and Tailwind conflict resolution, configured with every class Werewolf generates from its tokens, and the shared class constants of the raised field box (field-surface). And agent-control: what components use to register with an AgentBridge, on agent-core, the framework-free part React and Svelte share; without a bridge on the page they register nothing.',
    dependencies: ['cn@0.4.0'],
    files: ['registry/werewolf/lib/utils.ts', 'registry/werewolf/lib/field-surface.ts', 'registry/werewolf/lib/agent-core.ts', `${SVELTE}/lib/agent-control.ts`],
  },
  // Added by the app, not by a component, so it is listed whether or not a component imports it.
  'agent-bridge': { from: 'agent-bridge', dependencies: [], files: [`${SVELTE}/lib/agent-bridge.svelte`], registryDependencies: ['@werewolf/utils'], always: true },
  'composite-focus': { title: 'Composite focus', description: 'useCompositeFocus for Svelte: one Tab stop for a row of controls, moved through with the arrow keys.', dependencies: [], files: [`${SVELTE}/lib/composite-focus.svelte.ts`], registryDependencies: [] },
  indicator: { title: 'Sliding indicator', description: 'useIndicatorBox and indicatorStyle for Svelte: one mark that slides to the selected tab or item.', dependencies: [], files: [`${SVELTE}/lib/indicator.svelte.ts`], registryDependencies: [] },
  'mark-swap': { title: 'Mark swap', description: 'MarkSwap for Svelte: changes an icon or a line of text in place, the old mark fading out as the new one fades in.', dependencies: [], files: [`${SVELTE}/lib/mark-swap.svelte`], registryDependencies: ['@werewolf/utils'] },
  'ordered-parts': { title: 'Ordered parts', description: 'orderedParts for Svelte: lists what the parts inside a component describe, in the order they stand in the page.', dependencies: [], files: [`${SVELTE}/lib/ordered-parts.svelte.ts`], registryDependencies: [] },
  presence: { title: 'Presence', description: 'useInitial and usePresence for Svelte: tells what was already on at the first render, so its entrance does not play, and keeps a part mounted while its exit animation runs.', dependencies: [], files: [`${SVELTE}/lib/presence.svelte.ts`], registryDependencies: [] },
  props: { title: 'Props', description: 'omitProps for Svelte: passes on a primitive\'s props without the attributes the part leaves out.', dependencies: [], files: [`${SVELTE}/lib/props.ts`], registryDependencies: [] },
  reveal: { title: 'Reveal', description: 'Reveal for Svelte: a row or a bar opens its own space and gives it back.', dependencies: [], files: [`${SVELTE}/lib/reveal.svelte`], registryDependencies: ['@werewolf/utils', '@werewolf/presence'] },
  'roving-focus': { title: 'Roving focus', description: 'rovingKeydown for Svelte: moves focus between the items of a group with the arrow keys, Home and End.', dependencies: [], files: [`${SVELTE}/lib/roving-focus.ts`], registryDependencies: [] },
};

const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const imports = (source) => [...source.matchAll(/\bfrom\s+["']([^"']+)["']/g)].map((m) => m[1]);

function registryFile(file, type) {
  const subpath = /^registry\/werewolf\/(?:svelte\/)?(ui|lib)\/(.+\/.+)$/.exec(file);
  return {
    path: file,
    type,
    ...(subpath && { target: `${subpath[1] === 'ui' ? 'components/ui' : 'lib'}/${subpath[2]}` }),
  };
}

function packageOf(specifier) {
  if (specifier.startsWith('.') || specifier.startsWith('@/')) return null;
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}

export function buildSvelteRegistry(root = ROOT) {
  const react = JSON.parse(fs.readFileSync(path.join(root, 'registry.json'), 'utf8'));
  const reactItems = new Map(react.items.map((item) => [item.name, item]));
  const uiRoot = path.join(root, SVELTE, 'ui');
  const names = fs.readdirSync(uiRoot, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
  const libNames = new Set();
  const sharedLibs = new Map();
  const items = names.map((name) => {
    const twin = reactItems.get(name)
    if (!twin || twin.type !== 'registry:ui') throw new Error(`${SVELTE}/ui/${name} has no React component of the same name.`);
    const files = fs.readdirSync(path.join(uiRoot, name)).sort().map((file) => `${SVELTE}/ui/${name}/${file}`);
    const registryDependencies = new Set(['@werewolf/utils', '@werewolf/tokens']);
    const libFiles = new Set();
    const dependencies = new Set();
    for (const file of files) {
      for (const specifier of imports(read(file))) {
        const ui = /^@\/registry\/werewolf\/svelte\/ui\/([a-z0-9-]+)$/.exec(specifier);
        const lib = /^@\/registry\/werewolf\/svelte\/lib\/([a-z0-9-]+)(?:\.svelte)?$/.exec(specifier);
        // A lib folder (svelte/lib/chart) belongs to the one component that draws with it, as React's lib/chart does.
        const libFolder = /^@\/registry\/werewolf\/svelte\/lib\/([a-z0-9-]+)\/[a-z0-9-]+$/.exec(specifier);
        if (ui && ui[1] !== name) registryDependencies.add(`@werewolf/${ui[1]}`);
        else if (lib && LIB_ITEMS.utils.files.some((f) => f.startsWith(`${SVELTE}/lib/${lib[1]}.`))) continue;
        else if (lib) { registryDependencies.add(`@werewolf/${lib[1]}`); libNames.add(lib[1]); }
        else if (libFolder) {
          for (const entry of fs.readdirSync(path.join(root, SVELTE, 'lib', libFolder[1])).sort()) libFiles.add(`${SVELTE}/lib/${libFolder[1]}/${entry}`);
        }
        else if (specifier.startsWith('@/registry/werewolf/lib/') && !LIB_ITEMS.utils.files.includes(`${specifier.slice(2)}.ts`)) {
          // A framework-free data file the React item ships as its own (Logo's brand and flag data) comes with the Svelte item too.
          const shared = `${specifier.slice(2)}.ts`;
          // A framework-free React lib item (material) is a lib item of the Svelte registry too, under the same name.
          const reactLib = react.items.find((item) => item.type === 'registry:lib' && item.files.some((f) => f.path === shared));
          if (reactLib) { registryDependencies.add(`@werewolf/${reactLib.name}`); sharedLibs.set(reactLib.name, reactLib); }
          else if (twin.files.some((f) => f.path === shared)) libFiles.add(shared);
          else throw new Error(`${file} imports ${specifier}, which is not shared with Svelte.`);
        }
        const pkg = packageOf(specifier);
        if (pkg && pkg !== 'svelte') {
          if (!PACKAGES[pkg]) throw new Error(`${file} imports ${pkg}; add its version to PACKAGES in packages/svelte/scripts/registry.mjs.`);
          dependencies.add(PACKAGES[pkg]);
        }
      }
    }
    return {
      name,
      type: 'registry:ui',
      title: twin.title,
      description: twin.description,
      ...(twin.categories && { categories: twin.categories }),
      dependencies: [...dependencies].sort(),
      registryDependencies: [...registryDependencies],
      files: [...files.map((file) => registryFile(file, 'registry:ui')), ...[...libFiles].sort().map((file) => registryFile(file, 'registry:lib'))],
    };
  });
  const libs = Object.entries(LIB_ITEMS)
    .filter(([name, item]) => name === 'utils' || item.always || libNames.has(name))
    .map(([name, item]) => ({
      name,
      type: 'registry:lib',
      // An item that mirrors a React lib item takes its title and description.
      title: item.from ? reactItems.get(item.from).title : item.title,
      description: item.from ? reactItems.get(item.from).description : item.description,
      dependencies: item.dependencies,
      ...(item.registryDependencies && { registryDependencies: item.registryDependencies }),
      files: item.files.map((file) => ({ path: file, type: 'registry:lib' })),
    }));
  for (const [name, item] of [...sharedLibs].sort(([a], [b]) => a.localeCompare(b))) {
    libs.push({ name, type: 'registry:lib', title: item.title, description: item.description, dependencies: item.dependencies ?? [], files: item.files });
  }
  const tokens = reactItems.get('tokens');
  return {
    $schema: react.$schema,
    name: 'werewolf-svelte',
    homepage: react.homepage,
    items: [...libs, { ...tokens }, ...items],
  };
}

/** The parts of each Svelte component, by folder: { "button-group": ["ButtonGroup", "ButtonGroupItem"] }. */
export function buildSvelteParts(registry) {
  return Object.fromEntries(
    registry.items
      .filter((item) => item.type === 'registry:ui')
      .map((item) => [item.name, item.files.map((file) => path.basename(file.path)).filter((file) => file.endsWith('.svelte')).map((file) => file.slice(0, -7)).sort()]),
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const registry = buildSvelteRegistry();
  const outputs = [
    [OUT, JSON.stringify(registry, null, 2) + '\n'],
    [PARTS, JSON.stringify(buildSvelteParts(registry), null, 2) + '\n'],
  ];
  if (process.argv.includes('--check')) {
    const stale = outputs.filter(([out, next]) => {
      const file = path.join(ROOT, out);
      return (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '') !== next;
    });
    for (const [out] of stale) console.error(`${out} is out of date. Run npm run registry -w @werewolf-ui/svelte and commit it.`);
    if (stale.length) process.exit(1);
  } else {
    for (const [out, next] of outputs) {
      fs.writeFileSync(path.join(ROOT, out), next);
      console.log(`Wrote ${out}`);
    }
  }
}
