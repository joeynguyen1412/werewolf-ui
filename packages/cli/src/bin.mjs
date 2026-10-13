import { runCli } from './run.mjs';
import { writeOutput } from './output.mjs';

const argv = process.argv.slice(2);
const cancellation = new AbortController();
const cancel = () => cancellation.abort();
if (argv.includes('lint')) process.on('SIGINT', cancel);
const response = await runCli(argv, { version: WEREWOLF_VERSION, cwd: process.cwd(), signal: cancellation.signal, isTTY: Boolean(process.stdin.isTTY && process.stderr.isTTY) });
process.removeListener('SIGINT', cancel);
writeOutput(response.result, { json: argv.includes('--json'), stdout: process.stdout, stderr: process.stderr });
process.exitCode = response.exitCode;
