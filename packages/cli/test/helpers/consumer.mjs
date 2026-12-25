import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export async function consumer(t, { framework = 'vite', kit = 2 } = {}) {
  if (!['next', 'vite', 'react', 'vue', 'nuxt', 'svelte', 'sveltekit', 'angular'].includes(framework)) throw new Error('Unsupported fixture framework.');
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf consumer ')));
  const cleanup = () => fs.rm(root, { recursive: true, force: true });
  t.after(cleanup);
  const write = async (relativePath, contents) => {
    const file = path.join(root, relativePath);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, typeof contents === 'string' ? contents : JSON.stringify(contents, null, 2) + '\n');
  };
  const vue = framework === 'vue' || framework === 'nuxt';
  const svelte = framework === 'svelte' || framework === 'sveltekit';
  await write('package.json', {
    name: 'consumer-fixture', private: true, type: 'module',
    ...(framework === 'sveltekit' && kit === 3 ? { imports: { '#lib': './src/lib/index.js', '#lib/*': './src/lib/*' } } : {}),
    dependencies: vue
      ? { vue: '^3.5.0', tailwindcss: '^4.0.0', ...(framework === 'nuxt' ? { nuxt: '^4.0.0' } : {}) }
      : svelte ? { tailwindcss: '^4.0.0' }
      : framework === 'angular' ? { '@angular/core': '^22.0.0', rxjs: '~7.8.0', tailwindcss: '^4.0.0' }
      : { react: '^19.0.0', 'react-dom': '^19.0.0', tailwindcss: '^4.0.0', ...(framework === 'next' ? { next: '^15.0.0' } : {}) },
    devDependencies: svelte
      ? { svelte: '^5.0.0', vite: '^6.0.0', ...(framework === 'sveltekit' ? { '@sveltejs/kit': `^${kit}.0.0` } : {}) }
      : framework === 'vite' || framework === 'vue' ? { vite: '^6.0.0' } : {},
  });
  await write('package-lock.json', { lockfileVersion: 3 });
  const css = { next: 'app/globals.css', nuxt: 'app/assets/css/main.css', vue: 'src/style.css', svelte: 'src/app.css', sveltekit: 'src/app.css', angular: 'src/styles.css' }[framework] ?? 'src/index.css';
  await write(css, '@import "tailwindcss";\n');
  if (framework === 'sveltekit' && kit === 3) {
    // SvelteKit 3 maps #lib in package.json, and svelte-kit sync writes its tsconfig into node_modules/$app.
    await write('tsconfig.json', { extends: '$app/tsconfig', compilerOptions: { strict: true } });
    await write('node_modules/$app/tsconfig.json', { compilerOptions: { paths: {} } });
  } else if (framework === 'sveltekit') {
    // SvelteKit's tsconfig extends the one svelte-kit sync writes, which maps $lib to src/lib.
    await write('tsconfig.json', { extends: './.svelte-kit/tsconfig.json' });
    await write('.svelte-kit/tsconfig.json', { compilerOptions: { paths: { $lib: ['../src/lib'], '$lib/*': ['../src/lib/*'] } } });
  } else {
    await write('tsconfig.json', { compilerOptions: { baseUrl: '.', paths: { '@/*': [framework === 'nuxt' ? './app/*' : './src/*'] } } });
  }
  return { root, read: relativePath => fs.readFile(path.join(root, relativePath), 'utf8'), write, cleanup };
}
