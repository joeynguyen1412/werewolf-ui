import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const REQUIRED_CASES = ['next/npm', 'vite/npm'];

export async function verifyCandidate({ evidence, version, metadata }) {
  if (version !== metadata.version) throw new Error(`Requested version ${version} does not match package version ${metadata.version}.`);
  const report = JSON.parse(await fs.readFile(path.join(evidence, 'report.json'), 'utf8'));
  if (report.package?.name !== metadata.name || report.package?.version !== version) {
    throw new Error(`Tested report is for ${report.package?.name}@${report.package?.version}, not ${metadata.name}@${version}.`);
  }
  if (!report.completedAt) throw new Error('The consumer gate did not complete.');
  const failed = (report.cases ?? []).find(entry => entry.status !== 'passed');
  if (failed) throw new Error(`Consumer case ${failed.framework}/${failed.manager} ${failed.status}.`);
  for (const required of REQUIRED_CASES) {
    if (!report.cases?.some(entry => `${entry.framework}/${entry.manager}` === required && entry.status === 'passed')) {
      throw new Error(`Consumer case ${required} has not passed.`);
    }
  }
  const tarball = path.join(evidence, `${metadata.name}-${version}.tgz`);
  const bytes = await fs.readFile(tarball);
  if (createHash('sha256').update(bytes).digest('hex') !== report.package.sha256) {
    throw new Error(`${tarball} does not match the tested sha256.`);
  }
  const integrity = `sha512-${createHash('sha512').update(bytes).digest('base64')}`;
  if (integrity !== report.package.integrity) throw new Error(`${tarball} does not match the tested integrity.`);
  return { tarball, integrity };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { version: { type: 'string' }, evidence: { type: 'string' } } });
  const metadata = JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8'));
  // Defaults to the directory the consumer suite writes for an npm-only run on this host and Node version.
  const evidence = values.evidence ?? fileURLToPath(new URL(`../../../dist/release/${process.platform}-node${process.versions.node}-npm/`, import.meta.url));
  const candidate = await verifyCandidate({ evidence, version: values.version, metadata });
  process.stdout.write(`tarball=${candidate.tarball}\nintegrity=${candidate.integrity}\n`);
}
