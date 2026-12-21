import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { behaviorKeys, behaviorWarnings } from '../src/native/mapping/behaviors.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const schema = JSON.parse(readFileSync(new URL('../../../components/spec.schema.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

const probe = (change = (spec) => spec) => change({
  name: 'probe',
  props: {
    code: { type: 'string', required: true, description: 'The code.' },
    showLineNumbers: { type: 'boolean', default: false, description: 'Numbers each line.' },
    startLine: { type: 'number', default: 1, description: 'The first line number.' },
    copyLabel: { type: 'string', default: 'Copy code', description: 'Copy button label.' },
    onCopy: { type: 'function', description: 'Called when copy is pressed.' },
  },
  states: ['default'],
  a11y: { role: 'figure' },
  structure: {
    root: {
      part: 'root',
      kind: 'box',
      axis: 'vertical',
      children: [
        {
          part: 'copyButton',
          kind: 'box',
          press: 'onCopy',
          label: 'copyLabel',
          children: [{ part: 'copyIcon', kind: 'icon', glyph: 'copy' }],
        },
        {
          part: 'content',
          kind: 'box',
          scroll: 'horizontal',
          children: [
            {
              part: 'line',
              kind: 'box',
              axis: 'horizontal',
              children: [
                { part: 'lineNumber', kind: 'text', when: 'showLineNumbers', tabular: true, accessibilityHidden: true },
                { part: 'lineText', kind: 'text' },
              ],
            },
          ],
        },
      ],
    },
  },
  behavior: {
    code: {
      prop: 'code',
      lineNumbers: 'showLineNumbers',
      startLine: 'startLine',
      line: 'line',
      lineNumber: 'lineNumber',
    },
  },
  tokens: {
    base: {
      root: { 'background-color': 'color-background-sunken' },
      lineText: { color: 'color-text-primary' },
      lineNumber: { color: 'color-text-secondary' },
      copyIcon: { width: 'size-icon-md', height: 'size-icon-md', color: 'color-icon-secondary' },
    },
  },
  native: { status: { ios: 'draft', android: 'draft' } },
});

const rule = (spec) => {
  try {
    checkNativeSpec(spec, options);
  } catch (error) {
    return error.details?.rule;
  }
  return null;
};

test('the spec schema has a copy glyph, horizontal scroll on box, and a code behavior', () => {
  assert.deepEqual(schema.$defs.structureNode.properties.glyph, {
    enum: ['check', 'check-double', 'minus', 'plus', 'x', 'chevron-end', 'chevron-down', 'chevron-up', 'arrow-up', 'arrow-down', 'alert-triangle', 'alert-circle', 'info-circle', 'circle-check', 'circle-check-filled', 'circle-dashed', 'copy', 'calendar', 'clock'],
  });
  assert.deepEqual(schema.$defs.structureNode.properties.scroll, { enum: ['horizontal'] });
  const code = schema.properties.behavior.properties.code;
  assert.deepEqual(code.required, ['prop', 'line']);
  assert.deepEqual(Object.keys(code.properties).sort(), ['line', 'lineNumber', 'lineNumbers', 'prop', 'startLine']);
  assert.equal(code.additionalProperties, false);
});

test('behavior keys stay the closed vocabulary in the spec schema, and code is emitted', () => {
  assert.deepEqual(behaviorKeys, Object.keys(schema.properties.behavior.properties).sort());
  assert.ok(behaviorKeys.includes('code'));
  assert.deepEqual(behaviorWarnings({ code: {} }), []);
});

test('a code spec with horizontal scroll, copy glyph and line numbers passes completeness checks', () => {
  assert.equal(rule(probe()), null);
});

test('code behavior validates prop types and structure parts', () => {
  assert.equal(rule(probe((spec) => { spec.behavior.code.prop = 'missing'; return spec; })), 'code');
  assert.equal(rule(probe((spec) => { spec.props.code.type = 'number'; return spec; })), 'code');
  assert.equal(rule(probe((spec) => { spec.props.showLineNumbers.type = 'string'; return spec; })), 'code');
  assert.equal(rule(probe((spec) => { spec.props.startLine.type = 'string'; return spec; })), 'code');
  assert.equal(rule(probe((spec) => { spec.behavior.code.line = 'missing'; return spec; })), 'code');
  assert.equal(rule(probe((spec) => { spec.behavior.code.lineNumber = 'missing'; return spec; })), 'code');
});

test('the icon runtime has a copy glyph on both platforms', () => {
  const swift = readFileSync(new URL('../src/native/runtime/ios/WerewolfIcons.swift', import.meta.url), 'utf8');
  const kotlin = readFileSync(new URL('../src/native/runtime/android/WerewolfIcons.kt', import.meta.url), 'utf8');
  assert.match(swift, /\bpublic var copy: Image\b/);
  assert.match(swift, /\bcopy: Image = Image\(systemName: "doc\.on\.doc"\)/);
  assert.match(kotlin, /\bval copy: ImageVector by lazy\b/);
  assert.match(kotlin, /\bval copy: ImageVector = WerewolfIconDefaults\.copy\b/);
});
