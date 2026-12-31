import path from 'node:path';
import { createCore } from '../../core/src/index.mjs';
import { WerewolfError } from '../../core/src/errors.mjs';
import { detectProject } from './project.mjs';
import { init } from './commands/init.mjs';
import { add } from './commands/add.mjs';
import { update } from './commands/update.mjs';
import { theme } from './commands/theme.mjs';
import { tokensBuild } from './commands/tokens-build.mjs';
import { lint } from './commands/lint.mjs';
import { hook } from './commands/hook.mjs';
import { mcp } from './commands/mcp.mjs';
import { docs } from './commands/docs.mjs';
import { check } from './commands/check.mjs';
import { login, logout } from './commands/login.mjs';
import { checkCancellation } from '../../core/src/project-files.mjs';
import { writeOutput } from './output.mjs';
import { AGENT_IDS, parseAgentIds } from './rules.mjs';
import { COLOR_MODES } from './color-mode.mjs';

// Entry format: usage line, indented usage continuations, description lines.
const COMMAND_HELP = {
  init: [
    'npx werewolf-ui init [--cwd <path>] [--css <path>] [--seed <path>] [--output <path>] [--platform ios|android]',
    '  [--package-manager npm|pnpm|yarn|bun] [--agent <id,...|all>] [--color-mode light|dark|system] [--hook] [--overwrite <managed-path>] [--yes] [--json]',
    'Init creates tokens and agent rules. Edited files conflict; --yes does not overwrite them.',
    'Both light and dark tokens are installed. Without --color-mode, an existing app keeps the mode it shows today and a new app starts light.',
    `Agents: ${AGENT_IDS.join(', ')}. Without --agent, init keeps cursor and adds agents detected from the environment and project files.`,
    '--hook installs post-edit lint hooks for supported selected agents (Claude Code, Cursor).',
    '--platform ios or android writes werewolf.json, the seed, native token files and the runtime. A later init rewrites only those token and runtime files. Component files in the configured folder stay as they are. It adds no font files.',
    '--project <path> selects one Xcode project when several are present. It requires --platform ios.',
    '--module <name> selects a Gradle app module. It requires --platform android.',
  ],
  add: [
    'npx werewolf-ui add <name|url...> [--cwd <path>] [--package-manager npm|pnpm|yarn|bun] [--platform ios|android]',
    '  [--overwrite <component-path>] [--yes] [--json]',
    'Add preserves custom themes and refuses differing components without explicit overwrite.',
    'A name like @<namespace>/<item> installs from a remote registry in werewolf.json, or one saved by login.',
    'An https URL to a registry item JSON installs that item. It is sent no keys, and redirects are refused.',
    '--platform ios or android writes the generated component into the configured folder. It does not run a package manager.',
    '--platform does not install a remote registry item yet.',
  ],
  update: [
    'npx werewolf-ui update [--apply] [--cwd <path>] [--package-manager npm|pnpm|yarn|bun] [--yes] [--json]',
    'Update compares the installed web components and the token CSS with this CLI version. It previews and writes nothing without --apply.',
    'Files you edited are listed and never written. Native files and remote registry items are left alone.',
  ],
  login: [
    'npx werewolf-ui login [<registry-url>|<namespace>] [--cwd <path>] [--yes] [--json]',
    'Login signs in to a remote registry in the browser and saves its key on this computer.',
    'Inside an app it also adds the registry to werewolf.json. The code to confirm prints on stderr.',
  ],
  logout: [
    'npx werewolf-ui logout [<namespace>] [--yes] [--json]',
    'Logout removes the saved key and asks the registry to revoke it.',
  ],
  theme: [
    'npx werewolf-ui theme [--accent <hex>] [--gray-tint <0..1>] [--radius-base <preset|px>] [--color-mode light|dark|system]',
    '  [--cwd <path>] [--overwrite <generated-path>] [--yes] [--json]',
    'Theme preserves omitted choices and seed metadata. Edited CSS requires explicit overwrite.',
  ],
  lint: [
    'npx werewolf-ui lint [paths...] [--cwd <path>] [--fix] [--format text|json|sarif|github] [--report-unused-ignores] [--yes] [--json]',
    'Lint checks static styling. --fix applies proven edits; ambiguous errors remain diagnostics.',
    '--format selects text (default), json, sarif (SARIF 2.1.0) or github (GitHub Actions annotations). --json means --format json.',
    '--report-unused-ignores warns on inline ignore comments that waived no finding.',
  ],
  hook: [
    'npx werewolf-ui hook [--cwd <path>] [--yes]',
    'Hook reads a post-edit agent event from stdin and checks the edited file without modifying it.',
    'Prints one JSON reminder document when findings exist, nothing when clean or skipped, and always exits 0.',
  ],
  mcp: [
    'npx werewolf-ui mcp [--cwd <path>] [--yes] [--json]',
    'MCP uses the current directory by default. Select an existing directory; init is optional.',
    'MCP stdout is protocol traffic even with --json. Startup errors use stderr.',
  ],
  tokens: [
    'npx werewolf-ui tokens build [--platform web|ios|android] --out <relative-directory>',
    '  [--cwd <path>] [--overwrite <artifact-path>] [--yes] [--json]',
    'Tokens build exports selected artifacts and JSON without changing the seed. Default: web.',
  ],
  check: [
    'npx werewolf-ui check <url...> [--cwd <path>] [--yes] [--json]',
    'Check opens up to five pages of your running app at 1440px and 390px, dark and light, saves full-page',
    'screenshots to a temporary folder and reports findings static lint cannot see. Exit 1 when any finding fires.',
    'It needs playwright-core and a Chromium browser in the app, or CHROME_PATH. Nothing in the app is written.',
  ],
  docs: [
    'npx werewolf-ui docs [component] [--yes] [--json]',
    'Docs prints a component page URL, or the installation page without a name.',
    'An interactive terminal also opens it. --json and non-interactive sessions never open a browser.',
  ],
};
const COMMANDS = Object.keys(COMMAND_HELP);
const COMMON_HELP = [
  'No command prompts. --yes is accepted everywhere and never authorizes an overwrite.',
  '--json prints exactly one result document on stdout; mcp streams protocol traffic instead.',
  'Exit codes: 0 success, 1 operational failure or lint errors, 2 invalid arguments or project configuration, 130 cancelled.',
];
const formatHelp = ([usage, ...rest], prefix) => [prefix + usage, ...rest.map(line => line.startsWith('  ') ? '       ' + line : line)];
const HELP = [
  'Werewolf CLI',
  'Usage: npx werewolf-ui --help | --version [--yes] [--json]',
  '       npx werewolf-ui <command> --help',
  ...Object.values(COMMAND_HELP).flatMap(lines => formatHelp(lines, '       ')),
  ...COMMON_HELP,
].join('\n');
const commandHelp = command => [...formatHelp(COMMAND_HELP[command], 'Usage: '), ...COMMON_HELP].join('\n');
const OPTIONS = { '--cwd': 'cwd', '--css': 'css', '--seed': 'seed', '--output': 'output', '--package-manager': 'packageManager', '--agent': 'agent', '--color-mode': 'colorMode' };
const INIT_FLAGS = { '--platform': 'platform', '--project': 'nativeProject', '--module': 'nativeModule' };
const PLATFORMS = ['web', 'ios', 'android'];
const LINT_FORMATS = ['text', 'json', 'sarif', 'github'];

const THEME_OPTIONS = { '--accent': 'accent', '--gray-tint': 'gray-tint', '--radius-base': 'radius-base' };
const argumentError = message => new WerewolfError('WW_ARGUMENT', message, { exitCode: 2 });

function parseArguments(argv) {
  const args = argv.filter(arg => arg !== '--yes' && arg !== '--json');
  const command = args[0] === '--version' ? 'version' : args[0] === '--help' || args[0] === '-h' || !args.length ? 'help' : args[0];
  if (['help', 'version'].includes(command) && args.length <= 1 && (!args.length || args[0].startsWith('-'))) return { command };
  if (!COMMANDS.includes(command)) throw new WerewolfError('WW_COMMAND', `Unsupported command or arguments: ${args.join(' ')}. Run npx werewolf-ui --help.`, { exitCode: 2 });
  if (args.slice(1).some(arg => arg === '--help' || arg === '-h')) return { command: 'help', topic: command };
  if (command === 'tokens') return parseTokenArguments(args.slice(1));
  const help = `Run npx werewolf-ui ${command} --help.`;
  const options = { command, json: argv.includes('--json'), overrides: {}, overwrite: [], names: [], choices: {}, paths: [], fix: false, reportUnusedIgnores: false, hook: false };
  const seen = new Set();
  for (let index = 1; index < args.length; index++) {
    const flag = args[index];
    if (command === 'login' || command === 'logout') {
      if (!flag.startsWith('-')) {
        if (options.target !== undefined) throw argumentError(`Choose at most one registry. ${help}`);
        options.target = flag;
        continue;
      }
      if (command === 'logout' || flag !== '--cwd' || seen.has(flag)) throw argumentError(`Unknown or repeated ${command} option: ${flag}. ${help}`);
      seen.add(flag);
      const value = args[++index];
      if (!value || value.startsWith('-')) throw argumentError('--cwd requires one directory.');
      options.cwd = value;
      continue;
    }
    if (command === 'check') {
      if (!flag.startsWith('-')) { options.paths.push(flag); continue; }
      if (flag !== '--cwd' || seen.has(flag)) throw argumentError(`Unknown or repeated check option: ${flag}. ${help}`);
      seen.add(flag);
      const value = args[++index];
      if (!value || value.startsWith('-')) throw argumentError('--cwd requires one directory.');
      options.cwd = value;
      continue;
    }
    if (command === 'docs') {
      if (flag.startsWith('-')) throw argumentError(`Unknown docs option: ${flag}. ${help}`);
      if (options.name !== undefined) throw argumentError(`Choose at most one component: npx werewolf-ui docs ${options.name}.`);
      options.name = flag;
      continue;
    }
    if (command === 'mcp' && flag !== '--cwd') throw argumentError(`Unknown mcp option: ${flag}. ${help}`);
    if (command === 'hook') {
      if (flag !== '--cwd' || seen.has(flag)) throw argumentError(`Unknown or repeated hook option: ${flag}. ${help}`);
      seen.add(flag);
      const value = args[++index];
      if (!value || value.startsWith('-')) throw argumentError('--cwd requires one directory.');
      options.cwd = value;
      continue;
    }
    if (command === 'init' && flag === '--hook') {
      if (seen.has(flag)) throw argumentError(`Unknown or repeated init option: ${flag}. ${help}`);
      seen.add(flag);
      options.hook = true;
      continue;
    }
    if (command === 'lint') {
      if (!flag.startsWith('-')) { options.paths.push(flag); continue; }
      if (!['--cwd', '--fix', '--format', '--report-unused-ignores'].includes(flag) || seen.has(flag)) throw argumentError(`Unknown or repeated lint option: ${flag}. ${help}`);
      seen.add(flag);
      if (flag === '--fix') { options.fix = true; continue; }
      if (flag === '--report-unused-ignores') { options.reportUnusedIgnores = true; continue; }
      const value = args[++index];
      if (flag === '--format') {
        if (!value || !LINT_FORMATS.includes(value)) throw argumentError(`--format must be ${LINT_FORMATS.join(', ')}.`);
        options.format = value;
        continue;
      }
      if (!value || value.startsWith('-')) throw argumentError('--cwd requires one directory.');
      options.cwd = value;
      continue;
    }
    if (command === 'update') {
      if (!flag.startsWith('-')) throw argumentError(`Update checks every installed component and takes no names. ${help}`);
      if (!['--apply', '--cwd', '--package-manager'].includes(flag) || seen.has(flag)) throw argumentError(`Unknown or repeated update option: ${flag}. ${help}`);
      if (flag === '--apply') { seen.add(flag); options.apply = true; continue; }
    }
    if (command === 'add' && !flag.startsWith('-')) { options.names.push(flag); continue; }
    if (command === 'add' && !['--cwd', '--package-manager', '--overwrite', '--platform'].includes(flag)) throw argumentError(`Unknown add option: ${flag}. ${help}`);
    if (command === 'theme' && !['--cwd', '--overwrite', '--color-mode', ...Object.keys(THEME_OPTIONS)].includes(flag)) throw argumentError(`Unknown theme option: ${flag}. ${help}`);
    if (!Object.hasOwn(OPTIONS, flag) && !(command === 'init' && Object.hasOwn(INIT_FLAGS, flag)) && !(command === 'add' && flag === '--platform') && !(command === 'theme' && Object.hasOwn(THEME_OPTIONS, flag)) && flag !== '--overwrite') throw argumentError(`Unknown ${command} option: ${flag}. ${help}`);
    const value = args[++index];
    if (flag === '--agent' && command !== 'init') throw argumentError(`Unknown ${command} option: ${flag}. ${help}`);
    if (!value || value.startsWith('--') || (!['--overwrite', '--agent'].includes(flag) && seen.has(flag))) throw argumentError(`${flag} needs one explicit value and cannot be repeated.`);
    seen.add(flag);
    if (flag === '--overwrite') options.overwrite.push(value);
    else if (flag === '--agent') (options.agent ??= []).push(value);
    else if (flag === '--platform') {
      if (!PLATFORMS.includes(value)) throw new WerewolfError('WW_PLATFORM', 'Choose --platform web, ios or android.', { exitCode: 2 });
      options.platform = value;
    }
    else if (flag === '--project') options.nativeProject = value;
    else if (flag === '--module') options.nativeModule = value;
    else if (flag === '--cwd') options.cwd = value;
    else if (flag === '--color-mode') {
      if (!COLOR_MODES.includes(value)) throw argumentError(`--color-mode must be ${COLOR_MODES.join(', ')}.`);
      if (command === 'theme') options.colorMode = value;
      else options.overrides.colorMode = value;
    }
    else if (command === 'theme') options.choices[THEME_OPTIONS[flag]] = flag === '--gray-tint' ? (value.trim() ? Number(value) : NaN) : value;
    else options.overrides[OPTIONS[flag]] = value;
  }
  if (options.agent) options.agent = parseAgentIds(options.agent);
  if (options.platform === 'ios' && options.nativeModule !== undefined) throw argumentError('--module selects a Gradle app module. Pass --platform android.');
  if (options.platform === 'android' && options.nativeProject !== undefined) throw argumentError('--project selects an Xcode project. Pass --platform ios.');
  if ((options.nativeProject !== undefined || options.nativeModule !== undefined) && options.platform !== 'ios' && options.platform !== 'android') {
    throw argumentError('--project and --module select a native app. Pass --platform ios or android.');
  }
  if (command === 'lint') {
    if (options.json && options.format && options.format !== 'json') {
      throw argumentError(`Cannot combine --json with --format ${options.format}.`);
    }
    options.format ??= options.json ? 'json' : 'text';
  }
  if (command === 'check' && !options.paths.length) throw argumentError('Choose one or more pages: npx werewolf-ui check http://localhost:3000/.');
  if (command === 'add' && !options.names.length) throw argumentError('Choose one or more components: npx werewolf-ui add button input.');
  if (command === 'theme' && !Object.keys(options.choices).length && options.colorMode === undefined) throw argumentError('Choose at least one theme option: npx werewolf-ui theme --accent "<hex>" or --color-mode light|dark|system.');
  return options;
}

function parseTokenArguments(args) {
  if (args[0] !== 'build') throw new WerewolfError('WW_ARGUMENT', 'Use npx werewolf-ui tokens build --out <path>.', { exitCode: 2 });
  const options = { command: 'tokens build', platform: 'web', overwrite: [] };
  const fields = { '--cwd': 'cwd', '--platform': 'platform', '--out': 'out' };
  const seen = new Set();
  for (let index = 1; index < args.length; index++) {
    const flag = args[index];
    if (!Object.hasOwn(fields, flag) && flag !== '--overwrite') throw new WerewolfError('WW_ARGUMENT', `Unknown tokens build option: ${flag}. Run npx werewolf-ui tokens --help.`, { exitCode: 2 });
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
  if (options.command === 'help') return { help: options.topic ? commandHelp(options.topic) : HELP };
  if (options.command === 'version') return { version: io.version ?? '0.2.5' };
  if (options.command === 'lint') checkCancellation(io.signal);
  const loadCore = () => io.core ?? createCore({ dataUrl: io.dataUrl ?? new URL('../data/manifest.json', import.meta.url) });
  if (options.command === 'docs') return docs({ core: await loadCore(), name: options.name, json: options.json }, io);
  if (options.command === 'login') return login({ target: options.target, cwd: options.cwd, json: options.json }, io);
  if (options.command === 'logout') return logout({ target: options.target }, io);
  // Check reads no project files and writes only to a temporary folder; the directory only locates the browser library.
  if (options.command === 'check') return check({ urls: options.paths, projectRoot: path.resolve(io.cwd ?? process.cwd(), options.cwd ?? '.') }, io);
  if (options.command === 'hook') return hook({ cwd: options.cwd, loadCore }, io);
  if (options.command === 'mcp') return mcp({ core: await loadCore(), projectRoot: path.resolve(io.cwd ?? process.cwd(), options.cwd ?? '.') }, io);
  if (options.command === 'init' && (options.platform === 'ios' || options.platform === 'android')) {
    return init({ platform: options.platform, cwd: path.resolve(io.cwd ?? process.cwd(), options.cwd ?? '.'), core: await loadCore(),
      overwrite: options.overwrite, colorMode: options.overrides.colorMode, nativeProject: options.nativeProject, nativeModule: options.nativeModule });
  }
  if (options.command === 'add' && (options.platform === 'ios' || options.platform === 'android')) {
    return add({ platform: options.platform, cwd: path.resolve(io.cwd ?? process.cwd(), options.cwd ?? '.'), core: await loadCore(),
      names: options.names, overwrite: options.overwrite }, io);
  }
  // Lint installs nothing, so it does not need a lockfile or package-manager choice.
  const allowStandalone = (options.command === 'init' && options.platform !== 'web') || ['theme', 'tokens build', 'lint'].includes(options.command);
  const project = await detectProject({ cwd: path.resolve(io.cwd ?? process.cwd(), options.cwd ?? '.'), overrides: options.overrides,
    requirePackageManager: options.command !== 'lint' && (options.command !== 'update' || options.apply === true), requireThemeImport: options.command === 'init', allowStandalone });
  const core = await loadCore();
  if (options.command === 'tokens build') return tokensBuild({ project, core, platform: options.platform, out: options.out, overwrite: options.overwrite }, io);
  if (options.command === 'lint') return lint({ project, core, paths: options.paths, fix: options.fix, reportUnusedIgnores: options.reportUnusedIgnores }, io);
  if (options.command === 'add') return add({ project, core, names: options.names, overwrite: options.overwrite }, io);
  if (options.command === 'update') return update({ project, core, apply: options.apply }, io);
  if (options.command === 'theme') return theme({ project, core, choices: options.choices, colorMode: options.colorMode, overwrite: options.overwrite }, io);
  return init({ project, core, overwrite: options.overwrite, agent: options.agent, hook: options.hook, env: io.env ?? process.env });
}

/** No process output in test mode. Streams, if supplied, receive one serialized result. */
export async function runCli(argv, io = {}) {
  let command = argv.find(arg => !['--yes', '--json'].includes(arg)) ?? 'help';
  if (command === 'tokens' && argv.filter(arg => !['--yes', '--json'].includes(arg))[1] === 'build') command = 'tokens build';
  let result;
  let exitCode = 0;
  let format = argv.includes('--json') ? 'json' : 'text';
  try {
    const options = parseArguments(argv);
    command = options.command;
    if (options.format) format = options.format;
    const data = await dispatch(options, io);
    if (command === 'mcp') return { exitCode: data.exitCode, streaming: true };
    if (command === 'hook') {
      if (data.output && io.stdout) io.stdout.write(JSON.stringify(data.output) + '\n');
      return { exitCode: 0, result: data.output };
    }
    result = { schemaVersion: 1, command, ok: true, data, diagnostics: [] };
    if (command === 'lint' || command === 'docs' || command === 'check') {
      result.diagnostics = result.data.diagnostics;
      delete result.data.diagnostics;
    }
    if (command === 'check') {
      exitCode = result.diagnostics.length ? 1 : 0;
      result.ok = exitCode === 0;
    }
    if (command === 'lint') {
      exitCode = result.diagnostics.some(item => item.severity === 'error' || item.code === 'WW_TRUNCATED') ? 1 : 0;
      result.ok = exitCode === 0;
    }
  } catch (cause) {
    exitCode = cause instanceof WerewolfError ? cause.exitCode : 1;
    result = { schemaVersion: 1, command, ok: false, data: null,
      diagnostics: [{ code: cause.code?.startsWith('WW_') ? cause.code : 'WW_IO', message: cause.message, ...(cause.details ? { details: cause.details } : {}) }] };
  }
  if (io.stdout && io.stderr) {
    writeOutput(result, {
      json: command !== 'mcp' && (argv.includes('--json') || format === 'json'),
      format,
      version: io.version ?? '0.2.5',
      stdout: io.stdout,
      stderr: io.stderr,
    });
  }
  return { exitCode, result };
}
