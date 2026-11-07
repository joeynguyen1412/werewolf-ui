#!/usr/bin/env node
// The site kit (apps/docs/site-kit) as one JSON file, for the Pro zone at /pro: it syncs the kit with the free
// registry and draws the same theme panel and mobile sheet. Written to public/site-kit.json next to r/, served at
// https://www.werewolf-ui.dev/site-kit.json.
//
// Kit files import only each other, react, Tabler icons and the registry (@/registry/werewolf/...). The theme engine
// comes from packages/tokens and the token files, which a project outside this repository does not have, so they ship
// in the kit under tokens/ and the kit's imports of them are rewritten to those copies.
//
// Usage: node scripts/build-site-kit.mjs [--out file] [--root dir] [--print]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const KIT = 'apps/docs/site-kit';
// The engine modules the kit imports; the files they import come along (followed below).
const ENGINE_ENTRIES = ['resolve.mjs', 'radius.mjs'];
const TOKEN_FILES = ['alias.json', 'seed.json'];

// Kit imports that point outside the kit, and where they point inside it.
const REWRITES = [
  ['@werewolf-ui/tokens/resolve', './tokens/resolve.mjs'],
  ['@werewolf-ui/tokens/radius', './tokens/radius.mjs'],
  ['../../../tokens/alias.json', './tokens/alias.json'],
  ['../../../tokens/seed.json', './tokens/seed.json'],
];
const ALLOWED = [/^\.\//, /^react$/, /^@tabler\/icons-react$/, /^@\/registry\/werewolf\//];

const specifiers = (source) => [...source.matchAll(/(?:from\s+|import\s*\()\s*["']([^"']+)["']/g)].map((m) => m[1]);

/** @returns {{ files: { path: string, content: string }[], dependencies: Record<string, string> }} */
export function buildSiteKit({ root = ROOT } = {}) {
  const files = [];
  for (const name of fs.readdirSync(path.join(root, KIT)).sort()) {
    if (!/\.(ts|tsx)$/.test(name)) continue;
    let content = fs.readFileSync(path.join(root, KIT, name), 'utf8');
    for (const [from, to] of REWRITES) content = content.split(`"${from}"`).join(`"${to}"`);
    for (const spec of specifiers(content)) {
      if (!ALLOWED.some((rule) => rule.test(spec))) throw new Error(`${KIT}/${name} imports ${spec}: kit files import only each other, react, Tabler icons and @/registry/werewolf/`);
    }
    files.push({ path: name, content });
  }
  const engine = new Set();
  const visit = (name) => {
    if (engine.has(name)) return;
    engine.add(name);
    const content = fs.readFileSync(path.join(root, 'packages/tokens/src', name), 'utf8');
    files.push({ path: `tokens/${name}`, content });
    for (const spec of specifiers(content)) if (spec.startsWith('./')) visit(spec.slice(2));
  };
  for (const name of ENGINE_ENTRIES) visit(name);
  for (const name of TOKEN_FILES) files.push({ path: `tokens/${name}`, content: fs.readFileSync(path.join(root, 'tokens', name), 'utf8') });
  // Every relative import must land on a file of the kit, or the kit would break where it is synced to.
  const paths = new Set(files.map((file) => file.path));
  for (const file of files) {
    for (const spec of specifiers(file.content)) {
      if (!spec.startsWith('./')) continue;
      const target = path.posix.join(path.posix.dirname(file.path), spec);
      if (![target, `${target}.ts`, `${target}.tsx`].some((candidate) => paths.has(candidate))) throw new Error(`${file.path} imports ${spec}, which is not in the kit`);
    }
  }
  // The engine's own packages, at the versions this repository installs.
  const lock = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
  const { dependencies: wanted = {} } = JSON.parse(fs.readFileSync(path.join(root, 'packages/tokens/package.json'), 'utf8'));
  const used = Object.keys(wanted).filter((name) => files.some((file) => file.path.startsWith('tokens/') && file.content.includes(`'${name}'`)));
  const dependencies = Object.fromEntries(used.map((name) => [name, lock.packages[`node_modules/${name}`].version]));
  return { files, dependencies };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (k) => { const i = process.argv.indexOf(k); return i > -1 ? process.argv[i + 1] : undefined; };
  const kit = buildSiteKit({ root: arg('--root') ? path.resolve(arg('--root')) : ROOT });
  if (process.argv.includes('--print')) process.stdout.write(JSON.stringify(kit));
  else {
    const out = path.resolve(arg('--out') ?? path.join(ROOT, 'apps/docs/public/site-kit.json'));
    fs.writeFileSync(out, JSON.stringify(kit, null, 2) + '\n');
    console.log(`Built the site kit (${kit.files.length} files) to ${path.relative(process.cwd(), out)}`);
  }
}
