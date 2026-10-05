import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// Code, docs, specs and tests describe behavior and never name another design system, library or
// product as a source. Package names may appear only where removing them breaks the build or install.
const ROOT = path.resolve(__dirname, '../../..');
const SELF = 'apps/docs/test/no-references.test.ts';
const SKIP = /(^|\/)(package-lock\.json|node_modules\/|dist\/|\.next\/)|\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|pdf)$/;

const BANNED: RegExp[] = [
  /shadcn/i, /radix/i, /astryx/i, /\bxai\b/i, /\bgrok\b/i, /lucide/i, /heroicons/i, /investtal/i,
  /\bclsx\b/i, /tailwind-merge/i, /inspired by/i, /same api as/i, /\bMaterial\b/, /\bApple\b/,
];

// Allowed: package specs (imports, dependencies), registry $schema URLs, and the install command
// until the Werewolf CLI ships.
const ALLOWED: RegExp[] = [
  /@radix-ui\/[a-z-]+/g,
  /https:\/\/ui\.shadcn\.com\/schema[\w./-]*/g,
  /npx shadcn add/g,
];

export function violations(line: string): string[] {
  const rest = ALLOWED.reduce((s, re) => s.replace(re, ''), line);
  return BANNED.filter((re) => re.test(rest)).map(String);
}

describe('no references to other libraries or products', () => {
  it('self-test: flags names, allows package specs, schema URLs and the install command', () => {
    expect(violations('Same API as shadcn.')).not.toEqual([]);
    expect(violations('Uses Radix Dialog for the focus trap.')).not.toEqual([]);
    expect(violations('44px (Apple minimum target)')).not.toEqual([]);
    expect(violations('joins conditionals like clsx')).not.toEqual([]);
    expect(violations("import * as DialogPrimitive from '@radix-ui/react-dialog';")).toEqual([]);
    expect(violations('"@radix-ui/react-slot": "^1.2.3",')).toEqual([]);
    expect(violations('"$schema": "https://ui.shadcn.com/schema/registry.json",')).toEqual([]);
    expect(violations('npx shadcn add @werewolf/button')).toEqual([]);
    expect(violations('Phosphor Icons only (MIT, `@phosphor-icons/react`).')).toEqual([]);
    expect(violations('Actions or meta row; raw material for the footer.')).toEqual([]);
  });

  it('tracked files are clean', () => {
    const files = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' })
      .split('\n').filter((f) => f && f !== SELF && !SKIP.test(f));
    const hits: string[] = [];
    for (const f of files) {
      let text: string;
      try { text = readFileSync(path.join(ROOT, f), 'utf8'); } catch { continue; }
      text.split('\n').forEach((line, i) => {
        const v = violations(line);
        if (v.length) hits.push(`${f}:${i + 1} ${v.join(' ')}  ${line.trim().slice(0, 100)}`);
      });
    }
    expect(hits).toEqual([]);
  });
});
