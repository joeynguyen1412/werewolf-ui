import { validatedHandler } from '../result.mjs';

export function listComponents(core) {
  return validatedHandler('list_components', core, args => core.listComponents(args));
}
