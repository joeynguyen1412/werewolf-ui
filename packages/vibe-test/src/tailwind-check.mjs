// Asks the real Tailwind compiler whether a class produces CSS against a theme file, the same check
// apps/docs/test/registry-classes.test.ts runs on components. One compiler per theme: build() is incremental,
// so a class is valid when it grows the output. Results are cached; call sequentially.
import { compile } from '@tailwindcss/node';

export async function classChecker(themeCssPath, { base = import.meta.dirname } = {}) {
  const compiler = await compile(`@import "tailwindcss";\n@import "${themeCssPath}";`, { base, onDependency() {} });
  let length = compiler.build([]).length;
  const seen = new Map();
  return (cls) => {
    if (seen.has(cls)) return seen.get(cls);
    const n = compiler.build([cls]).length;
    const ok = n > length;
    length = Math.max(length, n);
    seen.set(cls, ok);
    return ok;
  };
}
