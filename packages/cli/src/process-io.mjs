import { openUrl } from './open-url.mjs';

/** IO for the installed binary: process streams, the browser opener and terminal detection. */
export function processIo(proc, { version, signal }) {
  return { version, cwd: proc.cwd(), stdin: proc.stdin, stdout: proc.stdout, stderr: proc.stderr, signal, openUrl,
    isTTY: Boolean(proc.stdin.isTTY && proc.stderr.isTTY) };
}
