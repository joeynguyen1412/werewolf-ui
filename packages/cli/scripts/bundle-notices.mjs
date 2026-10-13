import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MODULES = fileURLToPath(new URL('../../../node_modules/', import.meta.url));
const REVIEWED_LICENSES = new Set(['MIT', 'Apache-2.0', 'BSD-3-Clause', 'ISC', '0BSD', 'BlueOak-1.0.0']);
const MIRRORS = {
  '@bundled-es-modules/deepmerge': 'deepmerge',
  '@bundled-es-modules/glob': 'glob',
  '@bundled-es-modules/memfs': 'memfs',
  'path-unified': 'path',
};

async function packageRoot(input) {
  let directory = path.dirname(path.resolve(input));
  while (directory !== path.dirname(directory)) {
    try {
      const metadata = JSON.parse(await fs.readFile(path.join(directory, 'package.json'), 'utf8'));
      if (metadata.name) return { directory, metadata };
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    directory = path.dirname(directory);
  }
  throw new Error(`Cannot find package metadata for bundled input: ${input}`);
}

async function licenseDocuments(directory) {
  const names = (await fs.readdir(directory)).filter(name => /^(?:license|notice|copying|copyrightnotice|third-party-notices|thirdpartynoticetext)(?:[._-]|$)/i.test(name)).sort();
  return Promise.all(names.map(async name => `${name}\n${await fs.readFile(path.join(directory, name), 'utf8')}`));
}

export function mitLicenseTemplate(source) {
  const normalized = source.replaceAll('\r\n', '\n');
  const match = /Bundled dependency notice: culori\n\n([\s\S]+?)(?=Bundled dependency notice: culori:)/.exec(normalized);
  if (!match) throw new Error('Missing bundled MIT license template in CLI LICENSE.');
  return match[1].replace('Copyright (c) 2018 Dan Burzo\n\n', '');
}

/** Include upstream notices for bundles whose internal modules are hidden from the bundler manifest. */
export async function bundleNotices(metafile) {
  const packages = new Map();
  for (const input of Object.keys(metafile.inputs)) {
    if (!input.includes('node_modules/')) continue;
    const source = await packageRoot(input);
    packages.set(source.metadata.name, source);
    const contents = await fs.readFile(path.resolve(input), 'utf8');
    for (const [, name] of contents.matchAll(/^\/\/ node_modules\/((?:@[^/]+\/)?[^/]+)\//gm)) {
      const directory = path.join(MODULES, name);
      const metadata = JSON.parse(await fs.readFile(path.join(directory, 'package.json'), 'utf8'));
      // The installed package supplies license text; the enclosing bundle identifies the code version.
      if (!packages.has(name)) packages.set(name, { directory, metadata, embedded: true });
    }
  }
  const mit = mitLicenseTemplate(await fs.readFile(new URL('../LICENSE', import.meta.url), 'utf8'));
  const notices = [];
  for (const [name, { directory, metadata, embedded }] of [...packages].sort(([a], [b]) => a.localeCompare(b))) {
    if (!REVIEWED_LICENSES.has(metadata.license)) throw new Error(`Unreviewed bundled license: ${name} (${metadata.license}).`);
    let documents = await licenseDocuments(directory);
    if (documents.length === 0 && Object.hasOwn(MIRRORS, name)) {
      documents = await licenseDocuments(path.join(MODULES, MIRRORS[name]));
      const author = typeof metadata.author === 'string' ? metadata.author : metadata.author?.name;
      if (metadata.license === 'MIT') documents.unshift(`Declared MIT license. Package author: ${author}.\n\n${mit}`);
    }
    if (documents.length === 0 && name === 'change-case' && metadata.version === '5.4.4') {
      documents = [await fs.readFile(new URL('../licenses/change-case.txt', import.meta.url), 'utf8')];
    }
    if (documents.length === 0 && name === 'stream' && metadata.version === '0.0.3') {
      const source = await fs.readFile(path.join(directory, 'index.js'), 'utf8');
      documents = [source.split('\n\n')[0].replace(/^\/\/ ?/gm, '')];
    }
    if (documents.length === 0) throw new Error(`Missing bundled license notice: ${name}.`);
    const label = embedded ? `${name} (embedded dependency; license text from installed ${metadata.version})` : `${name}@${metadata.version}`;
    notices.push(`${label}\nLicense: ${metadata.license}\n\n${documents.join('\n\n')}`);
  }
  return notices.join('\n\n========================================\n\n') + '\n';
}
