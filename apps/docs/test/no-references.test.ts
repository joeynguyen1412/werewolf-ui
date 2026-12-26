import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// Code, docs, specs and tests describe behavior and never name another design system, library,
// product or company as a source. Names are stored as SHA-256 hashes so this file names no one either.
const ROOT = path.resolve(__dirname, '../../..');
const SELF = 'apps/docs/test/no-references.test.ts';
// The only files allowed to name the projects Werewolf builds on: the References page and its test (requested by the
// repository owner, 2026-11-14). The Pro License Agreement is also exempt: it is reviewed legal text, kept word for
// word, and its section 6.4 names the third-party software whose own licenses still apply. The AXIS benchmark under
// axis/ must name the real agents it measures (requested by the repository owner, 2026-12-06). The AXIS article,
// in both languages, is a personal blog post that names the UI libraries its author used before (requested by the
// repository owner, 2026-12-26). Everything else keeps the rule.
const EXEMPT = new Set([
  'apps/docs/lib/docs/references.ts',
  'apps/docs/test/references-page.test.ts',
  'apps/docs/lib/legal/license.en.md',
  'apps/docs/content/blog/axis-benchmark.en.md',
  'apps/docs/content/blog/axis-benchmark.vi.md',
]);
const EXEMPT_DIRS = ['axis/'];
const SKIP = /(^|\/)(package-lock\.json|node_modules\/|dist\/|\.next\/)|\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|pdf)$/;

const sha = (w: string) => createHash('sha256').update(w).digest('hex');

// Compared against each word lowercased.
const BANNED_WORDS = new Set([
  'd276630b7ec4a6c2f54b3d5db1dee7c5b6c6dfd3604466845e66e65d861fb28d',
  'da7f85eaf3d0452479031da124d28778aaf15cc756a6c909d7dc708fade343f0',
  'b7981efc2c57a373f0dd394720f6135e9f1b9c50e6b6a71bc5673744eb62eacd',
  '6fcba5d96a4fadfdd63064cf21da843c31de9a702bbee7fe306d4754fc9dd262',
  'add92b9cde2bdbf3daaf65a0db79e9b1a7fa428b71b4d6ce38c742eb6dca0c1c',
  'e7bbb56d624e2fae2909adc7d6253d5d9747670b604ad21b730d5f53ce01231a',
  'db611f7bfa424254ecda6934c46eb801968c6aa7e165235d6ee0c940469d11be',
  'f6583a1d4b79867c1c6dde4ae62fe2ca9f12f7cd6a3ce18637e72efb3cf03e1f',
  '80d4351d813b4e5d91a7140f25a25cb286837f2fa19c3199c1865b72561bb579',
  '170c47be2c1df87bd16ec2e9af9a3405076d53da3a4c84965193b905d2b6f42f',
]);
// Compared case-sensitively: names that are also common lowercase words.
const BANNED_PROPER = new Set([
  '616cb218a65b982f61fd738e24ebe00d5a2ae039c0d386fed975a51d51b772f8',
  'f223faa96f22916294922b171a2696d868fd1f9129302eb41a45b2a2ea2ebbfd',
]);
const BANNED_PHRASES = [/inspired by/i, /same api as/i, /based on the .+ (library|design system)/i];

// Allowed: scoped package specs (imports, dependencies), "$schema" values, and `npx <cli> add`
// install commands. The Werewolf CLI PR removes the last two.
const ALLOWED: RegExp[] = [
  /@[a-z0-9][\w.-]*\/[a-z0-9][\w.-]*/gi,
  /"\$schema"\s*:\s*"[^"]*"/g,
  /npx\s+\S+\s+add\b/g,
];

export function violations(line: string, words = BANNED_WORDS, proper = BANNED_PROPER): string[] {
  const rest = ALLOWED.reduce((s, re) => s.replace(re, ' '), line);
  const hits: string[] = [];
  for (const token of rest.match(/[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*/g) ?? []) {
    for (const w of new Set([token, ...token.split('-')])) {
      if (words.has(sha(w.toLowerCase())) || proper.has(sha(w))) hits.push(w);
    }
  }
  for (const re of BANNED_PHRASES) if (re.test(rest)) hits.push(String(re));
  return hits;
}

describe('no references to other libraries, products or companies', () => {
  // A made-up word stands in for a real name.
  const fake = new Set(['433c2a9842d736c0562080ceb58620096eb3846eee56557ff63dd275d12c92c6']);
  const check = (line: string) => violations(line, fake, new Set());

  it('self-test: flags the hashed word in any case and inside hyphenated words', () => {
    expect(check('Built on Zorblax.')).toEqual(['Zorblax']);
    expect(check('uses zorblax-merge')).not.toEqual([]);
    expect(check('Inspired by a dashboard.')).not.toEqual([]);
    expect(check('Same API as the old button.')).not.toEqual([]);
    expect(check('Traps focus and closes on Escape.')).toEqual([]);
  });

  it('self-test: allows scoped package specs, "$schema" values and install commands', () => {
    expect(check("import { X } from '@zorblax/react-dialog';")).toEqual([]);
    expect(check('"@zorblax/react-slot": "^1.2.3",')).toEqual([]);
    expect(check('"$schema": "https://zorblax.example/schema.json",')).toEqual([]);
    expect(check('npx zorblax add @werewolf/button')).toEqual([]);
    expect(check('npx zorblax init')).not.toEqual([]);
  });

  it('tracked files are clean', () => {
    const files = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' })
      .split('\n').filter((f) => f && f !== SELF && !EXEMPT.has(f) && !EXEMPT_DIRS.some((d) => f.startsWith(d)) && !SKIP.test(f));
    const hits: string[] = [];
    for (const f of files) {
      let text: string;
      try { text = readFileSync(path.join(ROOT, f), 'utf8'); } catch { continue; }
      text.split('\n').forEach((line, i) => {
        const v = violations(line);
        if (v.length) hits.push(`${f}:${i + 1} ${line.trim().slice(0, 120)}`);
      });
    }
    expect(hits).toEqual([]);
  }, 60_000);
});
