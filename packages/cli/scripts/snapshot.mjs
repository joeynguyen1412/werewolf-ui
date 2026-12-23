import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SNAPSHOT_TAG = 'cli-snapshots';
export const KEEP_TARBALLS = 50;

const BASE_VERSION = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const SHA = /^[0-9a-f]{7,40}$/i;
const SNAPSHOT_TARBALL = /^werewolf-ui-.+-dev\.[0-9a-f]{7}\.tgz$/;
const CLI_PACKAGE_JSON = fileURLToPath(new URL('../package.json', import.meta.url));

/**
 * Produces a valid semver prerelease tied to a git commit so each snapshot tarball gets an immutable filename.
 */
export function snapshotVersion(baseVersion, sha) {
  if (typeof baseVersion !== 'string' || !BASE_VERSION.test(baseVersion)) {
    throw new Error(`Invalid base version: ${baseVersion}`);
  }
  if (typeof sha !== 'string' || !SHA.test(sha)) {
    throw new Error(`Invalid commit SHA: ${sha}`);
  }
  const short = sha.slice(0, 7).toLowerCase();
  // Semver allows only one hyphen before the prerelease section, so existing prereleases use a dot separator.
  const separator = baseVersion.includes('-') ? '.' : '-';
  return `${baseVersion}${separator}dev.${short}`;
}

export function tarballName(version) {
  return `werewolf-ui-${version}.tgz`;
}

export function buildMetadata({ repo, tag = SNAPSHOT_TAG, version, sha, integrity, publishedAt = new Date().toISOString() }) {
  if (!repo || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) {
    throw new Error(`Invalid repository slug: ${repo}`);
  }
  if (!version || !SHA.test(sha ?? '')) {
    throw new Error('Snapshot metadata requires version and commit sha.');
  }
  if (!integrity || !integrity.startsWith('sha512-')) {
    throw new Error(`Invalid tarball integrity: ${integrity}`);
  }
  const asset = tarballName(version);
  return {
    version,
    sha: sha.toLowerCase(),
    tag,
    asset,
    url: `https://github.com/${repo}/releases/download/${tag}/${asset}`,
    integrity,
    publishedAt,
  };
}

/**
 * Picks snapshot tarballs older than the retention window so the single rolling release never nears GitHub's 1,000-asset cap.
 */
export function staleAssets(assets, { keep = KEEP_TARBALLS, preserve = new Set() } = {}) {
  const tarballs = assets
    .filter(asset => typeof asset?.name === 'string' && SNAPSHOT_TARBALL.test(asset.name))
    .map(asset => ({
      name: asset.name,
      time: Date.parse(asset.createdAt ?? asset.created_at ?? '') || 0,
    }))
    .sort((left, right) => right.time - left.time || right.name.localeCompare(left.name));
  const kept = new Set(tarballs.slice(0, keep).map(asset => asset.name));
  for (const name of preserve) kept.add(name);
  return tarballs.filter(asset => !kept.has(asset.name)).map(asset => asset.name);
}

function flagValue(argv, name) {
  const index = argv.indexOf(name);
  if (index < 0 || index + 1 >= argv.length) return null;
  return argv[index + 1];
}

async function readStdin() {
  let text = '';
  for await (const chunk of process.stdin) text += chunk;
  return text;
}

async function main(argv) {
  const setSha = flagValue(argv, '--set-version');
  if (setSha !== null) {
    const pkgPath = flagValue(argv, '--package') ?? CLI_PACKAGE_JSON;
    const pkg = JSON.parse(await fs.readFile(pkgPath, 'utf8'));
    const next = snapshotVersion(pkg.version, setSha);
    pkg.version = next;
    await fs.writeFile(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);
    process.stdout.write(`${next}\n`);
    return;
  }

  if (argv.includes('--write-meta')) {
    const out = flagValue(argv, '--out');
    if (!out) throw new Error('--write-meta requires --out <path>.');
    const meta = buildMetadata({
      repo: flagValue(argv, '--repo'),
      tag: flagValue(argv, '--tag') ?? SNAPSHOT_TAG,
      version: flagValue(argv, '--version'),
      sha: flagValue(argv, '--sha'),
      integrity: flagValue(argv, '--integrity'),
    });
    await fs.mkdir(path.dirname(out), { recursive: true });
    await fs.writeFile(out, `${JSON.stringify(meta, null, 2)}\n`);
    return;
  }

  if (argv.includes('--stale-assets')) {
    const keepRaw = flagValue(argv, '--keep');
    const keep = keepRaw === null ? KEEP_TARBALLS : Number.parseInt(keepRaw, 10);
    if (!Number.isInteger(keep) || keep < 1) throw new Error(`Invalid --keep value: ${keepRaw}`);
    const preserve = new Set();
    const preserved = flagValue(argv, '--preserve');
    if (preserved) preserve.add(preserved);
    const parsed = JSON.parse((await readStdin()) || '{}');
    const assets = Array.isArray(parsed) ? parsed : (parsed.assets ?? []);
    const stale = staleAssets(assets, { keep, preserve });
    if (stale.length) process.stdout.write(`${stale.join('\n')}\n`);
    return;
  }

  throw new Error('Specify --set-version <sha>, --write-meta, or --stale-assets.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(error => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
