import { runCli } from './run.mjs';
import { writeOutput } from './output.mjs';

const argv = process.argv.slice(2);
const response = await runCli(argv, { version: WEREWOLF_VERSION, cwd: process.cwd(), isTTY: Boolean(process.stdin.isTTY && process.stderr.isTTY) });
writeOutput(response.result, { json: argv.includes('--json'), stdout: process.stdout, stderr: process.stderr });
process.exitCode = response.exitCode;
