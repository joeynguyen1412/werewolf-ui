import test from 'node:test';
import assert from 'node:assert/strict';
import { inputSchemas } from '../src/schemas.mjs';
import { RADIUS_PRESET_NAMES } from '../../core/src/theme.mjs';

test('generate_theme accepts every radius preset and rejects unknown names', () => {
  assert.deepEqual([...RADIUS_PRESET_NAMES], ['sharp', 'default', 'round', 'pill']);
  for (const name of RADIUS_PRESET_NAMES) {
    assert.equal(inputSchemas.generate_theme.safeParse({ seed: { 'radius-base': name } }).success, true, name);
  }
  for (const value of ['rounded', 'Round', '12rem', '-1px', '0.0000001px', '1000000000000000000000px']) {
    assert.equal(inputSchemas.generate_theme.safeParse({ seed: { 'radius-base': value } }).success, false, value);
  }
});

test('generate_theme takes an optional color mode: light, dark or system', () => {
  for (const colorMode of ['light', 'dark', 'system']) {
    assert.equal(inputSchemas.generate_theme.safeParse({ seed: {}, colorMode }).success, true, colorMode);
  }
  assert.equal(inputSchemas.generate_theme.safeParse({ seed: {} }).success, true);
  assert.equal(inputSchemas.generate_theme.safeParse({ seed: {}, colorMode: 'auto' }).success, false);
});
