import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

// Pro code lives only in the private Pro repository (docs/proposals/pro-repo-split.md). This
// repository and the npm package built from it are MIT, so any Pro file here is a license leak.
// The guard runs on every tracked file and on the packed npm tarball.

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
// The guard's own files carry its name and the markers on purpose.
const SELF = new Set(['packages/cli/scripts/pro-guard.mjs', 'packages/cli/test/pro-guard.test.mjs', '.github/workflows/pro-guard.yml']);

// Every Pro source file carries this SPDX identifier, and Pro items install as @werewolf-pro/<item>
// (decided 2026-10-19). Update both here if either changes.
export const PRO_LICENSE_MARKER = 'LicenseRef-Werewolf-Pro';
export const PRO_NAMESPACE = '@werewolf-pro/';
// A directory or file named pro, pro-*, werewolf-pro or werewolf-pro-*.
const PRO_SEGMENT = /^(werewolf-)?pro([-_.]|$)/i;
// Markdown that describes Pro (proposals, decisions, landing copy) without shipping it.
const DESCRIBES_PRO = /^(docs\/.*|[^/]+)\.mdx?$/i;

export function pathViolations(file) {
  const segment = file.split('/').find(part => PRO_SEGMENT.test(part));
  return segment ? [`${file}: path segment "${segment}" is reserved for Pro`] : [];
}

export function contentViolations(file, text) {
  const hits = [];
  if (text.includes(PRO_LICENSE_MARKER)) hits.push(`${file}: contains the Pro license identifier ${PRO_LICENSE_MARKER}`);
  if (text.includes(PRO_NAMESPACE)) hits.push(`${file}: references the Pro namespace ${PRO_NAMESPACE}`);
  return hits;
}

export function registryViolations(file, registry) {
  const hits = [];
  for (const item of registry.items ?? []) {
    if (item.meta?.pro) hits.push(`${file}: item ${item.name} is marked meta.pro`);
    if (item.license !== undefined && item.license !== 'MIT') hits.push(`${file}: item ${item.name} has license ${item.license}, not MIT`);
  }
  return hits;
}

// The word pro on its own: @werewolf-pro, pro.example.com, /pro/r. Not product or proxy.
const PRO_WORD = /(^|[^a-z])pro([^a-z]|$)/i;

export function configViolations(file, config) {
  return Object.entries(config.registries ?? {})
    .filter(([name, url]) => PRO_WORD.test(name) || PRO_WORD.test(typeof url === 'string' ? url : JSON.stringify(url)))
    .map(([name]) => `${file}: registry ${name} points at Pro`);
}

// Each file has a repository-relative path with forward slashes and an async read that returns its bytes.
export async function scan(files, { describesPro = file => DESCRIBES_PRO.test(file) } = {}) {
  const hits = [];
  for (const { path: file, read } of files) {
    if (SELF.has(file) || describesPro(file)) continue;
    hits.push(...pathViolations(file));
    const bytes = await read();
    if (bytes.includes(0)) continue;
    const text = bytes.toString('utf8');
    hits.push(...contentViolations(file, text));
    const base = path.posix.basename(file);
    if (base === 'registry.json' || base === 'manifest.json') hits.push(...registryViolations(file, JSON.parse(text)));
    if (base === 'components.json') hits.push(...configViolations(file, JSON.parse(text)));
  }
  return hits;
}

export async function trackedFiles(root = ROOT) {
  const { stdout } = await promisify(execFile)('git', ['ls-files', '-z'], { cwd: root, maxBuffer: 64 * 1024 * 1024 });
  return stdout.split('\0').filter(Boolean)
    .map(file => ({ path: file, read: () => fs.readFile(path.join(root, file)).catch(() => Buffer.alloc(0)) }));
}

export async function directoryFiles(dir, prefix = '') {
  const entries = await fs.readdir(path.join(dir, prefix), { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const file = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...await directoryFiles(dir, file));
    else files.push({ path: file, read: () => fs.readFile(path.join(dir, file)) });
  }
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const hits = await scan(await trackedFiles());
  if (hits.length) {
    console.error(`Pro guard: ${hits.length} violation(s). Pro code belongs in the private Pro repository, never here.`);
    for (const hit of hits) console.error(`  ${hit}`);
    process.exit(1);
  }
  console.log('Pro guard: no Pro files or references in tracked files.');
}
