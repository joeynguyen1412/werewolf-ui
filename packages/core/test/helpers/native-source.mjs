import { parse } from '../../src/native/expr.mjs';
import { tokenReference } from '../../src/native/mapping/naming.mjs';

const MARKER = /^\/\/ werewolf:([a-z-]+)=([\w.-]+)$/;

export const platforms = {
  swift: {
    tokenField: /^\s+public let (\w+): /gm,
    tokenBody: (source) => source.slice(source.indexOf('public struct WerewolfTokens')),
    reference: /\bt\.([A-Za-z][A-Za-z0-9]*)\b/g,
    switchLine: /^switch (\w+) \{$/,
    ifLine: /^if (.+) \{$/,
    returnLine: /^return (.+)$/,
    nilLiteral: 'nil',
    hitArea: '.werewolfHitArea()',
    pressScale: '.werewolfPressScale(',
    forbiddenScale: /\.scaleEffect\(/,
    animation: /\.animation\(/,
    reduceMotionAnimation: /motion\.animation\(/,
  },
};

export function registerPlatform(name, config) {
  platforms[name] = config;
}

function platformConfig(platform) {
  const config = platforms[platform];
  if (!config) throw new Error(`No source rules for platform ${platform}.`);
  return config;
}

const indentOf = (line) => line.length - line.trimStart().length;

function parseSequence(lines, config) {
  const first = lines[0].trim();
  const returned = config.returnLine.exec(first);
  if (returned) return { type: 'return', code: returned[1] };
  const switched = config.switchLine.exec(first);
  if (switched) return parseSwitch(lines, switched[1], config);
  if (MARKER.exec(first)?.[1] === 'state') return parseStates(lines, config);
  throw new Error(`Cannot read generated line: ${first}`);
}

function parseSwitch(lines, axis, config) {
  const level = indentOf(lines[0]);
  const end = lines.findIndex((line, index) => index > 0 && indentOf(line) === level && line.trim() === '}');
  const inner = lines.slice(1, end);
  const cases = [];
  let current;
  for (const line of inner) {
    const marker = indentOf(line) === level && MARKER.exec(line.trim());
    if (marker && marker[1] === axis) {
      current = { value: marker[2], lines: [] };
      cases.push(current);
    } else if (current && indentOf(line) > level && !/^case .*:$/.test(line.trim())) {
      current.lines.push(line);
    } else if (current && /^case .*:$/.test(line.trim()) && indentOf(line) === level) {
      current.caseLine = line.trim();
    }
  }
  return { type: 'switch', axis, cases: cases.map((entry) => ({ value: entry.value, node: parseSequence(entry.lines, config) })) };
}

function parseStates(lines, config) {
  const branches = [];
  let base;
  for (let index = 0; index < lines.length; index += 1) {
    const marker = MARKER.exec(lines[index].trim());
    if (!marker || marker[1] !== 'state') continue;
    const state = marker[2];
    if (state === 'default') {
      base = config.returnLine.exec(lines[index + 1].trim())[1];
      continue;
    }
    if (!config.ifLine.test(lines[index + 1].trim())) throw new Error(`State ${state} is not followed by a condition.`);
    branches.push({ state, code: config.returnLine.exec(lines[index + 2].trim())[1] });
  }
  return { type: 'states', branches, base };
}

export function propertyBlocks(source, platform) {
  const config = platformConfig(platform);
  const lines = source.split('\n');
  const blocks = new Map();
  for (let index = 0; index < lines.length; index += 1) {
    const marker = MARKER.exec(lines[index].trim());
    if (!marker || marker[1] !== 'property') continue;
    const open = indentOf(lines[index]) - 4;
    const body = [];
    for (let next = index + 1; next < lines.length; next += 1) {
      if (lines[next].trim() === '}' && indentOf(lines[next]) === open) break;
      body.push(lines[next]);
    }
    blocks.set(marker[2], parseSequence(body, config));
  }
  return blocks;
}

export function evaluate(node, selection, state) {
  if (node.type === 'return') return node.code;
  if (node.type === 'switch') {
    const branch = node.cases.find((candidate) => candidate.value === String(selection[node.axis]));
    if (!branch) throw new Error(`No branch for ${node.axis}=${selection[node.axis]}.`);
    return evaluate(branch.node, selection, state);
  }
  const active = state.split('+');
  const hit = node.branches.find((branch) => branch.state.split('+').every((atom) => active.includes(atom)));
  return hit ? hit.code : node.base;
}

export function tokenReferences(source, platform) {
  const config = platformConfig(platform);
  const found = new Set();
  for (const line of source.split('\n')) {
    const code = line.replace(/\/\/.*$/, '');
    for (const match of code.matchAll(config.reference)) found.add(`t.${match[1]}`);
  }
  return found;
}

export function tokenFields(tokensSource, platform) {
  const config = platformConfig(platform);
  return new Set([...config.tokenBody(tokensSource).matchAll(config.tokenField)].map((match) => `t.${match[1]}`));
}

export function expressionReferences(expr, selection, platform) {
  const names = [];
  const visit = (node) => {
    if (node.type === 'token') names.push(node.raw);
    for (const child of [node.arg, node.left, node.right]) if (child) visit(child);
  };
  visit(parse(expr));
  return names.map((raw) => tokenReference(raw.replace(/\$\{(\w+)\}/g, (_, prop) => selection[prop]), { platform }));
}

export function expectedReferences(binding, selection, platform) {
  if (binding.expr) return expressionReferences(binding.expr, selection, platform);
  return [tokenReference(binding.token, { platform })];
}

export function boundReferences(ir, platform) {
  const bound = new Set();
  for (const combination of ir.combinations) {
    const selection = Object.fromEntries(Object.entries(combination).filter(([key]) => key !== 'state' && key !== 'bindings'));
    for (const binding of combination.bindings) {
      for (const reference of expectedReferences(binding, selection, platform)) bound.add(reference);
    }
  }
  return bound;
}

export function checkOutputRules(source, ir, platform) {
  const config = platformConfig(platform);
  const problems = [];
  const interactive = Boolean(ir.props?.onPress);
  if (interactive && !source.includes(config.hitArea)) problems.push(`interactive root without ${config.hitArea}`);
  if (!interactive && source.includes(config.hitArea)) problems.push(`a non-interactive root calls ${config.hitArea}`);
  const scales = ir.combinations.some((combination) => combination.bindings.some((binding) => binding.property === 'scale'));
  if (scales && !source.includes(config.pressScale)) problems.push(`scale binding without ${config.pressScale}`);
  if (config.forbiddenScale.test(source)) problems.push('press scale bypasses the reduce-motion helper');
  for (const line of source.split('\n')) {
    if (config.animation.test(line) && !config.reduceMotionAnimation.test(line)) problems.push(`animation without the reduce-motion helper: ${line.trim()}`);
  }
  return problems;
}
