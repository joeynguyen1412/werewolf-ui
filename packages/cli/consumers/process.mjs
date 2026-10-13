import { spawn } from 'node:child_process';
import path from 'node:path';

const PROCESS_DEADLINE = 180000;
const OUTPUT_LIMIT = 8 * 1024 * 1024;
const TERMINATION_DEADLINE = 3000;

async function stopWindowsTree(child) {
  await new Promise((resolve, reject) => {
    const killer = spawn(path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32/taskkill.exe'),
      ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore', shell: false });
    const deadline = setTimeout(() => {
      killer.kill();
      child.kill();
      reject(new Error('Process tree termination deadline exceeded.'));
    }, TERMINATION_DEADLINE);
    killer.once('error', error => { clearTimeout(deadline); child.kill(); reject(error); });
    killer.once('close', code => {
      clearTimeout(deadline);
      if (code === 0) resolve();
      else { child.kill(); reject(new Error(`Process tree termination failed: taskkill exit ${code}.`)); }
    });
  });
}

export async function stopProcess(child) {
  if (!child.pid) return;
  if (process.platform === 'win32') return stopWindowsTree(child);
  try { process.kill(-child.pid, 'SIGKILL'); }
  catch (error) {
    if (error.code === 'ESRCH') return;
    // Darwin reports EPERM for an exited group's zombie while buffered output is still delivered.
    if (process.platform === 'darwin' && error.code === 'EPERM') child.kill('SIGKILL');
    else throw error;
  }
}

export function startProcess(executable, args, { cwd, env = process.env } = {}) {
  return spawn(executable, args, {
    cwd, env, shell: false, detached: process.platform !== 'win32',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

export function waitForClose(child, timeout = TERMINATION_DEADLINE) {
  if (!child.pid) return Promise.resolve();
  if ((child.exitCode !== null || child.signalCode !== null) && child.stdout?.destroyed && child.stderr?.destroyed) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const deadline = setTimeout(() => {
      child.stdout?.destroy();
      child.stderr?.destroy();
      child.unref();
      reject(new Error('Process closure deadline exceeded.'));
    }, timeout);
    child.once('close', () => { clearTimeout(deadline); resolve(); });
    child.once('error', error => { clearTimeout(deadline); reject(error); });
  });
}

export function runProcess(executable, args, { cwd, env, timeout = PROCESS_DEADLINE, maxBytes = OUTPUT_LIMIT } = {}) {
  return new Promise((resolve, reject) => {
    const child = startProcess(executable, args, { cwd, env });
    const output = { stdout: [], stderr: [] };
    let bytes = 0;
    let failure;
    let termination;
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(deadline);
      const processResult = { code: child.exitCode, signal: child.signalCode,
        stdout: Buffer.concat(output.stdout).toString('utf8'), stderr: Buffer.concat(output.stderr).toString('utf8') };
      if (failure) { failure.processResult = processResult; reject(failure); }
      else resolve(processResult);
    };
    const fail = message => {
      if (failure) return;
      failure = new Error(message);
      termination = stopProcess(child).catch(error => {
        failure.cleanupError = error.message;
        failure.message += ` ${error.message}`;
      }).finally(() => {
        child.stdout.destroy();
        child.stderr.destroy();
        child.unref();
        finish();
      });
    };
    const deadline = setTimeout(() => fail(`Process deadline exceeded: ${executable}`), timeout);
    for (const stream of ['stdout', 'stderr']) {
      child[stream].on('data', chunk => {
        const retained = chunk.subarray(0, Math.max(0, maxBytes - bytes));
        if (retained.length) output[stream].push(retained);
        bytes += chunk.length;
        if (bytes > maxBytes) fail(`Process output limit exceeded: ${executable}`);
      });
    }
    child.once('error', error => { failure = error; finish(); });
    child.once('close', () => { if (termination) void termination.then(finish); else finish(); });
  });
}
