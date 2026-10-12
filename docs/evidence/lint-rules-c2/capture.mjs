import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { createCore } from '../../../packages/core/src/index.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
async function sources(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map(async entry => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) return sources(file);
    if (!/\.(?:[cm]?jsx?|tsx?|css)$/.test(file)) return [];
    return [{ path: path.relative(root, file).split(path.sep).join('/'), content: await fs.readFile(file, 'utf8') }];
  }))).flat();
}
const core = await createCore({ dataUrl: new URL('../../../packages/core/data/manifest.json', import.meta.url) });
const files = (await Promise.all(['registry', 'apps/docs/app', 'apps/docs/lib', 'apps/docs/components'].map(directory => sources(path.join(root, directory))))).flat();
const result = await core.lint({ files });
assert.deepEqual(result, await core.lint({ files: [...files].reverse() }));
const sourceByPath = new Map(files.map(file => [file.path, file.content]));
const counts = Object.fromEntries([...new Set(result.diagnostics.map(d => d.code))].sort().map(code => [code, result.diagnostics.filter(d => d.code === code).length]));
const errors = result.diagnostics.filter(d => d.severity === 'error').map(d => ({ ...d, substring: sourceByPath.get(d.file).slice(d.offsets.start, d.offsets.end) }));
assert.equal(errors.filter(d => d.file.startsWith('registry/')).length, 0);
assert.deepEqual(errors.map(d => [d.file, d.code, d.substring]), [['apps/docs/app/[lang]/(docs)/components/component-doc.tsx', 'WW_SPACING', 'pr-28']]);
const report = { schemaVersion: result.schemaVersion, dataVersion: result.dataVersion, checkedFiles: result.checkedFiles, coverage: result.coverage,
  diagnosticCounts: counts, deterministic: true, diagnosticsSha256: createHash('sha256').update(JSON.stringify(result.diagnostics)).digest('hex'), errors };
await fs.writeFile(new URL('corpus.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
const fixture = { path: 'src/fixture.tsx', content: 'const emoji = "🐺";\r\nexport const App = () => <><div className="p-[16px] text-text-primry" /><button className="bg-danger text-icon-primary" /><p style={{color: "#fff"}} /> <div className={runtimeClasses} /></>;' };
const lint = await core.lint({ files: [fixture] });
await fs.writeFile(new URL('fixture.json', import.meta.url), JSON.stringify({ source: fixture, ...lint, diagnostics: lint.diagnostics.map(d => ({ ...d, substring: fixture.content.slice(d.offsets.start, d.offsets.end) })) }, null, 2) + '\n');
console.log(JSON.stringify({ checkedFiles: files.length, coverage: report.coverage, counts, errors: errors.map(d => [d.file, d.substring]) }, null, 2));
