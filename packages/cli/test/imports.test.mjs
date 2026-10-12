import test from 'node:test';
import assert from 'node:assert/strict';
import { remapImports } from '../src/imports.mjs';

const aliases = { ui: '~/controls', lib: '~/shared', hooks: '~/hooks' };

test('rewrites only parsed registry module specifiers and preserves all other bytes', () => {
  const source = `"use client";\r\n// import x from "@/registry/werewolf/ui/button"\r\nimport { XIcon } from '@phosphor-icons/react/ssr';\r\nimport type { ButtonProps } from '@/registry/werewolf/ui/button';\r\nexport { cn } from "@/registry/werewolf/lib/utils";\r\nexport * from '@/registry/werewolf/hooks/use-example';\r\nimport '@/registry/werewolf/lib/material';\r\nconst text = "@/registry/werewolf/ui/button";\r\nconst jsx = <div title="@/registry/werewolf/ui/button" />;\r\nconst load = import('@/registry/werewolf/ui/button');\r\ntype T = import("@/registry/werewolf/ui/button").ButtonProps;\r\n`;
  const expected = source.replace("from '@/registry/werewolf/ui/button'", "from '~/controls/button'")
    .replace('from "@/registry/werewolf/lib/utils"', 'from "~/shared/utils"')
    .replace("from '@/registry/werewolf/hooks/use-example'", "from '~/hooks/use-example'")
    .replace("import '@/registry/werewolf/lib/material'", "import '~/shared/material'")
    .replace("import('@/registry/werewolf/ui/button')", "import('~/controls/button')")
    .replace('import("@/registry/werewolf/ui/button")', 'import("~/controls/button")');
  assert.equal(remapImports({ source, aliases }), expected);
});

test('escaped specifiers are parsed and unrelated prefixes remain unchanged', () => {
  const source = String.raw`import { cn } from "@/registry/werewolf/lib/\u0075tils"; export * from "@/registry/other/ui/button";`;
  assert.equal(remapImports({ source, aliases }), 'import { cn } from "~/shared/utils"; export * from "@/registry/other/ui/button";');
});

for (const source of ['import { x from "bad";', 'export * from "@/registry/werewolf/unknown/x";', 'import "@/registry/werewolf/ui/../escape";']) {
  test(`rejects malformed or unmappable source: ${source}`, () => {
    assert.throws(() => remapImports({ source, aliases }), { code: 'WW_IMPORT' });
  });
}

test('plain TS generics, import equals and literal dynamic templates retain valid syntax', () => {
  const source = 'import Utils = require("@/registry/werewolf/lib/utils");\nconst identity = <T>(x: T) => x;\nconst load = import(`@/registry/werewolf/ui/button`);\n';
  const result = remapImports({ source, aliases, fileName: 'example.ts' });
  assert.equal(result, 'import Utils = require("~/shared/utils");\nconst identity = <T>(x: T) => x;\nconst load = import(`~/controls/button`);\n');
});

test('mapped template specifiers escape template punctuation in configured aliases', () => {
  const source = 'const load = import(`@/registry/werewolf/ui/button`);';
  const result = remapImports({ source, aliases: { ...aliases, ui: '~/a`b${c}' } });
  assert.equal(result, 'const load = import(`~/a\\`b\\${c}/button`);');
});
