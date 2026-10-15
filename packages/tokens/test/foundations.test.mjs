import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { wcagContrast } from 'culori';
import { resolveTheme } from '../src/resolve.mjs';

const alias = JSON.parse(fs.readFileSync(new URL('../../../tokens/alias.json', import.meta.url), 'utf8'));
const seed = { accent: '#111111', 'gray-tint': 0, 'radius-base': 'default' };
const theme = resolveTheme(seed, alias);

test('foundation type sizes and line heights stay on the approved grid in both modes', () => {
  for (const mode of ['dark', 'light']) {
    const t = theme[mode];
    for (const [step, size, leading] of [['xs', 12, 16], ['sm', 14, 20], ['md', 16, 24], ['lg', 18, 28], ['xl', 20, 28]]) {
      assert.equal(t[`font-size-${step}`], `${size}px`);
      assert.equal(t[`line-height-${step}`], `${leading}px`);
      assert.ok(theme.tailwind.includes(`--text-${step}--line-height: var(--line-height-${step});`));
    }
    for (const [role, size, leading] of [['body', 14, 20], ['heading-3', 20, 28], ['heading-2', 24, 32], ['heading-1', 32, 40]]) {
      assert.equal(t[`${role}-size`], `${size}px`);
      assert.equal(t[`${role}-leading`], `${leading}px`);
    }
    assert.ok(!Object.entries(t).some(([name, value]) => name.startsWith('font-size-') && value === '13px'));
  }
});

test('spacing adds only the compact and wide endpoints', () => {
  assert.deepEqual(Object.entries(theme.dark).filter(([name]) => name.startsWith('spacing-')).map(([, value]) => value),
    ['2px', '4px', '8px', '12px', '16px', '24px', '32px', '48px', '64px', '96px']);
});

test('material levels use distinct blur and saturation values', () => {
  for (const [level, blur, saturation] of [['thin', 8, 1.2], ['thick', 16, 1.4], ['refract', 20, 1.8]]) {
    assert.equal(theme.dark[`blur-material-${level}`], `${blur}px`);
    assert.equal(theme.dark[`saturate-material-${level}`], saturation);
  }
});

test('focus ring reaches 3:1 against every opaque offset surface for every sample accent and tint', () => {
  for (const accent of ['#111111', '#7c5cff', '#f54e00', '#0ea5e9', '#22c55e', '#eab308', '#2563eb', '#16a34a', '#f97316', '#facc15']) {
    for (const tint of [0, 0.5, 1]) {
      const resolved = resolveTheme({ ...seed, accent, 'gray-tint': tint }, alias);
      for (const mode of ['dark', 'light']) {
        const t = resolved[mode];
        for (const surface of ['page', 'surface', 'raised', 'sunken']) {
          const contrast = wcagContrast(t['color-focus-ring'], t[`color-background-${surface}`]);
          assert.ok(contrast >= 3, `${accent} tint ${tint} ${mode} ${surface}: ${contrast} < 3`);
        }
      }
    }
  }
});
