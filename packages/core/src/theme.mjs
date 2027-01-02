import { resolveTheme } from '@werewolf-ui/tokens/resolve';
import { parseSeedDocument } from '@werewolf-ui/tokens/seed';
import { RADIUS_PRESET_NAMES } from '@werewolf-ui/tokens/radius';
import { COLOR_MODES } from '@werewolf-ui/tokens/color-mode';
import { WerewolfError } from './errors.mjs';

export { RADIUS_PRESET_NAMES, COLOR_MODES };

export function validateColorMode(colorMode) {
  if (COLOR_MODES.includes(colorMode)) return colorMode;
  throw new WerewolfError('WW_ARGUMENT', `colorMode must be ${COLOR_MODES.join(', ')}.`, { exitCode: 2, details: { field: 'colorMode', shape: COLOR_MODES } });
}

const SHAPES = {
  seed: 'a plain object with only accent, gray-tint and radius-base choices',
  accent: 'a 3 or 6 digit hex string starting with #',
  'gray-tint': 'a finite number within [0, 1]',
  'radius-base': `${RADIUS_PRESET_NAMES.join(', ')}, or a finite non-negative px string`,
};
const plainObject = value => value !== null && typeof value === 'object' &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value));
const validRadius = value => typeof value === 'string' &&
  (RADIUS_PRESET_NAMES.includes(value) ||
    /^(?:\d+(?:\.\d+)?|\.\d+)px$/.test(value) && (() => {
      const n = Number(value.slice(0, -2));
      return Number.isFinite(n) && !/[eE]/.test(String(n));
    })());
const validators = {
  accent: value => typeof value === 'string' && /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value),
  'gray-tint': value => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1,
  'radius-base': validRadius,
};

function invalidSeed(field, shape = SHAPES.seed) {
  let message = `${field === 'seed' ? 'seed' : `seed.${field}`} must be ${shape}.`;
  if (field === 'density') {
    message = 'seed.density was removed: control height comes from the size prop (sm, md, lg, xl). Delete density from the seed.';
  } else if (field !== 'seed' && !Object.hasOwn(validators, field)) {
    message = `Unknown seed field "${field}"; allowed fields are ${Object.keys(validators).join(', ')}.`;
  }
  return new WerewolfError('WW_SEED', message, { exitCode: 2, details: { field, shape } });
}

/** Fill omitted choices from the supplied packaged defaults, without coercion. */
export function validateSeed(seed, defaults) {
  if (!plainObject(seed)) throw invalidSeed('seed');
  for (const field of Reflect.ownKeys(seed)) {
    if (typeof field !== 'string' || !Object.hasOwn(validators, field)) throw invalidSeed(String(field));
  }
  const result = {};
  for (const [field, validate] of Object.entries(validators)) {
    const value = Object.hasOwn(seed, field) ? seed[field] : defaults[field];
    if (!validate(value)) throw invalidSeed(field, SHAPES[field]);
    result[field] = value;
  }
  return result;
}

export function createThemeGenerator({ dataVersion, tokens }) {
  const defaults = parseSeedDocument(tokens.seed);
  return function generateTheme({ seed, colorMode = 'light' }) {
    const validated = validateSeed(seed, defaults);
    validateColorMode(colorMode);
    const { dark, light, touch, tailwind, checks } = resolveTheme(validated, tokens.alias, { colorMode });
    return {
      schemaVersion: 1,
      dataVersion,
      seed: validated,
      colorMode,
      modes: { dark, light },
      touch,
      artifacts: [{ path: 'web/tailwind.css', content: tailwind }],
      checks,
    };
  };
}
