import { validatedHandler } from '../result.mjs';

export function generateTheme(core) {
  return validatedHandler('generate_theme', core, args => core.generateTheme(args));
}
