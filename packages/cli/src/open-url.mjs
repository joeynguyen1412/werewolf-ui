import { spawn as spawnProcess } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * Absolute opener path, so neither the project directory nor package bin folders that npx puts
 * first on PATH can substitute their own executable.
 */
async function resolveOpener(platform, env, access) {
  if (platform === 'darwin') return ['/usr/bin/open', []];
  if (platform === 'win32') {
    return [path.win32.join(env.SystemRoot ?? env.windir ?? 'C:\\Windows', 'System32', 'rundll32.exe'), ['url.dll,FileProtocolHandler']];
  }
  for (const directory of (env.PATH ?? '').split(path.posix.delimiter)) {
    if (!path.posix.isAbsolute(directory) || directory.split('/').includes('node_modules')) continue;
    const candidate = path.posix.join(directory, 'xdg-open');
    try {
      await access(candidate, fs.constants.X_OK);
      return [candidate, []];
    } catch {
      // Not executable here; try the next PATH entry.
    }
  }
  throw new Error('xdg-open was not found on PATH');
}

/** Opens an http(s) URL with the platform handler. Resolves only after the handler exits with status 0. */
export async function openUrl(url, { platform = process.platform, env = process.env, spawn = spawnProcess, access = fs.access, timeout = 5000 } = {}) {
  const { protocol, href } = new URL(url);
  if (protocol !== 'https:' && protocol !== 'http:') throw new Error(`Refusing to open a ${protocol} URL.`);
  const [command, args] = await resolveOpener(platform, env, access);
  await new Promise((resolve, reject) => {
    // Detached on Unix: an opener that stays with the browser it started survives the CLI exiting.
    const child = spawn(command, [...args, href], { stdio: 'ignore', detached: platform !== 'win32', windowsHide: true });
    const timer = setTimeout(() => {
      child.unref();
      reject(new Error(`${path.basename(command)} did not exit within ${timeout} ms; the browser may still open`));
    }, timeout);
    child.once('error', cause => { clearTimeout(timer); reject(cause); });
    child.once('exit', (code, signal) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`${path.basename(command)} exited with ${signal ?? code}.`));
    });
  });
}
