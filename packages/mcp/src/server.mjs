import { McpServer, ProtocolError, ProtocolErrorCode } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { inputSchemas, outputSchemas } from './schemas.mjs';
import { listComponents } from './tools/list-components.mjs';
import { search } from './tools/search.mjs';
import { getComponent } from './tools/get-component.mjs';
import { generateTheme } from './tools/generate-theme.mjs';
import { lint } from './tools/lint.mjs';
import { checkPage } from './tools/check-page.mjs';

const descriptions = {
  list_components: 'List versioned component summaries from the packaged catalog. Component APIs retain their current draft status.',
  search: 'Search packaged components, public tokens and design rules with deterministic ranking.',
  get_component: 'Get a component spec, packaged source paths, proposed destinations, usage, dependencies, examples and design rules.',
  generate_theme: 'Generate both theme modes, artifacts and checks from seed choices without writing files. colorMode (light, dark or system, default light) picks which mode sits on :root in the CSS.',
  lint: 'Lint submitted source content or explicit source files inside the configured project root. Display labels are never read from disk.',
  check_page: 'Open one page of the app running on this computer (localhost only) at 1440px and 390px, dark and light. Returns full-page screenshot paths in a temporary folder and named findings static lint cannot see: overflow, small-target, heading-in-picture, hidden-text, near-tangent, page-error. Needs playwright-core and Chromium in the project, or CHROME_PATH.',
};

/** `browser` ({ chromium, env }) replaces the browser the page check finds on its own; tests pass a fake one. */
export function toolHandlers({ core, projectRoot, browser }) {
  return Object.freeze({ list_components: listComponents(core), search: search(core), get_component: getComponent(core),
    generate_theme: generateTheme(core), lint: lint(core, projectRoot), check_page: checkPage(core, projectRoot, browser) });
}

export function createServer({ core, projectRoot, browser }) {
  const handlers = toolHandlers({ core, projectRoot, browser });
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
