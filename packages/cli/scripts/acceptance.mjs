import assert from 'node:assert/strict';
import { resolveManagerCommand } from '../src/package-manager.mjs';
import { repository } from '../consumers/packed.mjs';
import { runProcess } from '../consumers/process.mjs';

const command = await resolveManagerCommand('npm');
const result = await runProcess(command.executable, [...command.prefix, 'run', 'test:consumers'],
  { cwd: repository, timeout: 1800000 });
process.stdout.write(result.stdout);
process.stderr.write(result.stderr);
assert.equal(result.code, 0, 'Packed consumer acceptance failed.');
