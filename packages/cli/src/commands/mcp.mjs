import { startStdio } from '../../../mcp/src/start-stdio.mjs';

export async function mcp({ core, projectRoot }, io) {
  const connection = await startStdio({ core, projectRoot, stdin: io.stdin, stdout: io.stdout, stderr: io.stderr, env: io.env ?? process.env });
  return { streaming: true, exitCode: await connection.closed };
}
