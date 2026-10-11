const HELP = [
  'Werewolf CLI scaffold',
  'Usage: npx werewolf-ui --help | --version [--yes] [--json]',
  'Installation, theme, lint, docs and MCP commands are planned.',
].join('\n');

export async function runCli(argv, { version = '0.1.0-alpha.0' } = {}) {
  const args = argv.filter(arg => arg !== '--yes' && arg !== '--json');
  const command = args[0] === '--version' ? 'version' : args[0] === '--help' || args[0] === '-h' || args.length === 0 ? 'help' : args[0];
  const supported = args.length <= 1 && ['help', 'version'].includes(command) && (args.length === 0 || args[0].startsWith('-'));
  const result = {
    schemaVersion: 1,
    command,
    ok: supported,
    data: supported ? command === 'help' ? { help: HELP } : { version } : null,
    diagnostics: supported ? [] : [{ code: 'WW_COMMAND', message: `Unsupported command or arguments: ${args.join(' ')}. Run npx werewolf-ui --help.` }],
  };
  return { exitCode: supported ? 0 : 2, result };
}
