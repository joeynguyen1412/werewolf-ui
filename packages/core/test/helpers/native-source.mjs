import { parse } from '../../src/native/expr.mjs';
import { runtimeOwned } from '../../src/native/mapping/behaviors.mjs';
import { tokenReference } from '../../src/native/mapping/naming.mjs';
import { pressParts, withoutPressStates } from '../../src/native/mapping/press.mjs';

const MARKER = /^\/\/ werewolf:([a-zA-Z-]+)=([\w.+-]+)$/;

export const platforms = {
  swift: {
    tokenField: /^\s+public (?:let|var) (\w+): /gm,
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
  kotlin: {
    syntax: 'kotlin',
    tokenField: /^    val (\w+): /gm,
    tokenBody: (source) => {
      const at = source.indexOf('class WerewolfTokens');
      return at < 0 ? source : source.slice(at);
    },
    reference: /\bt\.([A-Za-z][A-Za-z0-9]*)\b/g,
    nilLiteral: 'null',
    hitArea: '.werewolfHitArea()',
    pressScale: 'rememberReduceMotion()',
    forbiddenScale: /scale[XY] = (?!scale\b)/,
    animation: /\btween\(/,
    reduceMotionAnimation: /\breduced\b/,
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

function codeOnly(line) {
  let out = '';
  let quote = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (!quote && character === '/' && line[index + 1] === '/') break;
    if (character === '"' && line[index - 1] !== '\\') quote = !quote;
    if (!quote) out += character;
  }
  return out;
}

function matchingClose(lines, openIndex) {
  let depth = 0;
  for (let index = openIndex; index < lines.length; index += 1) {
    for (const character of codeOnly(lines[index])) {
      if (character === '{') depth += 1;
      else if (character === '}') {
        depth -= 1;
        if (depth === 0) return index;
      }
    }
  }
  throw new Error(`Unbalanced block: ${lines[openIndex].trim()}`);
}

const KOTLIN_TYPE = String.raw`[A-Za-z0-9?<>]+`;

function whenAxis(line) {
  const named = new RegExp(String.raw`^val \w+(?:: ${KOTLIN_TYPE})? = when \((\w+)\) \{$`).exec(line);
  if (named) return named[1];
  const nested = /^when \((\w+)\) \{$/.exec(line);
  return nested ? nested[1] : null;
}

function armRhs(line) {
  const arrow = line.indexOf(' -> ');
  if (arrow < 0) throw new Error(`Cannot read generated line: ${line}`);
  return line.slice(arrow + 4);
}

function stripKotlinReturn(code) {
  return code.replace(/^return@\w+ /, '');
}

function parseKotlinStates(lines) {
  const branches = [];
  let base;
  for (let index = 0; index < lines.length; index += 1) {
    const marker = MARKER.exec(lines[index].trim());
    if (!marker || marker[1] !== 'state') continue;
    const state = marker[2];
    if (state === 'default') {
      const next = lines[index + 1];
      if (!next) throw new Error('State default has no expression.');
      base = stripKotlinReturn(next.trim());
      continue;
    }
    const condition = lines[index + 1]?.trim() ?? '';
    if (!/^if \(.+\) \{$/.test(condition)) throw new Error(`State ${state} is not followed by a condition.`);
    const code = lines[index + 2];
    if (!code) throw new Error(`State ${state} has no expression.`);
    branches.push({ state, code: stripKotlinReturn(code.trim()) });
  }
  if (base === undefined) throw new Error('State block has no default.');
  return { type: 'states', branches, base };
}

function parseKotlinWhen(lines) {
  const axis = whenAxis(lines[0].trim());
  if (!axis) throw new Error(`Cannot read generated line: ${lines[0].trim()}`);
  const close = matchingClose(lines, 0);
  const inner = lines.slice(1, close);
  const cases = [];
  let index = 0;
  while (index < inner.length) {
    const marker = MARKER.exec(inner[index].trim());
    if (!marker || marker[1] !== axis) {
      index += 1;
      continue;
    }
    const value = marker[2];
    const arm = inner[index + 1];
    if (!arm) throw new Error(`Variant ${value} has no arm.`);
    const rhs = armRhs(arm.trim());
    if (rhs === 'run {') {
      const runLines = inner.slice(index + 1);
      const runClose = matchingClose(runLines, 0);
      cases.push({ value, node: parseKotlinStates(runLines.slice(1, runClose)) });
      index += runClose + 2;
      continue;
    }
    if (rhs.startsWith('when (')) {
      const whenLines = [rhs, ...inner.slice(index + 2)];
      const whenClose = matchingClose(whenLines, 0);
      cases.push({ value, node: parseKotlinWhen(whenLines.slice(0, whenClose + 1)) });
      index += whenClose + 2;
      continue;
    }
    cases.push({ value, node: { type: 'return', code: rhs } });
    index += 2;
  }
  return { type: 'switch', axis, cases };
}

function parseKotlinSequence(lines) {
  const first = lines[0].trim();
  if (whenAxis(first)) return parseKotlinWhen(lines);
  if (new RegExp(String.raw`^val \w+(?:: ${KOTLIN_TYPE})? = run \{$`).test(first)) {
    const close = matchingClose(lines, 0);
    return parseKotlinStates(lines.slice(1, close));
  }
  const leaf = new RegExp(String.raw`^val \w+(?:: ${KOTLIN_TYPE})? = (.+)$`).exec(first);
  if (leaf) return { type: 'return', code: leaf[1] };
  throw new Error(`Cannot read generated line: ${first}`);
}

function parseSequence(lines, config) {
  if (config.syntax === 'kotlin') return parseKotlinSequence(lines);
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
  const type = binding.type ?? (String(binding.token).startsWith('duration-') ? 'duration' : undefined);
  return [tokenReference(binding.token, { platform, type })];
}

export function boundReferences(ir, platform) {
  const bound = new Set();
  for (const combination of ir.combinations) {
    const selection = Object.fromEntries(Object.entries(combination).filter(([key]) => key !== 'state' && key !== 'bindings'));
    for (const binding of combination.bindings) {
      if (runtimeOwned(ir, binding, platform)) continue;
      for (const reference of expectedReferences(binding, selection, platform)) bound.add(reference);
    }
  }
  if (ir.behavior?.pulse) bound.add(tokenReference(ir.behavior.pulse.duration, { platform, type: 'duration' }));
  return bound;
}

function literalProblems(source) {
  const problems = [];
  const stripped = source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((line) => line.replace(/\/\/.*$/, '').replace(/#available\([^)]*\)/g, ''))
    .join('\n');
  if (/#[0-9A-Fa-f]{3,8}\b/.test(stripped) || /Color\(\s*0x/i.test(stripped) || /\b0x[0-9A-Fa-f]{3,8}\b/.test(stripped)) {
    problems.push('hardcoded color');
  }
  for (const line of stripped.split('\n')) {
    for (const match of line.matchAll(/(?<![A-Za-z_.$\d])(\d+(?:\.\d+)?)(f)?\b/g)) {
      const value = match[1];
      if (value === '0' || value === '1') continue;
      const before = line.slice(0, match.index).trimEnd();
      const after = line.slice(match.index + match[0].length).trimStart();
      if (/[*/+-]$/.test(before) || /^[*/+-]/.test(after)) continue;
      if (/:\s*(Double|Float|Int)\s*=$/.test(before)) continue;
      problems.push(`unlisted number ${match[0]}`);
    }
  }
  return problems;
}

function componentIsInteractive(ir) {
  return Boolean(pressParts(ir).size > 0 || ir.props?.onPress || ir.behavior?.toggle || ir.behavior?.clear || ir.behavior?.reveal || ir.props?.onValueChange || ir.props?.onSelect || ir.props?.onReactionToggle || ir.props?.onRetry);
}

// A Compose item whose selection mark slides keeps its layout at the size the list draws it: Compose widens the
// touch bounds of a smaller selectable to the 48dp minimum touch target, so it needs no werewolfHitArea.
function hasSlidingMark(ir) {
  const visit = (node) => Boolean(node && (node.slides || (node.children ?? []).some(visit)));
  return ir.selectSlides === true || visit(ir.structure?.root) || visit(ir.structure?.item);
}

function drawnParts(ir) {
  const parts = new Set();
  const visit = (node, isRoot) => {
    if (!node) return;
    const name = node.when?.split('=')[0];
    if (name && !ir.props?.[name]) return;
    const part = node.part ?? (isRoot ? 'root' : null);
    if (part) parts.add(part);
    for (const child of node.children ?? []) visit(child, false);
  };
  visit(ir.structure?.root, true);
  visit(ir.structure?.item, false);
  return parts;
}

export function checkOutputRules(source, original, platform) {
  const ir = withoutPressStates(original);
  const config = platformConfig(platform);
  const problems = [];
  const interactive = componentIsInteractive(ir);
  // SortableList puts werewolfHitArea on each drag handle in WerewolfSortableListRuntime, not the whole list container.
  if (interactive && !source.includes(config.hitArea) && !ir.behavior?.sort && !(platform === 'kotlin' && hasSlidingMark(ir)) && !(platform === 'swift' && ir.name === 'tabs' && source.includes('.werewolfHitArea(horizontal: true, vertical: false)'))) problems.push(`interactive root without ${config.hitArea}`);
  if (!interactive && source.includes(config.hitArea)) problems.push(`a non-interactive root calls ${config.hitArea}`);
  const drawn = drawnParts(ir);
  const scales = ir.combinations.some((combination) => combination.bindings.some((binding) => binding.property === 'scale' && drawn.has(binding.part)));
  if (scales && !source.includes(config.pressScale)) problems.push(`scale binding without ${config.pressScale}`);
  if (config.forbiddenScale.test(source)) problems.push('press scale bypasses the reduce-motion helper');
  for (const line of source.split('\n')) {
    if (config.animation.test(line) && !config.reduceMotionAnimation.test(line)) problems.push(`animation without the reduce-motion helper: ${line.trim()}`);
  }
  problems.push(...literalProblems(source));
  return problems;
}
