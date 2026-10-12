import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import assert from 'node:assert/strict';

const execute = promisify(execFile);
const repo = fileURLToPath(new URL('../../../', import.meta.url));
const root = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-b4-apps-'));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const write = async (app, file, content) => {
  const target = path.join(app, file);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, typeof content === 'string' ? content : JSON.stringify(content, null, 2) + '\n');
};
async function run(cwd, args) {
  try { return await execute(npm, args, { cwd, timeout: 180000, maxBuffer: 5 * 1024 * 1024 }); }
  catch (cause) {
    await fs.writeFile(path.join(root, 'failure.log'), `${cause.message}\n${cause.stdout}\n${cause.stderr}`);
    throw cause;
  }
}
const [packed] = JSON.parse((await run(repo, ['pack', '--workspace', 'werewolf-ui', '--pack-destination', root, '--ignore-scripts', '--json'])).stdout);
const tarball = path.join(root, packed.filename);
const appSource = `"use client";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
export default function App() {
  return <main className="min-h-screen bg-background-page p-xl font-sans text-text-primary">
    <div className="mx-auto flex max-w-lg flex-col gap-lg">
      <h1 className="text-heading-1">Werewolf installation alpha</h1>
      <p className="text-body text-text-secondary">Packed consumer acceptance</p>
      <Input aria-label="Project name" defaultValue="Consumer project" />
      <Button>Save project</Button>
      <Dialog><DialogTrigger asChild><Button variant="secondary">Open settings</Button></DialogTrigger>
        <DialogContent><DialogHeader><DialogTitle>Project settings</DialogTitle>
          <DialogDescription>These controls use the persisted consumer theme.</DialogDescription></DialogHeader>
          <Input aria-label="Workspace" defaultValue="My workspace" /><Button>Confirm settings</Button>
        </DialogContent>
      </Dialog>
    </div>
  </main>;
}
`;
console.log(JSON.stringify({ root, tarball, node: process.version }));
for (const framework of ['vite', 'next']) {
  const app = path.join(root, framework);
  await fs.mkdir(app);
  await write(app, 'package.json', {
    name: `werewolf-${framework}-acceptance`, private: true, type: 'module',
    scripts: framework === 'next' ? { build: 'next build', start: 'next start' } : { build: 'tsc --noEmit && vite build', start: 'vite preview --host 127.0.0.1' },
    dependencies: { react: '19.3.0', 'react-dom': '19.3.0', tailwindcss: '4.3.3', ...(framework === 'next' ? { next: '16.3.8' } : {}) },
    devDependencies: { typescript: '5.9.3', '@types/react': '19.3.0', '@types/react-dom': '19.3.0', '@types/node': '24.19.1', '@tailwindcss/postcss': '4.3.3', ...(framework === 'vite' ? { vite: '^6.0.0' } : {}) },
  });
  await write(app, 'tsconfig.json', { compilerOptions: { target: 'ES2022', lib: ['DOM', 'DOM.Iterable', 'ES2022'], module: 'ESNext', moduleResolution: 'Bundler', jsx: 'react-jsx', strict: true, skipLibCheck: true, noEmit: true, esModuleInterop: true, resolveJsonModule: true, paths: { '@/*': ['./src/*'] } }, include: ['src'] });
  await write(app, 'postcss.config.mjs', 'export default { plugins: { "@tailwindcss/postcss": {} } };\n');
  await write(app, framework === 'next' ? 'src/app/globals.css' : 'src/index.css', '@import "tailwindcss";\n');
  if (framework === 'next') {
    await write(app, 'src/app/page.tsx', appSource);
    await write(app, 'src/app/layout.tsx', 'import "./globals.css";\nexport default function Layout({children}: {children: React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }\n');
  } else {
    await write(app, 'src/App.tsx', appSource);
    await write(app, 'src/main.tsx', 'import React from "react";\nimport {createRoot} from "react-dom/client";\nimport App from "./App";\nimport "./index.css";\ncreateRoot(document.getElementById("root")!).render(<React.StrictMode><App /></React.StrictMode>);\n');
    await write(app, 'index.html', '<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1"/><title>Werewolf packed acceptance</title></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>\n');
    await write(app, 'vite.config.mjs', 'import {fileURLToPath} from "node:url";\nexport default {resolve:{alias:{"@":fileURLToPath(new URL("./src",import.meta.url))}}};\n');
  }
  await run(app, ['install', tarball, '--engine-strict', '--no-audit', '--no-fund']);
  const command = async args => JSON.parse((await run(app, ['exec', '--no', '--', 'werewolf-ui', ...args, '--yes', '--json'])).stdout);
  assert.equal((await command(['init'])).ok, true);
  assert.equal((await command(['add', 'button', 'input', 'dialog'])).ok, true);
  assert.equal(JSON.parse(await fs.readFile(path.join(app, 'package.json'), 'utf8')).dependencies.cn, '0.4.0');
  assert.deepEqual((await command(['add', 'button', 'input', 'dialog'])).data.changedFiles, []);
  const seedPath = path.join(app, 'tokens/seed.json');
  const seed = JSON.parse(await fs.readFile(seedPath, 'utf8'));
  seed.seed.accent.$description = 'Consumer metadata survives';
  await write(app, 'tokens/seed.json', seed);
  assert.equal((await command(['theme', '--accent', '#7c5cff', '--gray-tint', '0.25', '--radius-base', '6px'])).ok, true);
  assert.equal(JSON.parse(await fs.readFile(seedPath, 'utf8')).seed.accent.$description, 'Consumer metadata survives');
  const cssPath = path.join(app, 'styles/werewolf.css');
  const preservedSeed = await fs.readFile(seedPath, 'utf8');
  const preservedCss = await fs.readFile(cssPath, 'utf8');
  const button = await fs.readFile(path.join(app, 'src/components/ui/button.tsx'), 'utf8') + '\n// Consumer-owned edit\n';
  await write(app, 'src/components/ui/button.tsx', button);
  assert.deepEqual((await command(['init'])).data.changedFiles, []);
  assert.deepEqual((await command(['theme', '--accent', '#7c5cff'])).data.changedFiles, []);
  await assert.rejects(command(['add', 'button', 'input', 'dialog']), cause => {
    assert.equal(JSON.parse(cause.stdout).diagnostics[0].code, 'WW_CONFLICT');
    return true;
  });
  assert.equal((await command(['add', 'input'])).ok, true);
  assert.equal(await fs.readFile(seedPath, 'utf8'), preservedSeed);
  assert.equal(await fs.readFile(cssPath, 'utf8'), preservedCss);
  await fs.appendFile(cssPath, '\n/* Consumer CSS edit */\n');
  for (const args of [['init'], ['theme', '--accent', '#111111']]) {
    await assert.rejects(command(args), cause => {
      assert.equal(JSON.parse(cause.stdout).diagnostics[0].code, 'WW_CONFLICT');
      return true;
    });
  }
  assert.equal((await command(['add', 'input'])).ok, true);
  assert.equal(await fs.readFile(seedPath, 'utf8'), preservedSeed);
  assert.equal(await fs.readFile(cssPath, 'utf8'), preservedCss + '\n/* Consumer CSS edit */\n');
  assert.equal((await command(['theme', '--accent', '#7c5cff', '--overwrite', 'styles/werewolf.css'])).ok, true);
  assert.equal(await fs.readFile(cssPath, 'utf8'), preservedCss);
  assert.equal(await fs.readFile(path.join(app, 'src/components/ui/button.tsx'), 'utf8'), button);
  const built = await run(app, ['run', 'build']);
  await write(root, `${framework}-build.log`, built.stdout + built.stderr);
  console.log(JSON.stringify({ framework, app, build: 'passed', customization: 'passed' }));
}
console.log('Acceptance apps retained for browser inspection. Start each with npm start and an explicit port.');
