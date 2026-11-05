import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import { createServer } from './server.mjs';
import { canonicalProjectRoot } from './project-files.mjs';
import { protocolInput } from './protocol-input.mjs';
import { createRemoteIndex } from './remote-index.mjs';

const SHUTDOWN_MS = 2000;

/** `remote` replaces the remote index loader (null turns it off); by default it is on unless WEREWOLF_UI_OFFLINE=1. */
export async function startStdio({ core, projectRoot, stdin = process.stdin, stdout = process.stdout,
  stderr = process.stderr, signals = process, env = process.env, remote }) {
  const root = await canonicalProjectRoot(projectRoot);
  const loader = remote === undefined ? createRemoteIndex({ siteUrl: core.siteUrl, projectRoot: root, env }) : remote;
  // Keep SDK stdin open until EOF responses drain; its default EOF handler aborts them.
  const { input, complete } = protocolInput();
  const transport = new StdioServerTransport(input, stdout);
  const server = createServer({ core, projectRoot: root, remote: loader ?? undefined });
  const pending = new Set();
  let ended = false, closing = false, timer;
  let finish;
  const closed = new Promise(resolve => { finish = resolve; });

  function cleanup() {
    clearTimeout(timer);
    stdin.unpipe(input);
    stdin.pause();
    stdin.destroy();
    stdin.off('end', end);
    stdin.off('close', end);
    stdin.off('error', fail);
    signals.off('SIGINT', stop);
    signals.off('SIGTERM', stop);
    input.destroy();
  }
  async function close(exitCode = 0) {
    if (closing) return closed;
    closing = true;
    cleanup();
    const deadline = setTimeout(() => finish(1), SHUTDOWN_MS);
    try {
      await server.close();
      if (!stdout.destroyed && !stdout.writableEnded) await new Promise((resolve, reject) => {
        stdout.write('', error => error ? reject(error) : resolve());
      });
      finish(exitCode);
    } catch { finish(1); }
    finally { clearTimeout(deadline); }
    return closed;
  }
  function drain() {
    if (ended && pending.size === 0) void close();
  }
  function end() {
    if (ended || closing) return;
    if (!complete()) { fail(); return; }
    ended = true;
    timer = setTimeout(() => { void close(1); }, SHUTDOWN_MS);
    drain();
  }
  function stop() { void close(); }
  function fail() {
    if (closing) return;
    stderr.write('WW_PROTOCOL: MCP input or output failed. The connection is closed.\n');
    void close(1);
  }

  input.on('error', fail);
  server.server.onerror = fail;
  await server.connect(transport);
  const receive = transport.onmessage;
  transport.onmessage = message => {
    if ('method' in message && 'id' in message) pending.add(message.id);
    if (message.method === 'notifications/cancelled') pending.delete(message.params?.requestId);
    receive(message);
    drain();
  };
  const send = transport.send.bind(transport);
  transport.send = async message => {
    await send(message);
    if ('id' in message && !('method' in message)) pending.delete(message.id);
    drain();
  };
  stdin.once('end', end);
  stdin.once('close', end);
  stdin.once('error', fail);
  signals.on('SIGINT', stop);
  signals.on('SIGTERM', stop);
  stdin.pipe(input, { end: false });
  if (stdin.readableEnded || stdin.destroyed) end();
  return { close, closed, projectRoot: root };
}
