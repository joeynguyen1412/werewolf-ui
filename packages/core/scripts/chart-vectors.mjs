import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

export const geometryPath = fileURLToPath(new URL('../../../registry/werewolf/lib/chart/geometry.ts', import.meta.url));
export const vectorsPath = fileURLToPath(new URL('../test/fixtures/chart-geometry.json', import.meta.url));

const segments = (path) => {
  const out = [];
  for (const token of path.trim().split(/\s+/).filter(Boolean)) {
    if (/^[A-Za-z]$/.test(token)) out.push([token]);
    else out[out.length - 1].push(Number(token));
  }
  return out;
};

const points = (list) => list.map((point) => (point === null ? null : { x: point[0], y: point[1] }));

const SCALE = [
  [5, [0, 10], [0, 100]],
  [0, [0, 10], [100, 0]],
  [-3, [-10, 10], [0, 200]],
  [7, [7, 7], [0, 100]],
  [12, [0, 10], [0, 100]],
  [0.25, [0, 1], [10, 30]],
  [1e9, [0, 4e9], [300, 0]],
  [3, [-1e300, 1e300], [0, 1]],
];

const DOMAIN = [
  { values: [3, 9, 4, null, 7], includeZero: false },
  { values: [3, 9, 4, null, 7], includeZero: true },
  { values: [-5, 2, null, 8], includeZero: true },
  { values: [-5, -2, -8], includeZero: false },
  { values: [-5, -2, -8], includeZero: true },
  { values: [5, 5, 5], includeZero: false },
  { values: [5], includeZero: true },
  { values: [0, 0], includeZero: false },
  { values: [-4, -4], includeZero: false },
  { values: [null, null], includeZero: true },
  { values: [], includeZero: false },
  { values: [0.1, 0.2, 0.3], includeZero: false },
];

const ROWS = [
  [5, -3, 7, -4, null],
  [0, 0, 0],
  [2, null, 3],
  [-1, -2, 4],
  [],
];

const SHARES = [
  [1, 1, 2],
  [0, 0],
  [3, null, 1],
  [-1, 1, 2],
  [10],
];

const SEGMENTS = [
  [[0, 1], [1, 2], [2, 3]],
  [[0, 1], null, [2, 3], [3, 1]],
  [null, [1, 1], null, [3, 4], [4, 4]],
  [[0, 2]],
  [null, null],
  [],
];

const SMOOTH = [
  [],
  [[0, 5]],
  [[0, 5], [10, 15]],
  [[0, 0], [10, 10], [20, 0]],
  [[0, 3], [10, 3], [20, 3], [30, 3]],
  [[0, 10], [10, 20], [20, 25], [30, 40], [40, 41]],
  [[0, 40], [10, 10], [20, 12], [30, 11], [40, 50]],
  [[40, 4], [30, 9], [20, 2], [10, 7], [0, 1]],
  [[0, 0], [0, 5], [10, 8]],
];

const TICKS = [
  [[0, 10], 4], [[0, 10], 2], [[0, 100], 8], [[0, 1], 4], [[3, 3], 4], [[0, 0.07], 5], [[-50, 150], 4],
  [[-1, 1], 4], [[0, 12345678], 6], [[0.001, 0.0042], 4], [[7, 7.5], 1], [[0, 5], 0],
];

const NICE = [
  [[0, 97], 4], [[3, 97], 4], [[-12, 41], 5], [[0, 1], 4], [[1.2, 1.8], 4], [[5, 5], 4], [[0, 1234567], 6], [[-0.3, 0.9], 3],
];

const INTERVALS = [[200, 48], [40, 48], [48, 48], [1000, 48], [300, 80], [0, 80], [-10, 80]];

const SECTOR = [
  { cx: 50, cy: 50, inner: 30, outer: 46, start: 0, end: 1 },
  { cx: 50, cy: 50, inner: 30, outer: 46, start: 1, end: 5 },
  { cx: 50, cy: 50, inner: 30, outer: 46, start: 0, end: Math.PI * 2 },
  { cx: 50, cy: 50, inner: 30, outer: 46, start: 2, end: 2 },
  { cx: 80, cy: 90, inner: 12.5, outer: 40, start: 3.5, end: 6 },
];

const BARS = [
  { step: 80, count: 1, grouped: true }, { step: 80, count: 3, grouped: true }, { step: 400, count: 3, grouped: true },
  { step: 400, count: 3, grouped: false }, { step: 20, count: 2, grouped: true }, { step: 120, count: 1, grouped: false },
  { step: 1000, count: 8, grouped: true },
];

const GUTTERS = [
  { labels: ['0', '25', '50'], width: 320 },
  { labels: ['0', '500K', '1.2M'], width: 320 },
  { labels: ['1,000,000,000', '2,000,000,000'], width: 320 },
  { labels: ['12%'], width: 100 },
  { labels: [], width: 320 },
];

const FRAMES = [
  { width: 390, height: 256, compact: false, axes: true, gutter: 44 },
  { width: 390, height: 48, compact: true, axes: true, gutter: 44 },
  { width: 150, height: 256, compact: false, axes: true, gutter: 44 },
  { width: 390, height: 99, compact: false, axes: true, gutter: 44 },
  { width: 390, height: 256, compact: false, axes: false, gutter: 44 },
  { width: 160, height: 100, compact: false, axes: true, gutter: 48 },
  { width: 12, height: 8, compact: true, axes: false, gutter: 0 },
];

const THINNING = [
  { count: 1, length: 300, horizontal: false }, { count: 2, length: 300, horizontal: false }, { count: 7, length: 300, horizontal: false },
  { count: 12, length: 300, horizontal: false }, { count: 31, length: 300, horizontal: false }, { count: 365, length: 300, horizontal: false },
  { count: 12, length: 200, horizontal: true }, { count: 5, length: 40, horizontal: true }, { count: 0, length: 300, horizontal: false },
];

const DONUT = [
  { width: 390, height: 256 }, { width: 320, height: 160 }, { width: 100, height: 20 }, { width: 800, height: 600 },
];

const ANGLES = [
  { shares: [50, 30, 20], radius: 80 },
  { shares: [100], radius: 80 },
  { shares: [60, 0, 40], radius: 30 },
  { shares: [0.5, 99.5], radius: 12 },
  { shares: [25, 25, 25, 25], radius: 100 },
];

const COMPOSITION = [
  { shares: [50, 30, 20], width: 390 },
  { shares: [100], width: 390 },
  { shares: [60, 0, 40], width: 200 },
  { shares: [34, 33, 33], width: 10 },
];

export function chartVectors(geometry) {
  const g = geometry;
  const constants = {
    BAR_SHARE: g.BAR_SHARE,
    BAR_MAX: g.BAR_MAX,
    STACK_MAX: g.STACK_MAX,
    BAR_GAP: g.BAR_GAP,
    PART_GAP: g.PART_GAP,
    ACTIVE_GROWTH: g.ACTIVE_GROWTH,
    AXIS_TOP: g.AXIS_TOP,
    AXIS_BOTTOM: g.AXIS_BOTTOM,
    AXIS_RIGHT: g.AXIS_RIGHT,
    BARE_INSET: g.BARE_INSET,
    GUTTER_MIN: g.GUTTER_MIN,
    GUTTER_SHARE: g.GUTTER_SHARE,
    CATEGORY_GUTTER_MAX: g.CATEGORY_GUTTER_MAX,
    LABEL_ADVANCE: g.LABEL_ADVANCE,
    LABEL_PADDING: g.LABEL_PADDING,
  };
  return {
    description: 'Generated by packages/core/scripts/chart-vectors.mjs from registry/werewolf/lib/chart/geometry.ts. Do not edit by hand; run npm run chart:vectors -w @werewolf-ui/core after a change to the web geometry. The native runtimes read this file in their parity tests.',
    tolerance: 1e-9,
    constants,
    scaleLinear: SCALE.map(([value, domain, range]) => ({ value, domain, range, result: g.scaleLinear(value, domain, range) })),
    valueDomain: DOMAIN.map(({ values, includeZero }) => ({ values, includeZero, result: g.valueDomain(values, includeZero) })),
    normalizedShares: SHARES.map((values) => ({ values, result: g.normalizedShares(values) })),
    stackValues: ROWS.map((values) => ({ values, result: g.stackValues(values) })),
    lineSegments: SEGMENTS.map((list) => ({ points: list, result: g.lineSegments(points(list)).map((segment) => segment.map(({ x, y }) => [x, y])) })),
    smoothPath: SMOOTH.map((list) => ({ points: list, result: segments(g.smoothPath(points(list))) })),
    chartTicks: TICKS.map(([domain, intervals]) => ({ domain, intervals, result: g.chartTicks(domain, intervals) })),
    niceDomain: NICE.map(([domain, intervals]) => ({ domain, intervals, result: g.niceDomain(domain, intervals) })),
    tickIntervals: INTERVALS.map(([length, spacing]) => ({ length, spacing, result: g.tickIntervals(length, spacing) })),
    donutSector: SECTOR.map((sector) => ({ ...sector, result: segments(g.donutSector(sector)) })),
    barBand: BARS.map(({ step, count, grouped }) => {
      const band = g.barBand(step, count, grouped);
      return { step, count, grouped, band, ...g.barBreadth(band, count, grouped) };
    }),
    valueGutter: GUTTERS.map(({ labels, width }) => ({ labels, width, result: g.valueGutter(labels, width) })),
    plotFrame: FRAMES.map(({ width, height, compact, axes, gutter }) => {
      const visible = g.axesVisible(width, height, compact, axes);
      return { width, height, compact, axes, gutter, visible, result: g.plotFrame(width, height, visible, gutter) };
    }),
    labelThinning: THINNING.map(({ count, length, horizontal }) => {
      const capacity = g.labelCapacity(length, horizontal);
      return { count, length, horizontal, capacity, result: g.shownLabels(count, capacity) };
    }),
    donutLayout: DONUT.map(({ width, height }) => ({ width, height, result: g.donutLayout(width, height) })),
    donutAngles: ANGLES.map(({ shares, radius }) => ({ shares, radius, result: g.donutAngles(shares, radius) })),
    compositionSegments: COMPOSITION.map(({ shares, width }) => ({ shares, width, result: g.compositionSegments(shares, width) })),
  };
}

export async function loadGeometry() {
  const built = await build({ entryPoints: [geometryPath], bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent' });
  const source = built.outputFiles[0].text;
  return import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
}

export async function writeChartVectors() {
  const text = `${JSON.stringify(chartVectors(await loadGeometry()), null, 2)}\n`;
  writeFileSync(vectorsPath, text);
  return text;
}

export function readChartVectors() {
  return JSON.parse(readFileSync(vectorsPath, 'utf8'));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await writeChartVectors();
  console.log(`wrote ${vectorsPath}`);
}
