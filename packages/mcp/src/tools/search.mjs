import { validatedHandler } from '../result.mjs';

export function search(core) {
  return validatedHandler('search', core, args => core.search(args));
}
