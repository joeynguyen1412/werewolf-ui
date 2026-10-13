import { runCli } from './run.mjs';
import { processIo } from './process-io.mjs';

const argv = process.argv.slice(2);
const cancellation = new AbortController();
const cancel = () => cancellation.abort();
if (argv.includes('lint')) process.on('SIGINT', cancel);
const response = await runCli(argv, processIo(process, { version: WEREWOLF_VERSION, signal: cancellation.signal }));
process.removeListener('SIGINT', cancel);
process.exitCode = response.exitCode;
