import path from 'node:path';
import { WerewolfError } from '../../core/src/errors.mjs';
import { newlineFor } from './rules.mjs';

const cssError = message => new WerewolfError('WW_CSS_IMPORT', `${message} Edit the configured CSS before running npx werewolf-ui init.`, { exitCode: 2 });

function skipComment(text, offset) {
  const end = text.indexOf('*/', offset + 2);
  if (end === -1) throw cssError('Unclosed CSS comment.');
  return end + 2;
}

function skipString(text, offset) {
  const quote = text[offset];
  for (let index = offset + 1; index < text.length; index++) {
    if (text[index] === '\\') { index++; continue; }
    if (text[index] === quote) return index + 1;
  }
  throw cssError('Unclosed CSS string.');
}

function endOfImport(text, offset) {
  for (let index = offset; index < text.length; index++) {
    if (text.startsWith('/*', index)) { index = skipComment(text, index) - 1; continue; }
    if (text[index] === '"' || text[index] === "'") { index = skipString(text, index) - 1; continue; }
    if (text[index] === ';') return index + 1;
    if ('{}'.includes(text[index])) break;
  }
  throw cssError('CSS @import needs a terminating semicolon.');
}

function importSource(statement) {
  let clean = '';
  for (let index = 0; index < statement.length;) {
    if (statement.startsWith('/*', index)) { index = skipComment(statement, index); clean += ' '; }
    else if (statement[index] === '"' || statement[index] === "'") {
      const end = skipString(statement, index);
      clean += statement.slice(index, end);
      index = end;
    } else clean += statement[index++];
  }
  const match = /^@import\s+(?:"([^"\\]+)"|'([^'\\]+)'|url\(\s*(?:"([^"\\]+)"|'([^'\\]+)'|([^\s"'\\)]+))\s*\))/i.exec(clean);
  if (!match) throw cssError('Unsupported CSS import syntax. Use a quoted path or url() without escaped characters.');
  return { source: match[1] ?? match[2] ?? match[3] ?? match[4] ?? match[5], qualifiers: clean.slice(match[0].length, -1).trim() };
}

/** Scan only top-level import statements, ignoring strings and comments. */
function importsIn(text) {
  const imports = [];
  let depth = 0;
  let rulesStarted = false;
  for (let index = 0; index < text.length; index++) {
    if (text.startsWith('/*', index)) { index = skipComment(text, index) - 1; continue; }
    if (depth === 0 && /\s|\uFEFF/.test(text[index])) continue;
    if (depth === 0 && /^@(?:charset|layer)\b[^;{}]*;/i.test(text.slice(index))) {
      index += /^@(?:charset|layer)\b[^;{}]*;/i.exec(text.slice(index))[0].length - 1;
      continue;
    }
    if (depth === 0 && /^@import(?=\s|\/\*)/i.test(text.slice(index))) {
      if (rulesStarted) throw cssError('CSS imports must precede style rules and block at-rules.');
      const end = endOfImport(text, index);
      imports.push({ start: index, end, ...importSource(text.slice(index, end)) });
      index = end - 1;
      continue;
    }
    if (depth === 0) rulesStarted = true;
    if (text[index] === '"' || text[index] === "'") { index = skipString(text, index) - 1; continue; }
    if (text[index] === '{') depth++;
    if (text[index] === '}') depth--;
    if (depth < 0) throw cssError('Unexpected closing CSS brace.');
  }
  if (depth !== 0) throw cssError('Unclosed CSS block.');
  return imports;
}

function insertionOffset(text, end) {
  let index = end;
  for (;;) {
    while (text[index] === ' ' || text[index] === '\t') index++;
    if (!text.startsWith('/*', index)) break;
    index = skipComment(text, index);
  }
  if (text.startsWith('\r\n', index)) return index + 2;
  if (text[index] === '\n' || text[index] === '\r') return index + 1;
  return end;
}

export function insertThemeImport({ before, css, output }) {
  const text = before.toString('utf8');
  if (!Buffer.from(text).equals(before)) throw cssError('Configured CSS must contain valid UTF-8.');
  const imports = importsIn(text);
  const styling = imports.filter(item => item.source === 'tailwindcss');
  if (styling.length !== 1 || styling[0].qualifiers) throw cssError('Expected exactly one unconditional @import "tailwindcss"; at top level.');
  const relative = path.posix.relative(path.posix.dirname(css), output);
  const specifier = relative.startsWith('.') ? relative : './' + relative;
  if (/["\\\r\n]/.test(specifier)) throw cssError('The output path cannot be represented as a quoted CSS import.');
  const existing = imports.filter(item => item !== styling[0] && !/^(?:\/|[a-z][a-z\d+.-]*:)/i.test(item.source)
    && path.posix.normalize(path.posix.join(path.posix.dirname(css), item.source)) === output);
  if (existing.length > 1 || existing.some(item => item.start < styling[0].end || item.qualifiers)) throw cssError('Move the single unconditional Werewolf import after the styling import, and remove duplicates.');
  if (existing.length) return Buffer.from(before);
  const newline = newlineFor(text);
  const offset = insertionOffset(text, styling[0].end);
  const separator = offset === styling[0].end ? newline : '';
  return Buffer.from(text.slice(0, offset) + separator + `@import "${specifier}";` + newline + text.slice(offset));
}
