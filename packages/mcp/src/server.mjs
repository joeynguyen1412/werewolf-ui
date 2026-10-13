import { McpServer, ProtocolError, ProtocolErrorCode } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { inputSchemas, outputSchemas } from './schemas.mjs';
import { listComponents } from './tools/list-components.mjs';
import { search } from './tools/search.mjs';
import { getComponent } from './tools/get-component.mjs';
import { generateTheme } from './tools/generate-theme.mjs';
import { lint } from './tools/lint.mjs';

const descriptions = {
  list_components: 'List versioned component summaries from the packaged catalog. Component APIs retain their current draft status.',
  search: 'Search packaged components, public tokens and design rules with deterministic ranking.',
  get_component: 'Get a component spec, packaged source paths, proposed destinations, usage, dependencies, examples and design rules.',
  generate_theme: 'Generate both theme modes, artifacts and checks from seed choices without writing files.',
  lint: 'Lint submitted source content or explicit source files inside the configured project root. Display labels are never read from disk.',
};

export function toolHandlers({ core, projectRoot }) {
  return Object.freeze({ list_components: listComponents(core), search: search(core), get_component: getComponent(core),
    generate_theme: generateTheme(core), lint: lint(core, projectRoot) });
}

export function createServer({ core, projectRoot }) {
  const handlers = toolHandlers({ core, projectRoot });
  const server = new McpServer({ name: 'werewolf-ui', version: core.dataVersion });
  const advertisedOutputs = Object.fromEntries(Object.entries(outputSchemas).map(([name, schema]) => [name, z.toJSONSchema(schema)]));
  for (const [name, handler] of Object.entries(handlers)) {
    server.registerTool(name, { description: descriptions[name], inputSchema: inputSchemas[name], outputSchema: outputSchemas[name],
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } }, handler);
  }
  // The SDK's default validation returns text-only errors before callbacks run.
  // Route through the same schemas here to preserve the structured Werewolf error contract.
  server.server.setRequestHandler('tools/call', async (request, context) => {
    const name = request.params.name;
    if (!Object.hasOwn(handlers, name)) throw new ProtocolError(ProtocolErrorCode.InvalidParams, 'Unknown Werewolf tool.');
    const result = await handlers[name](request.params.arguments, { signal: context.mcpReq.signal });
    return server.server.projectCallToolResult(result, advertisedOutputs[name]);
  });
  return server;
}
