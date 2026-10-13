import path from 'node:path';
import { createCore } from '../../core/src/index.mjs';
import { WerewolfError } from '../../core/src/errors.mjs';
import { detectProject } from './project.mjs';
import { init } from './commands/init.mjs';
import { add } from './commands/add.mjs';
import { theme } from './commands/theme.mjs';
import { tokensBuild } from './commands/tokens-build.mjs';
import { lint } from './commands/lint.mjs';
import { mcp } from './commands/mcp.mjs';
import { checkCancellation } from '../../core/src/project-files.mjs';
import { writeOutput } from './output.mjs';

const HELP = [
  'Werewolf CLI (local alpha)',
  'Usage: npx werewolf-ui --help | --version [--yes] [--json]',
  '       npx werewolf-ui init [--cwd <path>] [--css <path>] [--seed <path>] [--output <path>]',
  '         [--package-manager npm|pnpm|yarn|bun] [--overwrite <managed-path>] [--yes] [--json]',
  'Init creates tokens and agent rules. Edited files conflict; --yes does not overwrite them.',
  '       npx werewolf-ui add <name...> [--cwd <path>] [--package-manager npm|pnpm|yarn|bun]',
  '         [--overwrite <component-path>] [--yes] [--json]',
  'Add preserves custom themes and refuses differing components without explicit overwrite.',
  '       npx werewolf-ui theme [--accent <hex>] [--gray-tint <0..1>] [--radius-base <preset|px>]',
  '         [--cwd <path>] [--overwrite <generated-path>] [--yes] [--json]',
  'Theme preserves omitted choices and seed metadata. Edited CSS requires explicit overwrite.',
  '       npx werewolf-ui lint [paths...] [--cwd <path>] [--fix] [--yes] [--json]',
  'Lint checks static styling. --fix applies proven edits; ambiguous errors remain diagnostics.',
  '       npx werewolf-ui mcp [--cwd <path>] [--yes] [--json]',
  'MCP uses the current directory by default. Select an existing directory; init is optional.',
  'MCP stdout is protocol traffic even with --json. Startup errors use stderr.',
  '       npx werewolf-ui tokens build [--platform web|ios|android] --out <relative-directory>',
  '         [--cwd <path>] [--overwrite <artifact-path>] [--yes] [--json]',
  'Tokens build exports selected artifacts and JSON without changing the seed. Default: web.',
  'Docs command is planned.',
].join('\n');
const OPTIONS = { '--cwd': 'cwd', '--css': 'css', '--seed': 'seed', '--output': 'output', '--package-manager': 'packageManager' };

const THEME_OPTIONS = { '--accent': 'accent', '--gray-tint': 'gray-tint', '--radius-base': 'radius-base' };

function parseArguments(argv) {
  const args = argv.filter(arg => arg !== '--yes' && arg !== '--json');
  const command = args[0] === '--version' ? 'version' : args[0] === '--help' || args[0] === '-h' || !args.length ? 'help' : args[0];
  if (['help', 'version'].includes(command) && args.length <= 1 && (!args.length || args[0].startsWith('-'))) return { command };
  if (!['init', 'add', 'theme', 'lint', 'mcp', 'tokens'].includes(command)) throw new WerewolfError('WW_COMMAND', `Unsupported command or arguments: ${args.join(' ')}. Run npx werewolf-ui --help.`, { exitCode: 2 });
  if (command === 'tokens') return parseTokenArguments(args.slice(1));
  const options = { command, overrides: {}, overwrite: [], names: [], choices: {}, paths: [], fix: false };
  const seen = new Set();
  for (let index = 1; index < args.length; index++) {
    const flag = args[index];
    if (command === 'mcp' && flag !== '--cwd') throw new WerewolfError('WW_ARGUMENT', `Unknown mcp option: ${flag}. Run npx werewolf-ui --help.`, { exitCode: 2 });
    if (command === 'lint') {
      if (!flag.startsWith('-')) { options.paths.push(flag); continue; }
      if (!['--cwd', '--fix'].includes(flag) || seen.has(flag)) throw new WerewolfError('WW_ARGUMENT', `Unknown or repeated lint option: ${flag}. Run npx werewolf-ui --help.`, { exitCode: 2 });
      seen.add(flag);
      if (flag === '--fix') { options.fix = true; continue; }
      const value = args[++index];
      if (!value || value.startsWith('-')) throw new WerewolfError('WW_ARGUMENT', '--cwd requires one directory.', { exitCode: 2 });
      options.cwd = value;
      continue;
    }
    if (command === 'add' && !flag.startsWith('-')) { options.names.push(flag); continue; }
    if (command === 'add' && !['--cwd', '--package-manager', '--overwrite'].includes(flag)) throw new WerewolfError('WW_ARGUMENT', `Unknown add option: ${flag}. Run npx werewolf-ui --help.`, { exitCode: 2 });
    if (command === 'theme' && !['--cwd', '--overwrite', ...Object.keys(THEME_OPTIONS)].includes(flag)) throw new WerewolfError('WW_ARGUMENT', `Unknown theme option: ${flag}. Run npx werewolf-ui --help.`, { exitCode: 2 });
    if (!Object.hasOwn(OPTIONS, flag) && !(command === 'theme' && Object.hasOwn(THEME_OPTIONS, flag)) && flag !== '--overwrite') throw new WerewolfError('WW_ARGUMENT', `Unknown ${command} option: ${flag}. Run npx werewolf-ui --help.`, { exitCode: 2 });
    const value = args[++index];
    if (!value || value.startsWith('--') || (flag !== '--overwrite' && seen.has(flag))) throw new WerewolfError('WW_ARGUMENT', `${flag} needs one explicit value and cannot be repeated.`, { exitCode: 2 });
    seen.add(flag);
    if (flag === '--overwrite') options.overwrite.push(value);
    else if (flag === '--cwd') options.cwd = value;
    else if (command === 'theme') options.choices[THEME_OPTIONS[flag]] = flag === '--gray-tint' ? (value.trim() ? Number(value) : NaN) : value;
    else options.overrides[OPTIONS[flag]] = value;
  }
  if (command === 'add' && !options.names.length) throw new WerewolfError('WW_ARGUMENT', 'Choose one or more components: npx werewolf-ui add button input.', { exitCode: 2 });
  if (command === 'theme' && !Object.keys(options.choices).length) throw new WerewolfError('WW_ARGUMENT', 'Choose at least one theme option: npx werewolf-ui theme --accent \"<hex>\".', { exitCode: 2 });
  return options;
}

function parseTokenArguments(args) {
  if (args[0] !== 'build') throw new WerewolfError('WW_ARGUMENT', 'Use npx werewolf-ui tokens build --out <path>.', { exitCode: 2 });
  const options = { command: 'tokens build', platform: 'web', overwrite: [] };
  const fields = { '--cwd': 'cwd', '--platform': 'platform', '--out': 'out' };
  const seen = new Set();
  for (let index = 1; index < args.length; index++) {
    const flag = args[index];
    if (!Object.hasOwn(fields, flag) && flag !== '--overwrite') throw new WerewolfError('WW_ARGUMENT', `Unknown tokens build option: ${flag}. Run npx werewolf-ui --help.`, { exitCode: 2 });
    const value = args[++index];
    if (!value?.trim() || value.startsWith('-') || (flag !== '--overwrite' && seen.has(flag))) throw new WerewolfError('WW_ARGUMENT', `${flag} needs one explicit value and cannot be repeated.`, { exitCode: 2 });
    seen.add(flag);
    if (flag === '--overwrite') options.overwrite.push(value);
    else options[fields[flag]] = value;
  }
  if (!['web', 'ios', 'android'].includes(options.platform)) throw new WerewolfError('WW_PLATFORM', 'Choose --platform web, ios or android.', { exitCode: 2 });
  if (!options.out) throw new WerewolfError('WW_ARGUMENT', 'Choose a project-relative directory: npx werewolf-ui tokens build --out <path>.', { exitCode: 2 });
  return options;
}

async function dispatch(options, io) {
  if (options.command === 'help') return { help: HELP };
  if (options.command === 'version') return { version: io.version ?? '0.1.0-alpha.0' };
  if (options.command === 'lint') checkCancellation(io.signal);
  if (options.command === 'mcp') {
    const core = io.core ?? await createCore({ dataUrl: io.dataUrl ?? new URL('../data/manifest.json', import.meta.url) });
    return mcp({ core, projectRoot: path.resolve(io.cwd ?? process.cwd(), options.cwd ?? '.') }, io);
  }
  const project = await detectProject({ cwd: path.resolve(io.cwd ?? process.cwd(), options.cwd ?? '.'), overrides: options.overrides });
  const core = io.core ?? await createCore({ dataUrl: io.dataUrl ?? new URL('../data/manifest.json', import.meta.url) });
  if (options.command === 'tokens build') return tokensBuild({ project, core, platform: options.platform, out: options.out, overwrite: options.overwrite }, io);
  if (options.command === 'lint') return lint({ project, core, paths: options.paths, fix: options.fix }, io);
  if (options.command === 'add') return add({ project, core, names: options.names, overwrite: options.overwrite }, io);
  if (options.command === 'theme') return theme({ project, core, choices: options.choices, overwrite: options.overwrite }, io);
  return init({ project, core, overwrite: options.overwrite });
}

/** No process output in test mode. Streams, if supplied, receive one serialized result. */
export async function runCli(argv, io = {}) {
  let command = argv.find(arg => !['--yes', '--json'].includes(arg)) ?? 'help';
  if (command === 'tokens' && argv.filter(arg => !['--yes', '--json'].includes(arg))[1] === 'build') command = 'tokens build';
  let result;
  let exitCode = 0;
  try {
    const options = parseArguments(argv);
    command = options.command;
    const data = await dispatch(options, io);
    if (command === 'mcp') return { exitCode: data.exitCode, streaming: true };
    result = { schemaVersion: 1, command, ok: true, data, diagnostics: [] };
    if (command === 'lint') {
      result.diagnostics = result.data.diagnostics;
      delete result.data.diagnostics;
      exitCode = result.diagnostics.some(item => item.severity === 'error' || item.code === 'WW_TRUNCATED') ? 1 : 0;
      result.ok = exitCode === 0;
    }
  } catch (cause) {
    exitCode = cause instanceof WerewolfError ? cause.exitCode : 1;
    result = { schemaVersion: 1, command, ok: false, data: null,
      diagnostics: [{ code: cause.code?.startsWith('WW_') ? cause.code : 'WW_IO', message: cause.message, ...(cause.details ? { details: cause.details } : {}) }] };
  }
  if (io.stdout && io.stderr) writeOutput(result, { json: command !== 'mcp' && argv.includes('--json'), stdout: io.stdout, stderr: io.stderr });
  return { exitCode, result };
}
