import fs from 'node:fs/promises';
import path from 'node:path';
import { detectProject } from '../project.mjs';
import { MANAGED_PATH } from '../managed-files.mjs';
import { lint } from './lint.mjs';

const LINT_EXTENSIONS = new Set(['.js', '.jsx', '.ts', '.tsx', '.mjs', '.css']);
const MAX_STDIN_BYTES = 1048576;
const REMINDER_FOOTER = 'Fix these before you hand the work back, or say why one is intentional.';

async function readStdin(stdin) {
  if (!stdin || stdin.isTTY) return '';
  if (typeof stdin === 'string') return stdin;
  if (Buffer.isBuffer(stdin)) return stdin.toString('utf8');
  const chunks = [];
  let length = 0;
  for await (const chunk of stdin) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    length += buffer.length;
    if (length > MAX_STDIN_BYTES) return '';
    chunks.push(buffer);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function detectHarness(event) {
  if (event.hook_event_name === 'postToolUse' || event.hook_event_name === 'afterFileEdit'
    || typeof event.cursor_version === 'string' || Array.isArray(event.workspace_roots)) {
    return 'cursor';
  }
  return 'claude';
}

function extractFilePath(event) {
  let toolInput = event.tool_input;
  if (typeof toolInput === 'string') {
    try { toolInput = JSON.parse(toolInput); } catch { toolInput = null; }
  }
  const candidates = [
    toolInput?.file_path,
    toolInput?.path,
    toolInput?.target_file,
    event.file_path,
    event.tool_response?.filePath,
  ];
  return candidates.find(value => typeof value === 'string' && value.trim().length > 0) ?? null;
}

function resolveEventRoot(event, cwd, fallbackCwd) {
  if (cwd) return path.resolve(fallbackCwd, cwd);
  if (typeof event.cwd === 'string' && event.cwd.trim()) return path.resolve(event.cwd);
  if (Array.isArray(event.workspace_roots) && typeof event.workspace_roots[0] === 'string' && event.workspace_roots[0].trim()) {
    return path.resolve(event.workspace_roots[0]);
  }
  return path.resolve(fallbackCwd);
}

function formatReminder(diagnostics) {
  const lines = diagnostics.map(diagnostic => {
    const { line, column } = diagnostic.range.start;
    return `${diagnostic.file}:${line}:${column} ${diagnostic.code}: ${diagnostic.message}`;
  });
  return `${lines.join('\n')}\n${REMINDER_FOOTER}`;
}

export async function hook({ cwd, loadCore } = {}, io = {}) {
  try {
    const raw = await readStdin(io.stdin);
    if (!raw.trim()) return { output: null };
    const event = JSON.parse(raw);
    if (!event || typeof event !== 'object' || Array.isArray(event)) return { output: null };

    const filePath = extractFilePath(event);
    if (!filePath) return { output: null };

    const harness = detectHarness(event);
    const filesystem = io.fs ?? fs;
    const rootCandidate = resolveEventRoot(event, cwd, io.cwd ?? process.cwd());
    const canonicalRoot = await filesystem.realpath(rootCandidate);

    const managedStat = await filesystem.lstat(path.join(canonicalRoot, MANAGED_PATH));
    if (!managedStat.isFile()) return { output: null };

    const resolvedTarget = path.resolve(canonicalRoot, filePath);
    const targetStat = await filesystem.lstat(resolvedTarget);
    if (!targetStat.isFile()) return { output: null };

    const canonicalTarget = await filesystem.realpath(resolvedTarget);
    const relativePath = path.relative(canonicalRoot, canonicalTarget).replaceAll('\\', '/');
    if (!relativePath || relativePath.startsWith('..') || path.isAbsolute(relativePath)) return { output: null };
    if (!LINT_EXTENSIONS.has(path.extname(relativePath))) return { output: null };

    const project = await detectProject({
      cwd: canonicalRoot,
      requirePackageManager: false,
      requireThemeImport: false,
      allowStandalone: true,
    });
    const core = await loadCore();
    const report = await lint({ project, core, paths: [relativePath], fix: false }, io);
    if (!report.diagnostics.length) return { output: null };

    const reminder = formatReminder(report.diagnostics);
    const output = harness === 'cursor'
      ? { additional_context: reminder }
      : { hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: reminder } };
    return { output };
  } catch {
    return { output: null };
  }
}
