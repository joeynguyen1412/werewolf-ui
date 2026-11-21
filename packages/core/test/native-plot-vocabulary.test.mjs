import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { behaviorKeys, behaviorWarnings } from '../src/native/mapping/behaviors.mjs';
import { nativePropType } from '../src/native/mapping/naming.mjs';
import { plotDraws, plotForms } from '../src/native/mapping/plot.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const schema = JSON.parse(readFileSync(new URL('../../../components/spec.schema.json', import.meta.url), 'utf8'));
const chart = JSON.parse(readFileSync(new URL('../../../components/chart.spec.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

const probe = (change = (spec) => spec) => change({
  name: 'probe',
  props: {
    type: { type: 'enum', values: ['line', 'area', 'bar', 'sparkline', 'composition', 'donut', 'funnel', 'uptime'], required: true, description: 'The form.' },
    label: { type: 'string', required: true, description: 'Names the figure.' },
    data: { type: 'object', required: true, tsType: 'ChartRow[] | ChartItem[]', description: 'Rows or parts.' },
    series: { type: 'object', tsType: 'ChartSeries[]', description: 'Series.' },
    height: { type: 'number', description: 'Plot height.' },
    interactive: { type: 'boolean', default: true, description: 'Inspection.' },
    pending: { type: 'boolean', default: false, description: 'Busy.' },
    formatValue: { type: 'function', tsType: '(value: number, id: string) => string', description: 'Formats a value.' },
    hiddenSeries: { type: 'object', tsType: 'string[]', description: 'Hidden ids.' },
    defaultHiddenSeries: { type: 'object', tsType: 'string[]', description: 'Initial hidden ids.' },
    onHiddenSeriesChange: { type: 'function', description: 'Called with the new ids.' },
  },
  states: ['default'],
  a11y: { role: 'figure' },
  structure: {
    root: {
      part: 'root',
      kind: 'box',
      axis: 'vertical',
      children: [
        { part: 'plot', kind: 'plot', draws: 'plot', type: 'type', data: 'data', height: 'height', interactive: 'interactive', pending: 'pending', formatValue: 'formatValue' },
      ],
    },
    item: {
      part: 'legendItem',
      kind: 'box',
      axis: 'horizontal',
      children: [
        { part: 'key', kind: 'plot', draws: 'key', type: 'type' },
        { part: 'itemLabel', kind: 'text' },
      ],
    },
  },
  behavior: { hide: { prop: 'hiddenSeries', default: 'defaultHiddenSeries', event: 'onHiddenSeriesChange', item: 'series' } },
  tokens: { base: { root: { color: 'color-text-primary' }, itemLabel: { color: 'color-text-secondary' } } },
  native: { status: { ios: 'draft', android: 'draft' }, deferred: { type: ['funnel', 'uptime'] } },
});

const rule = (spec) => {
  try {
    checkNativeSpec(spec, options);
  } catch (error) {
    return error.details?.rule;
  }
  return null;
};

const nodes = (node, found = []) => {
  found.push(node);
  for (const child of node.children ?? []) nodes(child, found);
  return found;
};

test('the spec schema has the plot kind with its two draws, and the hide behavior in the toggle shape', () => {
  const node = schema.$defs.structureNode;
  assert.ok(node.properties.kind.enum.includes('plot'));
  assert.deepEqual(node.properties.draws.enum, ['plot', 'key']);
  assert.deepEqual(plotDraws, ['plot', 'key']);
  for (const name of ['type', 'data', 'height', 'interactive', 'pending', 'formatValue']) assert.ok(node.properties[name], name);
  const hide = schema.properties.behavior.properties.hide;
  assert.deepEqual(hide.required, ['prop', 'event', 'item']);
  assert.deepEqual(Object.keys(hide.properties).sort(), ['default', 'event', 'item', 'prop']);
  assert.equal(hide.additionalProperties, false);
});

test('structure keeps its root and item split, which the legend item uses', () => {
  assert.deepEqual(Object.keys(schema.properties.structure.properties).sort(), ['item', 'root']);
});

test('behavior keys stay the closed vocabulary in the spec schema, and hide is not emitted yet', () => {
  assert.deepEqual(behaviorKeys, Object.keys(schema.properties.behavior.properties).sort());
  assert.ok(behaviorKeys.includes('hide'));
  assert.deepEqual(behaviorWarnings({ hide: {} }), ['hide behavior is not emitted yet']);
});

test('a chart-shaped spec with a plot, a key and hide passes the completeness checks', () => {
  assert.equal(rule(probe()), null);
});

test('each draws value validates and an unknown one fails', () => {
  const draws = (spec) => nodes(spec.structure.root).find((node) => node.kind === 'plot');
  const key = (spec) => nodes(spec.structure.item).find((node) => node.kind === 'plot');
  assert.equal(rule(probe((spec) => { draws(spec).draws = 'mark'; return spec; })), 'plot');
  assert.equal(rule(probe((spec) => { key(spec).draws = 'mark'; return spec; })), 'plot');
  assert.equal(rule(probe((spec) => { key(spec).draws = 'plot'; return spec; })), 'plot');
  assert.equal(rule(probe((spec) => { draws(spec).draws = 'key'; return spec; })), 'plot');
});

test('a plot needs every prop it names, and each is the right type', () => {
  const draws = (spec) => nodes(spec.structure.root).find((node) => node.kind === 'plot');
  for (const prop of ['type', 'data', 'height', 'interactive', 'pending']) {
    assert.equal(rule(probe((spec) => { delete draws(spec)[prop]; return spec; })), 'plot', `missing ${prop}`);
    assert.equal(rule(probe((spec) => { draws(spec)[prop] = 'missing'; return spec; })), 'plot', `unknown ${prop}`);
  }
  assert.equal(rule(probe((spec) => { delete draws(spec).formatValue; return spec; })), null);
  assert.equal(rule(probe((spec) => { draws(spec).formatValue = 'label'; return spec; })), 'plot');
  assert.equal(rule(probe((spec) => { draws(spec).height = 'label'; return spec; })), 'plot');
  assert.equal(rule(probe((spec) => { draws(spec).type = 'label'; return spec; })), 'plot');
});

test('a chart draws one plot', () => {
  assert.equal(rule(probe((spec) => {
    spec.structure.root.children.push({ part: 'second', kind: 'plot', draws: 'plot', type: 'type', data: 'data', height: 'height', interactive: 'interactive', pending: 'pending' });
    return spec;
  })), 'plot');
  assert.equal(rule(probe((spec) => { spec.structure.root.children = []; spec.structure.item.children.shift(); return spec; })), null);
});

test('hide validates its props, its event and its item tree', () => {
  assert.equal(rule(probe((spec) => { spec.behavior.hide.prop = 'missing'; return spec; })), 'hide');
  assert.equal(rule(probe((spec) => { spec.props.hiddenSeries.tsType = 'string'; return spec; })), 'hide');
  assert.equal(rule(probe((spec) => { spec.props.hiddenSeries.type = 'string'; return spec; })), 'hide');
  assert.equal(rule(probe((spec) => { spec.behavior.hide.default = 'label'; return spec; })), 'hide');
  assert.equal(rule(probe((spec) => { spec.behavior.hide.item = 'missing'; return spec; })), 'hide');
  assert.equal(rule(probe((spec) => { spec.behavior.hide.event = 'missing'; return spec; })), 'hide');
  assert.equal(rule(probe((spec) => { spec.props.onHiddenSeriesChange.type = 'string'; return spec; })), 'hide');
  assert.equal(rule(probe((spec) => { delete spec.structure.item; return spec; })), 'hide');
  assert.equal(rule(probe((spec) => { delete spec.behavior.hide.default; return spec; })), null);
});

test('the deferred forms and the drawn forms together are the type enum', () => {
  assert.deepEqual(plotForms, ['line', 'area', 'bar', 'sparkline', 'composition', 'donut']);
  assert.equal(rule(probe((spec) => { spec.native.deferred.type = ['funnel']; return spec; })), 'plot-forms');
  assert.equal(rule(probe((spec) => { spec.props.type.values.push('cohort'); return spec; })), 'plot-forms');
  assert.equal(rule(probe((spec) => { spec.native.deferred.type.push('line'); return spec; })), 'plot-forms');
  assert.equal(rule(probe((spec) => { spec.props.type.values = spec.props.type.values.filter((value) => value !== 'donut'); return spec; })), 'plot-forms');
  assert.equal(rule(probe((spec) => { spec.native.deferred.type.push('cohort'); return spec; })), 'deferred-entry');
});

test('the web chart spec lists exactly the forms the runtime draws plus the ones that wait', () => {
  const deferred = ['funnel', 'timeline', 'cohort', 'uptime', 'activity'];
  assert.deepEqual([...plotForms, ...deferred].sort(), [...chart.props.type.values].sort());
});

test('the type table maps the chart props the schema cannot express, for that component only', () => {
  assert.equal(nativePropType('chart', 'data', 'swift'), 'WerewolfChartData');
  assert.equal(nativePropType('chart', 'data', 'kotlin'), 'WerewolfChartData');
  assert.equal(nativePropType('chart', 'series', 'swift'), '[WerewolfChartSeries]');
  assert.equal(nativePropType('chart', 'series', 'kotlin'), 'List<WerewolfChartSeries>');
  assert.equal(nativePropType('chart', 'labels', 'swift'), 'WerewolfChartLabels');
  assert.equal(nativePropType('chart', 'formatValue', 'swift'), '(Double, String) -> String');
  assert.equal(nativePropType('chart', 'formatX', 'kotlin'), '(Double) -> String');
  assert.equal(nativePropType('list', 'data', 'swift'), undefined);
  assert.equal(nativePropType('chart', 'height', 'swift'), undefined);
});
