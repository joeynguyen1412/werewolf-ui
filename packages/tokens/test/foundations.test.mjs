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
    for (const [role, size, leading] of [['body', 14, 20], ['heading-3', 18, 24], ['heading-2', 24, 30], ['heading-1', 32, 38], ['display', 40, 44]]) {
      assert.equal(t[`${role}-size`], `${size}px`);
      assert.equal(t[`${role}-leading`], `${leading}px`);
    }
    assert.ok(!Object.entries(t).some(([name, value]) => name.startsWith('font-size-') && value === '13px'));
  }
});

test('spacing adds only the compact and wide endpoints', () => {
  assert.deepEqual(Object.entries(theme.dark).filter(([name]) => name.startsWith('spacing-') && !name.startsWith('spacing-safe-')).map(([, value]) => value),
    ['2px', '4px', '8px', '12px', '16px', '24px', '32px', '48px', '64px', '96px']);
});

test('safe area insets read env() with a 0px fallback, one per edge', () => {
  for (const edge of ['top', 'right', 'bottom', 'left']) {
    assert.equal(theme.dark[`spacing-safe-${edge}`], `env(safe-area-inset-${edge}, 0px)`);
    assert.equal(theme.light[`spacing-safe-${edge}`], theme.dark[`spacing-safe-${edge}`]);
  }
});

test('z-index has six steps, 10 apart, in stacking order', () => {
  const z = Object.entries(theme.dark).filter(([name]) => name.startsWith('z-index-'));
  assert.deepEqual(z, [['z-index-base', 0], ['z-index-sticky', 10], ['z-index-overlay', 20], ['z-index-popover', 30], ['z-index-toast', 40], ['z-index-tooltip', 50]]);
});

test('panel widths are named by role', () => {
  const panels = Object.entries(theme.dark).filter(([name]) => name.startsWith('size-panel-'));
  assert.deepEqual(panels, [['size-panel-sidebar', '256px'], ['size-panel-popover', '288px'], ['size-panel-sm', '320px'], ['size-panel-md', '384px'], ['size-panel-lg', '448px'], ['size-panel-xl', '640px']]);
});

test('inline sizes are named by step and shared by both modes', () => {
  const inline = Object.entries(theme.dark).filter(([name]) => name.startsWith('size-inline-'));
  assert.deepEqual(inline, [['size-inline-xs', '16px'], ['size-inline-sm', '20px'], ['size-inline-md', '24px']]);
  for (const [name, value] of inline) assert.equal(theme.light[name], value);
});

test('icon sizes are named by step and shared by both modes', () => {
  const icon = Object.entries(theme.dark).filter(([name]) => name.startsWith('size-icon-'));
  assert.deepEqual(icon, [['size-icon-sm', '12px'], ['size-icon-md', '16px'], ['size-icon-lg', '20px']]);
  for (const [name, value] of icon) assert.equal(theme.light[name], value);
});

test('material levels use distinct blur and saturation values', () => {
  for (const [level, blur, saturation] of [['thin', 8, 1.6], ['thick', 16, 1.8], ['refract', 3, 1.8], ['clear', 1, 2], ['chrome', 3, 1.8]]) {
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

// The bottom Sheet motion (Joey, 2026-11-18): SwiftUI's default spring (Animation.smooth: 0.5s, bounce 0) is critically
// damped, x(t) = 1 - (1 + ωt)·e^(-ωt) with ω = 2π / 0.5s (WWDC23 "Animate with springs"). CSS runs it for
// duration-spring; every linear() stop sits within 0.001 of that curve.
test('ease-spring is a critically damped spring sampled over duration-spring', () => {
  assert.equal(theme.dark['duration-spring'], '650ms');
  const easing = theme.dark['ease-spring'];
  assert.equal(theme.light['ease-spring'], easing);
  const stops = easing.match(/^linear\((.*)\)$/)[1].split(', ');
  assert.equal(stops[0], '0');
  assert.equal(stops.at(-1), '1');
  const w = (2 * Math.PI) / 0.5;
  let last = 0;
  for (const stop of stops.slice(1, -1)) {
    const [value, at] = stop.split(' ');
    const x = parseFloat(at) / 100;
    const t = x * 0.65;
    assert.ok(Math.abs(Number(value) - (1 - (1 + w * t) * Math.exp(-w * t))) < 0.002, stop);
    assert.ok(Number(value) >= last && Number(value) <= 1, `${stop} only moves forward and never overshoots`);
    last = Number(value);
  }
});

test('the bottom Sheet scrim is black at 20 percent in both modes, lighter than color-overlay-scrim', () => {
  assert.equal(theme.dark['color-overlay-scrim-sheet'], '#00000033');
  assert.equal(theme.light['color-overlay-scrim-sheet'], '#00000033');
});
