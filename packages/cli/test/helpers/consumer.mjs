import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export async function consumer(t, { framework = 'vite' } = {}) {
  if (!['next', 'vite', 'react'].includes(framework)) throw new Error('Unsupported fixture framework.');
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf consumer ')));
  const cleanup = () => fs.rm(root, { recursive: true, force: true });
  t.after(cleanup);
  const write = async (relativePath, contents) => {
    const file = path.join(root, relativePath);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, typeof contents === 'string' ? contents : JSON.stringify(contents, null, 2) + '\n');
  };
  await write('package.json', {
    name: 'consumer-fixture', private: true, type: 'module',
    dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0', tailwindcss: '^4.0.0',
      ...(framework === 'next' ? { next: '^15.0.0' } : {}) },
    devDependencies: framework === 'vite' ? { vite: '^6.0.0' } : {},
  });
  await write('package-lock.json', { lockfileVersion: 3 });
  await write(framework === 'next' ? 'app/globals.css' : 'src/index.css', '@import "tailwindcss";\n');
  await write('tsconfig.json', { compilerOptions: { baseUrl: '.', paths: { '@/*': ['./src/*'] } } });
  return { root, read: relativePath => fs.readFile(path.join(root, relativePath), 'utf8'), write, cleanup };
}
