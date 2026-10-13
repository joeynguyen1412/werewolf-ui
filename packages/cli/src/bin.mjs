import { runCli } from './run.mjs';

const argv = process.argv.slice(2);
const cancellation = new AbortController();
const cancel = () => cancellation.abort();
if (argv.includes('lint')) process.on('SIGINT', cancel);
const response = await runCli(argv, { version: WEREWOLF_VERSION, cwd: process.cwd(), stdin: process.stdin, stdout: process.stdout, stderr: process.stderr, signal: cancellation.signal, isTTY: Boolean(process.stdin.isTTY && process.stderr.isTTY) });
process.removeListener('SIGINT', cancel);
process.exitCode = response.exitCode;
