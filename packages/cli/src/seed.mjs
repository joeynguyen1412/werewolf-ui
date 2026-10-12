import { WerewolfError } from '../../core/src/errors.mjs';

export function seedChoices(bytes) {
  try {
    const data = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
    if (!data || typeof data !== 'object' || !data.seed || typeof data.seed !== 'object' || Array.isArray(data.seed)
      || Object.keys(data).some(key => key !== 'seed' && !key.startsWith('$'))) throw new Error('Expected a DTCG seed document with a seed group.');
    const choices = {};
    const types = { accent: ['color'], 'gray-tint': ['number'], 'radius-base': ['string', 'dimension'] };
    for (const [field, token] of Object.entries(data.seed)) {
      if (field.startsWith('$')) continue;
      if (!token || typeof token !== 'object' || !Object.hasOwn(token, '$value') || (types[field] && !types[field].includes(token.$type ?? data.seed.$type))) throw new Error(`seed.${field} requires a typed DTCG $value.`);
      choices[field] = token.$value;
    }
    return choices;
  } catch (cause) { throw new WerewolfError('WW_SEED', `Invalid existing seed: ${cause.message} Repair the seed before running npx werewolf-ui init.`, { cause, exitCode: 2 }); }
}
