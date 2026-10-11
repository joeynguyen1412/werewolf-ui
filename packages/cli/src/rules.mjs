import { WerewolfError } from '../../core/src/errors.mjs';

const START = '<!-- werewolf:start -->';
const END = '<!-- werewolf:end -->';
export const newlineFor = text => text.includes('\r\n') ? '\r\n' : text.includes('\r') ? '\r' : '\n';

export function managedInstructions() {
  return [
    '## Werewolf',
    '',
    'Follow .agents/skills/werewolf-design/SKILL.md for Werewolf composition rules.',
    'Component specs are draft. Check their props and accessibility contracts before use.',
    'Run npx werewolf-ui init to initialize tokens and agent rules.',
    'Run npx werewolf-ui --help to check the commands supported by this package.',
    'Use public alias tokens. Dark is the default theme. Preserve the existing seed.',
    'The add, theme, lint and MCP commands are planned for later tasks.',
  ].join('\n');
}

export function updateManagedBlock(before) {
  const text = before?.toString('utf8') ?? '';
  if (before && !Buffer.from(text).equals(before)) throw new WerewolfError('WW_CONFLICT', 'AGENTS.md must contain valid UTF-8. Convert it explicitly before running npx werewolf-ui init.');
  const newline = newlineFor(text);
  const block = [START, managedInstructions(), END].join('\n').replaceAll('\n', newline);
  const start = text.indexOf(START);
  const end = text.indexOf(END);
  if (start === -1 && end === -1) return Buffer.from(text + (text && !text.endsWith(newline) ? newline : '') + (text ? newline : '') + block + newline);
  const standalone = (offset, marker) => (offset === 0 || /[\r\n\uFEFF]/.test(text[offset - 1]))
    && (offset + marker.length === text.length || /[\r\n]/.test(text[offset + marker.length]));
  if (start === -1 || end < start || !standalone(start, START) || !standalone(end, END)
    || text.indexOf(START, start + START.length) !== -1 || text.indexOf(END, end + END.length) !== -1) {
    throw new WerewolfError('WW_CONFLICT', 'AGENTS.md has incomplete or duplicate Werewolf markers. Repair the werewolf:start and werewolf:end block before running npx werewolf-ui init.');
  }
  return Buffer.from(text.slice(0, start) + block + text.slice(end + END.length));
}

export function cursorInstructions() {
  return Buffer.from(['---', 'description: Werewolf tokens and component rules', 'alwaysApply: true', '---', '', managedInstructions(), ''].join('\n'));
}
