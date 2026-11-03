import { validateOutputOptions, validatePlatforms, renderTokens, writeTokens } from '@werewolf-ui/tokens/write';
import { validateColorMode, validateSeed } from './theme.mjs';
import { WerewolfError } from './errors.mjs';

export function createTokenBuilder({ tokens }) {
  const defaults = Object.fromEntries(Object.entries(tokens.seed.seed).map(([field, token]) => [field, token.$value]));
  return async function buildTokens({ seed, out, platforms, colorMode = 'light' }) {
    const validated = validateSeed(seed, defaults);
    validateColorMode(colorMode);
    try {
      validateOutputOptions({ out, platforms });
    } catch (cause) {
      throw new WerewolfError('WW_ARGUMENT', cause.message, { exitCode: 2, cause });
    }
    return writeTokens({ seed: validated, alias: tokens.alias, chart: tokens.chart.order, out, platforms, colorMode });
  };
}

export function createTokenRenderer({ tokens }) {
  const defaults = Object.fromEntries(Object.entries(tokens.seed.seed).map(([field, token]) => [field, token.$value]));
  return async function render({ seed, platforms, colorMode = 'light' }) {
    const validated = validateSeed(seed, defaults);
    validateColorMode(colorMode);
    try { validatePlatforms(platforms); }
    catch (cause) { throw new WerewolfError('WW_ARGUMENT', cause.message, { exitCode: 2, cause }); }
    return renderTokens({ seed: validated, alias: tokens.alias, chart: tokens.chart.order, platforms, colorMode });
  };
}
