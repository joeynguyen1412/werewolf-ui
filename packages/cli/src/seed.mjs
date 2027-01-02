import { parseSeedDocument } from '@werewolf-ui/tokens/seed';
import { WerewolfError } from '../../core/src/errors.mjs';

export function seedChoices(bytes, { ignoreFields = [] } = {}) {
  try {
    const data = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
    return parseSeedDocument(data, { ignoreFields });
  } catch (cause) { throw new WerewolfError('WW_SEED', `Invalid existing seed: ${cause.message} Repair the seed before running npx werewolf-ui init.`, { cause, exitCode: 2 }); }
}
