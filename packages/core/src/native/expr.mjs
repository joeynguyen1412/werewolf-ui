const TOKEN_NAME = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const SEGMENT = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PREC = { '+': 1, '-': 1, '*': 2, '/': 2 };

export class ExprError extends Error {
  constructor(reason, message) {
    super(message);
    this.name = 'ExprError';
    this.reason = reason;
  }
}

export function parse(source) {
  if (typeof source !== 'string') throw new ExprError('syntax', 'Expression must be a string.');
  const lexemes = lex(source);
  let index = 0;
  const peek = () => lexemes[index];
  const take = () => lexemes[index++];

  function parseAdd() {
    let left = parseMul();
    while (peek().type === 'op' && (peek().op === '+' || peek().op === '-')) {
      const op = take().op;
      left = { type: 'binary', op, left, right: parseMul() };
    }
    return left;
  }

  function parseMul() {
    let left = parseUnary();
    while (peek().type === 'op' && (peek().op === '*' || peek().op === '/')) {
      const op = take().op;
      left = { type: 'binary', op, left, right: parseUnary() };
    }
    return left;
  }

  function parseUnary() {
    if (peek().type === 'op' && peek().op === '-') {
      take();
      return { type: 'unary', op: '-', arg: parseUnary() };
    }
    if (peek().type === 'op' && peek().op === '+') throw new ExprError('syntax', 'Unary plus is outside the grammar.');
    return parsePrimary();
  }

  function parsePrimary() {
    const lexeme = peek();
    if (lexeme.type === 'number') {
      take();
      return { type: 'number', value: lexeme.value };
    }
    if (lexeme.type === 'token') {
      take();
      return { type: 'token', raw: lexeme.raw };
    }
    if (lexeme.type === 'op' && lexeme.op === '(') {
      take();
      const inner = parseAdd();
      if (!(peek().type === 'op' && peek().op === ')')) throw new ExprError('syntax', 'Missing closing parenthesis.');
      take();
      return inner;
    }
    throw new ExprError('syntax', 'Expected a number, a token or a parenthesis.');
  }

  const ast = parseAdd();
  if (peek().type !== 'eof') throw new ExprError('syntax', 'Unexpected input after the expression.');
  return ast;
}

export function evaluate(source, options = {}) {
  const { tokens, props } = readOptions(options);
  return evalNode(parse(source), tokens, props);
}

export function emit(source, options = {}) {
  if (options.platform !== 'swift' && options.platform !== 'kotlin') {
    throw new ExprError('platform', 'Platform must be swift or kotlin.');
  }
  const { tokens, props } = readOptions(options);
  return emitNode(parse(source), tokens, props, 0, false);
}

function readOptions(options) {
  const tokens = options.tokens ?? {};
  const props = options.props ?? {};
  if (!isRecord(tokens) || !isRecord(props)) throw new ExprError('syntax', 'tokens and props must be objects.');
  return { tokens, props };
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function evalNode(node, tokens, props) {
  if (node.type === 'number') return node.value;
  if (node.type === 'token') return resolve(node.raw, tokens, props).value;
  if (node.type === 'unary') return -evalNode(node.arg, tokens, props);
  const left = evalNode(node.left, tokens, props);
  const right = evalNode(node.right, tokens, props);
  if (node.op === '+') return left + right;
  if (node.op === '-') return left - right;
  if (node.op === '*') return left * right;
  if (right === 0) throw new ExprError('division-by-zero', 'Division by zero.');
  return left / right;
}

function emitNode(node, tokens, props, parentPrec, right) {
  if (node.type === 'number') return Number.isInteger(node.value) ? String(node.value) : String(node.value);
  if (node.type === 'token') return reference(resolve(node.raw, tokens, props).name);
  if (node.type === 'unary') {
    const arg = node.arg.type === 'number' || node.arg.type === 'token'
      ? emitNode(node.arg, tokens, props, 0, false)
      : `(${emitNode(node.arg, tokens, props, 0, false)})`;
    const body = `-${arg}`;
    return parentPrec > 0 ? `(${body})` : body;
  }
  const prec = PREC[node.op];
  const body = `${emitNode(node.left, tokens, props, prec, false)} ${node.op} ${emitNode(node.right, tokens, props, prec, true)}`;
  return prec < parentPrec || (right && prec === parentPrec) ? `(${body})` : body;
}

function resolve(raw, tokens, props) {
  let name = '';
  for (let i = 0; i < raw.length;) {
    if (raw.startsWith('${', i)) {
      const end = raw.indexOf('}', i + 2);
      const prop = raw.slice(i + 2, end);
      if (!Object.hasOwn(props, prop)) throw new ExprError('unknown-prop', `Unknown prop ${prop}.`);
      const value = props[prop];
      if (typeof value !== 'string' || !SEGMENT.test(value)) {
        throw new ExprError('prop-value', `Prop ${prop} must be a lowercase token segment.`);
      }
      name += value;
      i = end + 1;
      continue;
    }
    name += raw[i];
    i += 1;
  }
  if (!TOKEN_NAME.test(name)) throw new ExprError('syntax', `Invalid token name ${name}.`);
  if (!Object.hasOwn(tokens, name)) throw new ExprError('unknown-token', `Unknown token ${name}.`);
  const value = tokens[name];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ExprError('token-value', `Token ${name} must be a finite number.`);
  }
  return { name, value };
}

function reference(name) {
  return `t.${name.replace(/-([a-z0-9])/g, (_, letter) => letter.toUpperCase())}`;
}

function lex(source) {
  const out = [];
  let i = 0;
  while (i < source.length) {
    while (i < source.length && /\s/.test(source[i])) i += 1;
    if (i >= source.length) break;
    const c = source[i];
    if (c === '(' || c === ')' || c === '+' || c === '*' || c === '/' || c === '-') {
      out.push({ type: 'op', op: c });
      i += 1;
      continue;
    }
    if (c >= '0' && c <= '9') {
      out.push({ type: 'number', value: readNumber() });
      continue;
    }
    if (isIdentStart(c) || (c === '$' && source[i + 1] === '{')) {
      out.push({ type: 'token', raw: readToken() });
      continue;
    }
    throw new ExprError('syntax', `Unexpected character ${JSON.stringify(c)}.`);
  }
  out.push({ type: 'eof' });
  return out;

  function readNumber() {
    const start = i;
    while (i < source.length && isDigit(source[i])) i += 1;
    if (source[i] === '.') {
      i += 1;
      if (!isDigit(source[i])) throw new ExprError('syntax', 'A number cannot end with a dot.');
      while (i < source.length && isDigit(source[i])) i += 1;
      if (source[i] === '.') throw new ExprError('syntax', 'A number cannot contain two dots.');
    }
    return Number(source.slice(start, i));
  }

  function readToken() {
    let raw = '';
    while (i < source.length) {
      const c = source[i];
      if (isIdentChar(c)) {
        raw += c;
        i += 1;
        continue;
      }
      if (c === '-' && (isIdentChar(source[i + 1]) || (source[i + 1] === '$' && source[i + 2] === '{'))) {
        raw += c;
        i += 1;
        continue;
      }
      if (c === '$' && source[i + 1] === '{') {
        const start = i;
        i += 2;
        if (!isIdentStart(source[i])) throw new ExprError('syntax', 'A prop placeholder needs a name.');
        while (isIdentChar(source[i])) i += 1;
        if (source[i] !== '}') throw new ExprError('syntax', 'A prop placeholder must close.');
        i += 1;
        raw += source.slice(start, i);
        continue;
      }
      break;
    }
    return raw;
  }
}

function isDigit(c) {
  return c >= '0' && c <= '9';
}

function isIdentStart(c) {
  return (c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z');
}

function isIdentChar(c) {
  return isIdentStart(c) || isDigit(c);
}
