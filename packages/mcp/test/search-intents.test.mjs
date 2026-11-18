import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../core/src/index.mjs';
import { toolHandlers } from '../src/server.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
const handlers = toolHandlers({ core, projectRoot: '/never-read' });

// The 12 intents and their "Start from" components from the 2026-11-18 agent error steps report, which follow
// the SKILL.md "Start from the closest example" table. On 2026-11-18 main found the right group for 3 of them.
const intents = [
  ['billing page', ['sidebar', 'data-trend', 'chart']],
  ['settings form', ['field', 'switch', 'radio-group']],
  ['empty chart', ['empty-state']],
  ['sign in', ['logo']],
  ['delete confirm', ['alert-dialog']],
  ['data table', ['table']],
  ['chat thread', ['message-list', 'composer']],
  ['onboarding checklist', ['checklist', 'stepper']],
  ['file upload in a side panel', ['sheet', 'file-upload']],
  ['first load of a card', ['skeleton']],
  ['command palette', ['command']],
  ['invoice list', ['table']],
];

async function firstPage(query) {
  const result = await handlers.search({ query });
  assert.equal(result.isError, undefined, query);
  return result.structuredContent.data.items;
}

for (const [query, group] of intents) {
  test(`search "${query}" finds ${group.join(', ')} on the first page, led by a component`, async () => {
    const items = await firstPage(query);
    const found = items.filter(item => item.kind === 'component' && group.includes(item.name)).map(item => item.name);
    assert.ok(found.length > 0, `${query}: got ${items.map(item => item.name).join(', ')}`);
    assert.equal(items[0].kind, 'component', `${query}: first result is ${items[0].kind} ${items[0].name}`);
  });
}

test('Table comes first for a data table and an invoice list', async () => {
  assert.equal((await firstPage('data table'))[0].name, 'table');
  assert.equal((await firstPage('invoice list'))[0].name, 'table');
});
