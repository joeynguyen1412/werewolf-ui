import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export async function consumer(t, { framework = 'vite' } = {}) {
  if (!['next', 'vite', 'react', 'vue', 'nuxt'].includes(framework)) throw new Error('Unsupported fixture framework.');
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf consumer ')));
  const cleanup = () => fs.rm(root, { recursive: true, force: true });
  t.after(cleanup);
  const write = async (relativePath, contents) => {
    const file = path.join(root, relativePath);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, typeof contents === 'string' ? contents : JSON.stringify(contents, null, 2) + '\n');
  };
  const vue = framework === 'vue' || framework === 'nuxt';
  await write('package.json', {
    name: 'consumer-fixture', private: true, type: 'module',
    dependencies: vue
      ? { vue: '^3.5.0', tailwindcss: '^4.0.0', ...(framework === 'nuxt' ? { nuxt: '^4.0.0' } : {}) }
      : { react: '^19.0.0', 'react-dom': '^19.0.0', tailwindcss: '^4.0.0', ...(framework === 'next' ? { next: '^15.0.0' } : {}) },
    devDependencies: framework === 'vite' || framework === 'vue' ? { vite: '^6.0.0' } : {},
  });
  await write('package-lock.json', { lockfileVersion: 3 });
  const css = { next: 'app/globals.css', nuxt: 'app/assets/css/main.css', vue: 'src/style.css' }[framework] ?? 'src/index.css';
  await write(css, '@import "tailwindcss";\n');
  await write('tsconfig.json', { compilerOptions: { baseUrl: '.', paths: { '@/*': [framework === 'nuxt' ? './app/*' : './src/*'] } } });
  return { root, read: relativePath => fs.readFile(path.join(root, relativePath), 'utf8'), write, cleanup };
}
