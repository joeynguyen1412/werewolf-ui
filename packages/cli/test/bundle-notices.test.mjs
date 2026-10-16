import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { mitLicenseTemplate } from '../scripts/bundle-notices.mjs';

test('bundled license extraction retains complete terms with LF or CRLF checkout bytes', async () => {
  const source = (await fs.readFile(new URL('../LICENSE', import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
  const expected = `MIT License\n\n${source.split('Copyright (c) 2026 Nguyễn Duy Khánh\n\n')[1]}\n`;
  assert.equal(mitLicenseTemplate(source), expected);
  assert.equal(mitLicenseTemplate(source.replaceAll('\n', '\r\n')), expected);
  assert.match(expected, /Permission is hereby granted/);
  assert.match(expected, /IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE/);
});

test('missing bundled license template fails closed with a build diagnostic', () => {
  assert.throws(() => mitLicenseTemplate('Incomplete notice.'), /Missing bundled MIT license template/);
});
