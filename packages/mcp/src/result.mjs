import { inputSchemas, outputSchemas } from './schemas.mjs';

export function failure(dataVersion, code, message, suggestions = []) {
  return result({ schemaVersion: 1, dataVersion, ok: false, data: null,
    diagnostics: [{ code, severity: 'error', message, suggestions, fix: null }] });
}

function result(structuredContent) {
  return { content: [{ type: 'text', text: JSON.stringify(structuredContent) }], structuredContent,
    ...(structuredContent.ok ? {} : { isError: true }) };
}

function invalidCode(name, issues) {
  if (name === 'generate_theme' && issues.some(issue => issue.path[0] === 'seed')) return 'WW_SEED';
  if (name === 'lint' && issues.some(issue => issue.code === 'too_big' || issue.message === 'Source exceeds 1 MiB.')) return 'WW_LIMIT';
  return 'WW_ARGUMENT';
}

export function validatedHandler(name, core, operation) {
  return async function handle(args = {}, context = {}) {
    const parsed = inputSchemas[name].safeParse(args);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return failure(core.dataVersion, invalidCode(name, parsed.error.issues), `Invalid ${name} input at ${issue.path.join('.') || 'arguments'}: ${issue.message}`);
    }
    let value;
    try {
      const data = await operation(parsed.data, context);
      value = result({ schemaVersion: 1, dataVersion: core.dataVersion, ok: true, data, diagnostics: [] });
    } catch (error) {
      // Unexpected failures are sanitized at the adapter boundary, never returned as raw stacks.
      value = typeof error?.code === 'string' && /^WW_[A-Z_]+$/.test(error.code)
        ? failure(core.dataVersion, error.code, error.message, error.suggestions ?? [])
        : failure(core.dataVersion, 'WW_INTERNAL', 'The tool could not complete.');
    }
    if (!outputSchemas[name].safeParse(value.structuredContent).success) return failure(core.dataVersion, 'WW_INTERNAL', 'The tool returned an invalid result.');
    return value;
  };
}
