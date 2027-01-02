import { RADIUS_PRESETS, RADIUS_PRESET_NAMES } from './radius.mjs';

const round4 = (n) => Number(n.toFixed(4));
const SEED_FIELDS = ['accent', 'gray-tint', 'radius-base'];
const isPlainDecimal = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && !/[eE]/.test(String(n));

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function normalizeHex6(value) {
  if (typeof value !== 'string') throw new TypeError('seed.accent must be a 3- or 6-digit hex color string.');
  const trimmed = value.trim();
  const short = /^#([0-9a-f]{3})$/i.exec(trimmed);
  if (short) {
    const [r, g, b] = short[1].toLowerCase();
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  const full = /^#([0-9a-f]{6})$/i.exec(trimmed);
  if (full) return `#${full[1].toLowerCase()}`;
  throw new TypeError(`seed.accent must be a 3- or 6-digit hex color string, got ${JSON.stringify(value)}.`);
}

function parseAccentToken(token, type) {
  if (type !== 'color') {
    throw new Error('seed.accent must have $type "color", or run `npx werewolf-ui theme --accent "<hex>"`.');
  }
  const v = token.$value;
  if (!isPlainObject(v)) {
    throw new Error('seed.accent.$value must be a DTCG 2025.10 color object ({ colorSpace: "srgb", components: [r, g, b], hex: "#rrggbb" }), or run `npx werewolf-ui theme --accent "<hex>"`.');
  }
  if (v.colorSpace !== 'srgb') {
    throw new Error(`seed.accent.$value.colorSpace must be "srgb", got ${JSON.stringify(v.colorSpace)}. Run \`npx werewolf-ui theme --accent "<hex>"\` to rewrite it.`);
  }
  if (!Array.isArray(v.components) || v.components.length !== 3 ||
      v.components.some((c) => typeof c !== 'number' || !Number.isFinite(c) || c < 0 || c > 1)) {
    throw new Error('seed.accent.$value.components must be 3 finite numbers in [0, 1].');
  }
  if ('alpha' in v && v.alpha !== 1) throw new Error('seed.accent.$value.alpha must be 1 if present.');
  if (typeof v.hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(v.hex)) {
    throw new Error('seed.accent.$value.hex must be a 6-digit hex color.');
  }
  const derivedHex = `#${v.components.map((c) => Math.round(c * 255).toString(16).padStart(2, '0')).join('')}`;
  if (v.hex.toLowerCase() !== derivedHex) {
    throw new Error(`seed.accent.$value.hex (${v.hex}) does not match components (${derivedHex}). Update hex/components to match or run \`npx werewolf-ui theme --accent "<hex>"\`.`);
  }
  return v.hex.toLowerCase();
}

function parseGrayTintToken(token, type) {
  if (type !== 'number') throw new Error('seed.gray-tint must have $type "number".');
  const v = token.$value;
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1) {
    throw new Error('seed.gray-tint.$value must be a finite number in [0, 1].');
  }
  return v;
}

function parseRadiusBaseToken(token, type) {
  if (type !== 'dimension') {
    throw new Error('seed.radius-base must have $type "dimension" with { value, unit: "px" }, or run `npx werewolf-ui theme --radius-base <preset|px>`.');
  }
  const v = token.$value;
  if (!isPlainObject(v) || typeof v.value !== 'number' || !Number.isFinite(v.value) || v.value < 0 || v.unit !== 'px') {
    throw new Error('seed.radius-base.$value must be a DTCG dimension { value, unit: "px" }, or run `npx werewolf-ui theme --radius-base <preset|px>`.');
  }
  if (!isPlainDecimal(v.value)) {
    throw new Error(`seed.radius-base.$value.value (${v.value}) must be a plain decimal number without scientific notation.`);
  }
  const ext = token.$extensions?.['dev.werewolf-ui'];
  if (isPlainObject(ext) && 'preset' in ext) {
    const preset = ext.preset;
    if (typeof preset !== 'string' || !RADIUS_PRESET_NAMES.includes(preset)) {
      throw new Error(`seed.radius-base preset must be one of ${RADIUS_PRESET_NAMES.join(', ')}, or remove $extensions["dev.werewolf-ui"].preset for a custom px radius.`);
    }
    const expected = RADIUS_PRESETS[preset].element;
    if (v.value !== expected) {
      throw new Error(`seed.radius-base.$value.value (${v.value}) must equal ${expected} for preset "${preset}". Update the value, remove $extensions["dev.werewolf-ui"].preset for a custom px radius, or run \`npx werewolf-ui theme --radius-base\`.`);
    }
    return preset;
  }
  return `${v.value}px`;
}

/** Parse and strictly validate a Design Tokens 2025.10 seed document into plain seed choices. */
export function parseSeedDocument(data, { ignoreFields = [] } = {}) {
  if (!isPlainObject(data) || !isPlainObject(data.seed) ||
      Object.keys(data).some((key) => key !== 'seed' && !key.startsWith('$'))) {
    throw new Error('Expected a DTCG seed document with a seed group.');
  }
  if ('density' in data.seed) {
    throw new Error('seed.density was removed: control height comes from the size prop (sm, md, lg, xl). Delete density from the seed file.');
  }
  const ignored = new Set(ignoreFields);
  const choices = {};
  for (const [field, token] of Object.entries(data.seed)) {
    if (field.startsWith('$')) continue;
    if (!SEED_FIELDS.includes(field)) throw new Error(`Unknown seed field "seed.${field}".`);
    if (ignored.has(field)) continue;
    if (!isPlainObject(token) || !Object.hasOwn(token, '$value')) {
      throw new Error(`seed.${field} requires a typed DTCG $value.`);
    }
    const type = token.$type ?? data.seed.$type;
    if (field === 'accent') choices.accent = parseAccentToken(token, type);
    else if (field === 'gray-tint') choices['gray-tint'] = parseGrayTintToken(token, type);
    else choices['radius-base'] = parseRadiusBaseToken(token, type);
  }
  return choices;
}

function updateExtensions(token, preset) {
  const ext = isPlainObject(token.$extensions) ? token.$extensions : {};
  const dev = isPlainObject(ext['dev.werewolf-ui']) ? { ...ext['dev.werewolf-ui'] } : {};
  if (preset !== undefined) {
    dev.preset = preset;
  } else {
    delete dev.preset;
  }
  const nextExt = { ...ext };
  if (Object.keys(dev).length > 0) nextExt['dev.werewolf-ui'] = dev;
  else delete nextExt['dev.werewolf-ui'];
  if (Object.keys(nextExt).length > 0) token.$extensions = nextExt;
  else delete token.$extensions;
}

/** Format one plain seed choice into a Design Tokens 2025.10 token object, preserving metadata on baseToken. */
export function formatSeedToken(field, value, baseToken) {
  const token = isPlainObject(baseToken) ? structuredClone(baseToken) : {};

  if (field === 'accent') {
    const hex = normalizeHex6(value);
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    token.$type = 'color';
    token.$value = {
      colorSpace: 'srgb',
      components: [round4(r / 255), round4(g / 255), round4(b / 255)],
      hex,
    };
    return token;
  }

  if (field === 'gray-tint') {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) {
      throw new TypeError(`seed.gray-tint must be a finite number in [0, 1], got ${JSON.stringify(value)}.`);
    }
    token.$type = 'number';
    token.$value = value;
    return token;
  }

  if (field === 'radius-base') {
    if (typeof value === 'string' && RADIUS_PRESET_NAMES.includes(value)) {
      token.$type = 'dimension';
      token.$value = { value: RADIUS_PRESETS[value].element, unit: 'px' };
      updateExtensions(token, value);
      return token;
    }
    const match = typeof value === 'string' ? /^(\d+(?:\.\d+)?|\.\d+)px$/.exec(value.trim()) : null;
    if (!match) {
      throw new TypeError(`seed.radius-base must be one of ${RADIUS_PRESET_NAMES.join(', ')} or a plain decimal px value, got ${JSON.stringify(value)}.`);
    }
    const num = Number(match[1]);
    if (!isPlainDecimal(num)) {
      throw new TypeError(`seed.radius-base value "${value}" must be a plain decimal number without scientific notation.`);
    }
    token.$type = 'dimension';
    token.$value = { value: num, unit: 'px' };
    updateExtensions(token, undefined);
    return token;
  }

  throw new TypeError(`Unknown seed field "${field}".`);
}

/** Format a plain seed choices map into a full Design Tokens 2025.10 seed document. */
export function formatSeedDocument(choices, template) {
  const doc = {};
  if (isPlainObject(template)) {
    for (const [k, v] of Object.entries(template)) {
      if (k.startsWith('$')) doc[k] = structuredClone(v);
    }
  }
  const seed = {};
  const templateSeed = isPlainObject(template?.seed) ? template.seed : {};
  for (const [k, v] of Object.entries(templateSeed)) {
    if (k.startsWith('$')) seed[k] = structuredClone(v);
    else if (SEED_FIELDS.includes(k) && !Object.hasOwn(choices ?? {}, k)) seed[k] = structuredClone(v);
  }
  for (const [field, value] of Object.entries(choices ?? {})) {
    seed[field] = formatSeedToken(field, value, templateSeed[field]);
  }
  doc.seed = seed;
  return doc;
}
