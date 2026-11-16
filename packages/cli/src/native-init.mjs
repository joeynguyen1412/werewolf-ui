import fs from 'node:fs/promises';
import path from 'node:path';
import { validateRelativePath } from '../../core/src/path-policy.mjs';
import { readPlanFile, applyWritePlan } from './write-plan.mjs';
import { readManagedFiles, managedConflict, managedLedger } from './managed-files.mjs';
import { readProjectJson, projectError, validateConfig } from './project-config.mjs';
import { seedChoices } from './seed.mjs';
import { colorModeHint, resolveColorMode } from './color-mode.mjs';
import { detectNativeProject } from './native-project.mjs';

const TOKEN_ROOT = 'dev.werewolfui';
const PACKAGE_NAME = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)*$/;
const FONT_FILE = /\.(?:ttf|otf|woff2?|ttc)$/i;
const SKIP_DIRECTORIES = new Set(['node_modules', '.git', 'dist', 'build', '.gradle', 'DerivedData', '.werewolf', '.next']);
const FONT_LICENSE = `SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide development of collaborative font projects, to support the font creation efforts of academic and linguistic communities, and to provide a free and open framework in which fonts may be shared and improved in partnership with others.

The OFL allows the licensed fonts to be used, studied, modified and redistributed freely as long as they are not sold by themselves. The fonts, including any derivative works, can be bundled, embedded, redistributed and/or sold with any software provided that any reserved names are not used by derivative works. The fonts and derivatives, however, cannot be released under any other type of license. The requirement for fonts to remain under this license does not apply to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright Holder(s) under this license and clearly marked as such. This may include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the copyright statement(s).

"Original Version" refers to the collection of Font Software components as distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting, or substituting -- in part or in whole -- any of the components of the Original Version, by changing formats or by porting the Font Software to a new environment.

"Author" refers to any designer, engineer, programmer, technical writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining a copy of the Font Software, to use, study, copy, merge, embed, modify, redistribute, and sell modified and unmodified copies of the Font Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components, in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled, redistributed and/or sold with any software, provided that each copy contains the above copyright notice and this license. These can be included either as stand-alone text files, human-readable headers or in the appropriate machine-readable metadata fields within text or binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font Name(s) unless explicit written permission is granted by the corresponding Copyright Holder. This restriction only applies to the primary font name as presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font Software shall not be used to promote, endorse or advertise any Modified Version, except to acknowledge the contribution(s) of the Copyright Holder(s) and the Author(s) or with their explicit written permission.

5) The Font Software, modified or unmodified, in part or in whole, must be distributed entirely under this license, and must not be distributed under any other license. The requirement for fonts to remain under this license does not apply to any document created using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM OTHER DEALINGS IN THE FONT SOFTWARE.`;

function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

function configBytes(before, next) {
  if (before) {
    const stored = JSON.parse(before.toString('utf8').replace(/^\uFEFF/, ''));
    if (canonical(stored) === canonical(next)) return Buffer.from(before);
  }
  const text = before ? before.toString('utf8') : '';
  const newline = text.includes('\r\n') ? '\r\n' : '\n';
  const body = JSON.stringify(next, null, 2).replaceAll('\n', newline) + newline;
  return Buffer.from((text.startsWith('\uFEFF') ? '\uFEFF' : '') + body);
}

function withPlatform(stored, platform) {
  if (Array.isArray(stored?.platforms)) return stored.platforms.includes(platform) ? stored.platforms : [...stored.platforms, platform];
  const web = stored && (stored.framework || stored.css || stored.output) ? ['web'] : [];
  return [...web, platform];
}

function packageRoot(name) {
  return name.replace(/\.(?:tokens|runtime)$/, '');
}

function androidDirectory(packageName) {
  return `src/main/kotlin/${packageRoot(packageName).split('.').join('/')}`;
}

function rewriteAndroid(content, packageName) {
  const root = packageRoot(packageName);
  if (root === TOKEN_ROOT) return content;
  return content
    .replaceAll(`package ${TOKEN_ROOT}.tokens`, `package ${root}.tokens`)
    .replaceAll(`package ${TOKEN_ROOT}.runtime`, `package ${root}.runtime`)
    .replaceAll(`import ${TOKEN_ROOT}.tokens`, `import ${root}.tokens`)
    .replaceAll(`import ${TOKEN_ROOT}.runtime`, `import ${root}.runtime`);
}

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

function declaredPackages(source) {
  const names = new Set();
  for (const match of stripComments(source).matchAll(/\b(?:namespace|package)\s*(?:=|\()?\s*["']([A-Za-z_][\w.]*)["']/g)) names.add(match[1]);
  return [...names];
}

function onePackage(names, place) {
  const valid = names.filter(name => PACKAGE_NAME.test(name));
  if (valid.length > 1) throw projectError('WW_PROJECT_AMBIGUOUS', `Multiple Android package names in ${place}: ${valid.join(', ')}. Set native.android.package in werewolf.json.`);
  if (names.length && !valid.length) throw projectError('WW_PROJECT_CONFIG', `The Android package in ${place} must be a lowercase name, such as dev.werewolfui.`);
  return valid[0];
}

async function readOptional(root, relativePath) {
  try { return await fs.readFile(path.join(root, relativePath), 'utf8'); }
  catch (cause) {
    if (cause.code === 'ENOENT') return null;
    throw projectError('WW_PROJECT_CONFIG', `Cannot read ${relativePath}: ${cause.message}`, cause);
  }
}

async function detectAndroidPackage(root, marker) {
  const script = marker ? await readOptional(root, marker) : null;
  const fromScript = script ? onePackage(declaredPackages(script), marker) : undefined;
  if (fromScript) return fromScript;
  const manifest = await readOptional(root, 'src/main/AndroidManifest.xml');
  return (manifest && onePackage(declaredPackages(manifest), 'src/main/AndroidManifest.xml')) || TOKEN_ROOT;
}

const ANDROID_LAYERS_HINT = [
  'Android layers (sheets, dialogs and toasts): add implementation("androidx.activity:activity-compose") to the module that holds the Werewolf runtime.',
  'It is Apache-2.0 and only the layer runtime imports it, so the back button closes the open layer before the screen behind it.',
  'Predictive back needs android:enableOnBackInvokedCallback="true" on the application element, which Werewolf never edits.',
  'Layers and the keyboard need the app to draw edge to edge (enableEdgeToEdge) or use windowSoftInputMode="adjustResize".',
].join(' ');

function fontNotice(missing) {
  const names = missing.map(font => font === 'sans' ? 'Geist' : 'JetBrains Mono');
  const found = names.length === 1 ? `${names[0]} was not found` : 'Geist and JetBrains Mono were not found';
  const mono = missing.includes('mono') ? ' Technical text that asks for JetBrains Mono falls back to the system font.' : '';
  return `${found}.${mono} Werewolf uses an installed copy of that font, then the system font. Werewolf does not add font files.

On iOS, add the missing font files to the Xcode target, or to the Swift package resources. On Android, add them under res/font. Each missing font is under the SIL Open Font License, Version 1.1. Keep its copyright notice, and ship this text with the files:

${FONT_LICENSE}`;
}

async function fontsPresent(root) {
  const found = { sans: false, mono: false };
  const pending = [root];
  let seen = 0;
  while (pending.length && seen < 8000 && !(found.sans && found.mono)) {
    const directory = pending.pop();
    let entries;
    try { entries = await fs.readdir(directory, { withFileTypes: true }); }
    catch { continue; }
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      seen += 1;
      if (entry.isDirectory()) {
        if (!SKIP_DIRECTORIES.has(entry.name)) pending.push(path.join(directory, entry.name));
        continue;
      }
      if (!entry.isFile() || !FONT_FILE.test(entry.name)) continue;
      const name = entry.name.toLowerCase();
      if (name.includes('geist')) found.sans = true;
      if (name.includes('jetbrainsmono') || (name.includes('jetbrains') && name.includes('mono'))) found.mono = true;
    }
  }
  return found;
}

function ownedNativePath(directory, platform, filePath) {
  const normalized = validateRelativePath(filePath);
  const root = validateRelativePath(directory);
  const folders = platform === 'ios' ? ['Tokens', 'Runtime'] : ['tokens', 'runtime'];
  const owned = folders.some(folder => {
    const prefix = `${root}/${folder}/`;
    return normalized.startsWith(prefix) && !normalized.slice(prefix.length).includes('/');
  });
  if (!owned) throw projectError('WW_PATH', `Native init only writes token and runtime files under ${root}.`);
  return normalized;
}

async function fileEntry(root, file, after, ownership) {
  return { path: validateRelativePath(file), before: await readPlanFile(root, file), after: Buffer.from(after), ownership };
}

export async function planNativeInit({ cwd, core, platform, colorMode: colorModeFlag, nativeProject, nativeModule }) {
  const detected = await detectNativeProject({ cwd, platform, project: nativeProject, module: nativeModule });
  const { root } = detected;
  const before = await readPlanFile(root, 'werewolf.json');
  const stored = await readProjectJson(root, 'werewolf.json', { optional: true });
  const packageName = platform === 'android'
    ? stored?.native?.android?.package ?? await detectAndroidPackage(root, detected.marker)
    : undefined;
  const directory = platform === 'ios'
    ? stored?.native?.ios?.directory ?? 'Sources/Generated'
    : stored?.native?.android?.directory ?? androidDirectory(packageName);
  const native = {
    ...(stored?.native ?? {}),
    ...(platform === 'ios' ? { ios: { directory } } : { android: { directory, package: packageName } }),
  };
  const resolved = await resolveColorMode({ root, css: stored?.css, override: colorModeFlag, stored });
  const conflicts = [];
  if (stored && colorModeFlag !== undefined && Object.hasOwn(stored, 'colorMode') && stored.colorMode !== colorModeFlag) {
    conflicts.push({ path: 'werewolf.json', message: 'Explicit options differ from stored config. Edit werewolf.json to select the desired paths and run init again.' });
  }
  const next = stored
    ? { ...stored, platforms: withPlatform(stored, platform), native }
    : { schemaVersion: 1, platforms: [platform], seed: 'tokens/seed.json', colorMode: resolved.value, native };
  if (stored && (colorModeFlag !== undefined || stored.colorMode !== undefined)) next.colorMode = colorModeFlag !== undefined ? resolved.value : stored.colorMode;
  validateConfig(next, { stored: true });
  const seedPath = validateRelativePath(next.seed ?? 'tokens/seed.json');
  const seedBefore = await readPlanFile(root, seedPath);
  const seedAfter = seedBefore ?? Buffer.from(JSON.stringify(core.getInitAssets().seed, null, 2) + '\n');
  const rendered = await core.renderTokens({ seed: seedChoices(seedAfter), platforms: [platform], colorMode: next.colorMode ?? resolved.value });
  const folders = platform === 'ios' ? { tokens: 'Tokens', runtime: 'Runtime' } : { tokens: 'tokens', runtime: 'runtime' };
  const rewrite = content => platform === 'android' ? rewriteAndroid(content, packageName) : content;
  const sources = [
    ...rendered.filter(file => file.path.startsWith(`${platform}/`)).map(file => ({ name: path.posix.basename(file.path), folder: folders.tokens, content: rewrite(file.content) })),
    ...core.native.runtime({ platform }).map(file => ({ name: path.posix.basename(file.path), folder: folders.runtime, content: rewrite(file.content) })),
  ].sort((left, right) => `${left.folder}/${left.name}`.localeCompare(`${right.folder}/${right.name}`));
  const generated = [];
  for (const file of sources) {
    const target = ownedNativePath(directory, platform, `${directory}/${file.folder}/${file.name}`);
    generated.push(await fileEntry(root, target, file.content, 'generated'));
  }
  const ledger = await readManagedFiles(root);
  conflicts.push(...generated.flatMap(file => managedConflict(file, ledger.hashes)));
  const files = [
    await fileEntry(root, 'werewolf.json', configBytes(before, next), 'user-managed-block'),
    { path: seedPath, before: seedBefore, after: seedAfter, ownership: 'user-managed-block' },
    ...generated,
    managedLedger(ledger, generated),
  ];
  const hints = [colorModeHint(resolved)];
  if (platform === 'android') hints.push(ANDROID_LAYERS_HINT);
  const fonts = await fontsPresent(root);
  const missing = ['sans', 'mono'].filter(font => !fonts[font]);
  if (missing.length) hints.push(fontNotice(missing));
  return { project: { root }, files, conflicts, hints, colorMode: resolved };
}

export async function initNative({ cwd, core, overwrite = [], platform, colorMode, nativeProject, nativeModule }) {
  const plan = await planNativeInit({ cwd, core, platform, colorMode, nativeProject, nativeModule });
  const result = await applyWritePlan({ project: plan.project, plan, overwrite });
  const files = plan.files.map(file => ({ path: file.path, platform,
    action: file.before === null ? 'created' : file.before.equals(file.after) ? 'unchanged' : 'updated' }));
  return { ...result, files, conflicts: [], hints: plan.hints, colorMode: plan.colorMode };
}
