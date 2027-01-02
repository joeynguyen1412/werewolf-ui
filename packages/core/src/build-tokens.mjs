import { validateOutputOptions, validatePlatforms, renderTokens, writeTokens } from '@werewolf-ui/tokens/write';
import { parseSeedDocument } from '@werewolf-ui/tokens/seed';
import { validateColorMode, validateSeed } from './theme.mjs';
import { WerewolfError } from './errors.mjs';

export function createTokenBuilder({ tokens }) {
  const defaults = parseSeedDocument(tokens.seed);
  return async function buildTokens({ seed, out, platforms, colorMode = 'light' }) {
    const validated = validateSeed(seed, defaults);
    validateColorMode(colorMode);
    try {
      validateOutputOptions({ out, platforms });
    } catch (cause) {
      throw new WerewolfError('WW_ARGUMENT', cause.message, { exitCode: 2, cause });
    }
    return writeTokens({ seed: validated, alias: tokens.alias, out, platforms, colorMode });
  };
}

export function createTokenRenderer({ tokens }) {
  const defaults = parseSeedDocument(tokens.seed);
  return async function render({ seed, platforms, colorMode = 'light' }) {
    const validated = validateSeed(seed, defaults);
    validateColorMode(colorMode);
    try { validatePlatforms(platforms); }
    catch (cause) { throw new WerewolfError('WW_ARGUMENT', cause.message, { exitCode: 2, cause }); }
    return renderTokens({ seed: validated, alias: tokens.alias, platforms, colorMode });
  };
}
