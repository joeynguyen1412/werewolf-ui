#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const USAGE = `Usage: node scripts/deslop-comments.mjs [--path P] [--diff BASE] [--check | --fix] [--strict] [--json]

Finds narrative comments (comments that restate the code, narrate steps,
log changes or keep dead code) in files tracked by git.

  --path P     file or directory to scan (default: .)
  --diff BASE  only files changed against BASE, for example origin/main
  --check      exit 1 when a narrative comment is found
  --fix        remove narrative comments in place, then scan again
  --strict     also flag short comments with no reason or directive
  --json       print findings as JSON

Kept: reasons (why, because, invariant, security, ...), linter and type
directives, licenses, "simplify:" notes.

Exit codes: 0 clean, 1 findings, 2 usage or git error.`;

const CODE_SUFFIXES = new Set([
  ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".mts", ".cts",
  ".css", ".scss", ".less", ".vue", ".svelte",
  ".sh", ".bash", ".zsh", ".py", ".sql",
]);
const SQL_SUFFIXES = new Set([".sql"]);
const SLASH_SUFFIXES = new Set([
  ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".mts", ".cts",
  ".scss", ".less", ".vue", ".svelte",
]);
const HASH_SUFFIXES = new Set([".sh", ".bash", ".zsh", ".py"]);
const SKIP_DIRS = new Set([
  "node_modules", ".git", ".claude", "dist", "build", "coverage", ".next",
  ".turbo", "vendor", "fixtures", "evals", "__pycache__",
]);

const KEEP_PREFIXES = [
  "eslint-disable", "eslint-enable", "eslint-env", "prettier-ignore",
  "ts-expect-error", "ts-ignore", "ts-nocheck", "ts-check",
  "@ts-expect-error", "@ts-ignore", "@ts-nocheck", "@ts-check",
  "istanbul ignore", "c8 ignore", "v8 ignore", "biome-ignore", "oxlint-",
  "@vitest-environment", "@jest-environment", "@jsx", "@refresh",
  "webpackchunkname", "@vite-ignore", "turbopack", "#__pure__", "@__pure__",
  "format:", "noqa", "type: ignore", "pragma:", "region", "endregion",
  "spdx-", "copyright", "license", "licensed under", "@license", "@preserve",
  "shellcheck", "tailwind", "@tailwind", "@source", "@theme", "@import",
  "global ", "globals ", "exported ",
];

const KEEP_KEYWORDS = new RegExp(
  String.raw`(?:\b(?:why|because|workaround|hack|xxx|fixme|security|compliance|legal|invariant|non-obvious|deliberate|intentional|contract|race|deadlock|performance|owasp|csrf|xss|sqli|authz|authn|safety)\b|\b(?:note|warning|danger|perf|simplify|safety|why)\s*:|\brate[\s-]?limit\b|,\s*so\b|\bso that\b|\botherwise\b|\bmust not\b|\bdo not remove\b|\bkeep this\b|\brequired by\b|\bside[\s-]?effect\b|\btodo\([A-Z]+-\d+\)|\bsee\s+(?:adr|pr|issue|ticket)\b)`,
  "i",
);

const V = "(?:s|es|ed|ing)?";
const rx = (source, flags = "i") => new RegExp(source, flags);

const SECTION_BANNER = rx(
  String.raw`^[\s#=*\/-]{0,4}(?:={3,}|-{3,}|#{3,}|\*{3,}|\/{3,}).*$|^[\s#*\/]*(?:helpers?|utils?|utilities|main|init|setup|types?|constants?|exports?|imports?|public api|private|internals?|implementation)\s*$`,
);
const STEP_NARRATION = rx(
  String.raw`^(?:step\s*\d+|first(?:ly)?|second(?:ly)?|third(?:ly)?|next|now|then|finally|here we|we (?:now )?(?:will|can|need to|should|must|are going to)|let'?s|start by|begin by)\b`,
);
const RESTATING_VERB = rx(
  String.raw`^(?:get|set|fetch|load|save|create|update|delete|remove|add|send|receive|validate|parse|format|build|init(?:ialize)?|define|declare|assign|increment|decrement|loop|iterate|map|filter|reduce|render|invoke|execute|compute|calculate|convert|transform|merge|clone|copy|log|print|throw|raise|catch|wait|sleep|connect|disconnect|subscribe|unsubscribe|enable|disable|toggle|reset|clear|flush|read|write|append|prepend|push|pop|shift|unshift|ensure|prepare|construct|populate|wire|register|resolve|normalize|serialize|deserialize|sanitize|assert)${V}\b`,
);
const RESTATING_VERB_AMBIGUOUS = rx(
  String.raw`^(?:open|close|run|call|handle|process|check|return|import|export)${V}\b(?!\s*:)`,
);
const AI_NARRATION = rx(
  String.raw`^(?:ensure\b|make sure\b|making sure\b|prepare (?:the |a |an )?\w+|(?:this|the)\s+(?:function|method|class|component|hook|handler|endpoint|service|util(?:ity)?|helper|module|file)\b|(?:is |are )?responsible for\b|for (?:clarity|readability|simplicity|convenience|completeness|safety|correctness)\b|(?:simply|basically|just)\s+\w+|(?:handle|handles|handling) the (?:case|response|request|error|result|payload|input|output)\b|(?:main|core) (?:logic|entry|flow|implementation)\b|entry point\b|wrapper (?:around|for)\b|do the (?:actual |real )?\w+|(?:store|stores|keep|keeps) the \w+|(?:map|maps|mapping) the (?:dto|request|response|input|fields?)\b|(?:build|builds|building|construct|constructs) (?:an? |the )?\w+ (?:from|with|using)\b|(?:convert|converts|converting) .{2,40} (?:to|into)\b|(?:used|needed|required) (?:to|for) (?:create|build|handle|process|validate|fetch|send|return)\b|(?:temporary|placeholder|stub) (?:implementation|solution|code)\b|(?:no-?op|noop|pass-?through)\b|(?:fall through|fallthrough)\b|(?:default|fallback) (?:value|case|behavior|implementation)\b)`,
);
const PURPOSE_RESTATE = rx(
  String.raw`^(?:(?:builds?|creates?|returns?|handles?|fetches?|loads?|saves?|updates?|deletes?|validates?|processes?|computes?|calculates?|formats?|parses?|renders?|initializes?|constructs?|converts?|transforms?|maps?|filters?|reduces?|sends?|receives?)\b.{0,60}\b(?:from|for|with|using|the|a|an)\b|(?:utility|helper|function|method) (?:to|for|that)\b)`,
);
const CHANGELOG = rx(
  String.raw`^(?:added by|fixed by|updated by|changed by|modified by|fixed (?:bug|issue)|updated per|per (?:pr|review|feedback)|authored by|generated by|ai[- ]generated|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2},?\s+\d{4}|\d{4}-\d{2}-\d{2})\b`,
);
const CHANGE_NARRATION = rx(
  String.raw`^(?:(?:was|were|used to be|previously|formerly|no longer|instead of|replaced by|moved (?:from|to)|renamed|changed (?:from|to)|now (?:uses?|we|it|this|returns?|reads?))\b)`,
);
const EMPTY_TODO = rx(
  String.raw`^(?:todo|fixme|hack|xxx)\s*:?\s*(?:improve(?:\s+this)?(?:\s+later)?|add\s+(?:error\s+)?handling|fix\s+later|refactor(?:\s+later)?|implement(?:\s+later)?|cleanup|clean\s+up|tbd|later|)\s*$`,
);
const RESTATING_JSDOC_PARAM = rx(String.raw`^@param\s+(\{[^}]+\}\s+)?(\w+)\s+(?:the\s+)?\2\b`);
const RESTATING_JSDOC_RETURNS = rx(String.raw`^@returns?\s+(?:the\s+)?(?:result|value|response|output|data)\b`);
const JSDOC_CONTRACT_TAG = rx(String.raw`^@(?:throws|deprecated|example|see|since|template|default)\b`);
const COMMENTED_OUT_CODE = rx(
  String.raw`^(?:(?:const|let|var|function|class|interface|type|enum|export|import|return|if|else|for|while|switch|case|try|catch|throw|async|await|from)\b|[A-Za-z_$][\w$]*\s*=\s*|[A-Za-z_$][\w$]*\(|[A-Za-z_$][\w$]*\s*:\s*(?:['"` + "`" + String.raw`\d\[{]|true|false|null|undefined|function\b)|[{};]\s*$|<\/?[A-Za-z]|console\.(?:log|debug|info|warn|error)\s*\(|this\.\w+)`,
  "",
);
const INLINE_TRAILING_RESTATE = rx(
  String.raw`(?:\/\/|#|--)\s*(?:get|set|fetch|load|save|create|update|delete|remove|add|handle|process|validate|check|return|export|import|increment|decrement|loop through|iterate|select|insert|count|filter)\b.*$`,
);

let strict = false;

function normalize(body) {
  return body
    .trim()
    .replace(rx(String.raw`^\/\*+|\*+\/$`, "g"), "")
    .trim()
    .replace(rx(String.raw`^\*+\s?`, ""), "")
    .trim()
    .replace(rx(String.raw`^\/\/+\s?`, ""), "")
    .trim()
    .replace(rx(String.raw`^#+\s?`, ""), "")
    .trim();
}

function isKeep(text) {
  const lower = text.toLowerCase();
  if (!lower) return true;
  if (KEEP_PREFIXES.some((prefix) => lower.startsWith(prefix))) return true;
  if (lower.startsWith("!") || lower.includes("vim:")) return true;
  if (KEEP_KEYWORDS.test(text)) return true;
  return JSDOC_CONTRACT_TAG.test(lower);
}

const RULES = [
  [(t) => SECTION_BANNER.test(t) || /^[-=*#/_\s]{4,}$/.test(t), "section-banner", "Remove section dividers; structure lives in functions."],
  [(t) => STEP_NARRATION.test(t), "step-narration", "Remove step narration; extract named functions if labels are needed."],
  [(t) => CHANGELOG.test(t), "changelog", "Remove changelog or attribution; git history owns it."],
  [(t) => CHANGE_NARRATION.test(t), "change-narration", "Remove comments that explain a change; put that in the commit or PR body."],
  [(t) => EMPTY_TODO.test(t), "empty-todo", "Remove TODOs with no ticket or concrete action."],
  [(t) => RESTATING_JSDOC_PARAM.test(t) || RESTATING_JSDOC_RETURNS.test(t), "restating-jsdoc", "Remove JSDoc that only restates the signature."],
  [(t) => AI_NARRATION.test(t) && t.length <= 120, "ai-narration", "Remove narration; code names WHAT, comments only WHY."],
  [(t) => PURPOSE_RESTATE.test(t) && t.length <= 100, "purpose-restate", "Remove a purpose comment that restates the name or signature."],
  [(t) => COMMENTED_OUT_CODE.test(t), "commented-out-code", "Delete commented-out code; git remembers."],
  [(t) => (RESTATING_VERB.test(t) || RESTATING_VERB_AMBIGUOUS.test(t)) && t.length <= 100, "restating-what", "Remove a comment that restates the code."],
  [(t) => /^(?:this\s+)?(?:function|method|helper|util(?:ity)?)\s+/i.test(t), "restating-what", "Remove a comment that restates the code."],
  [(t) => /^the\s+\w+(\s+\w+){0,3}\s*$/i.test(t) && t.length < 36, "restating-what", "Remove a short restating noun phrase."],
  [(t) => strict && t.length <= 80 && !t.includes("\n"), "strict-unmarked", "Strict: short comment with no reason or directive. Remove it or state the WHY."],
];

function classify(body) {
  const text = normalize(body);
  if (!text || isKeep(text)) return null;
  for (const [test, kind, suggestion] of RULES) {
    if (test(text)) return { kind, suggestion };
  }
  return null;
}

const BLOCK_MARKER_HIT = {
  kind: "block-marker-in-line-comment",
  suggestion: "Rewrite this line comment without a block comment opener or closer (write a glob as r/<name>.json); comment scanners read it as a block comment. Not fixed automatically.",
};

const DIVIDER = /^(?:[-=*#_\s]{4,}$|={3,}|-{3,})/;
const PROSE_KINDS = new Set(["restating-what", "purpose-restate", "ai-narration"]);
const JSDOC_PROSE_MAX = 40;

function classifyBlock(body, isJsDoc) {
  const hit = classify(body);
  if (hit && isJsDoc && PROSE_KINDS.has(hit.kind) && normalize(body).length > JSDOC_PROSE_MAX) return null;
  return hit;
}

function lineMarkers(suffix) {
  const markers = [];
  if (SQL_SUFFIXES.has(suffix)) markers.push("--");
  if (SLASH_SUFFIXES.has(suffix)) markers.push("//");
  if (HASH_SUFFIXES.has(suffix)) markers.push("#");
  return markers;
}

function quoteState(line, end) {
  let single = false;
  let double = false;
  let tick = false;
  for (let i = 0; i < end; i++) {
    const ch = line[i];
    if (ch === "\\") {
      i++;
      continue;
    }
    if (ch === "'" && !double && !tick) single = !single;
    else if (ch === '"' && !single && !tick) double = !double;
    else if (ch === "`" && !single && !double) tick = !tick;
  }
  return single || double || tick;
}

function findOutsideQuotes(line, marker) {
  let from = 0;
  for (;;) {
    const at = line.indexOf(marker, from);
    if (at === -1) return -1;
    if (marker === "//" && line[at - 1] === ":") {
      from = at + 2;
      continue;
    }
    if (!quoteState(line, at)) return at;
    from = at + marker.length;
  }
}

function scanContent(file, content) {
  const findings = [];
  const suffix = path.extname(file).toLowerCase();
  const markers = lineMarkers(suffix);
  const blockOpen = "/" + "*";
  const blockClose = "*" + "/";
  const lines = content.split(/\r?\n/);
  const hasBlockMarker = (text) => text.includes(blockOpen) || text.includes(blockClose);

  const push = (lineNo, text, hit, fixable = true) =>
    findings.push({
      kind: hit.kind,
      file,
      line: lineNo,
      snippet: text.trimEnd().slice(0, 160),
      suggestion: hit.suggestion,
      fixable,
    });

  const fullLineMarker = (stripped) =>
    markers.find((marker) => stripped.startsWith(marker) && !(marker === "#" && stripped.startsWith("#!")));

  const isDivider = (text, marker) => DIVIDER.test(normalize(text.trim().slice(marker.length)));

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const stripped = line.trim();
    const marker = fullLineMarker(stripped);

    if (marker) {
      const group = [{ lineNo: i + 1, text: line }];
      const divider = isDivider(line, marker);
      i++;
      while (
        !divider &&
        i < lines.length &&
        fullLineMarker(lines[i].trim()) === marker &&
        !isDivider(lines[i], marker)
      ) {
        group.push({ lineNo: i + 1, text: lines[i] });
        i++;
      }
      if (marker === "//") {
        for (const entry of group) {
          if (hasBlockMarker(entry.text)) push(entry.lineNo, entry.text, BLOCK_MARKER_HIT, false);
        }
      }
      const joined = group.map((entry) => normalize(entry.text.trim().slice(marker.length))).join(" ");
      const hit = classify(joined);
      if (hit) group.forEach((entry) => push(entry.lineNo, entry.text, hit));
      continue;
    }

    const open = line.indexOf(blockOpen);
    const slash = markers.includes("//") ? findOutsideQuotes(line, "//") : -1;
    if (open !== -1 && !quoteState(line, open) && (slash === -1 || slash > open)) {
      const close = line.indexOf(blockClose, open + 2);
      if (close !== -1) {
        const hit = classifyBlock(line.slice(open + 2, close), stripped.includes(blockOpen + "*"));
        const wholeLine =
          (stripped.startsWith(blockOpen) && stripped.endsWith(blockClose)) ||
          (stripped.startsWith("{" + blockOpen) && stripped.endsWith(blockClose + "}"));
        if (hit && wholeLine) push(i + 1, line, hit);
        i++;
        continue;
      }
      const start = i + 1;
      const blockLines = [line];
      i++;
      while (i < lines.length && !lines[i].includes(blockClose)) blockLines.push(lines[i++]);
      if (i < lines.length) blockLines.push(lines[i++]);

      const bodies = blockLines
        .map((blockLine, offset) => ({ offset, blockLine, body: normalize(blockLine.replace(blockOpen, "").replace(blockClose, "")) }))
        .filter(({ body }) => body && body !== "*");
      if (!bodies.length) continue;
      const blockHit = classifyBlock(bodies.map(({ body }) => body).join(" "), stripped.includes(blockOpen + "*"));
      if (blockHit) {
        blockLines.forEach((blockLine, offset) => push(start + offset, blockLine, blockHit));
        continue;
      }
      if (isKeep(bodies.map(({ body }) => body).join(" "))) continue;
      for (const { offset, blockLine, body } of bodies) {
        if (!body.startsWith("@")) continue;
        const hit = classify(body);
        if (hit) push(start + offset, blockLine, hit);
      }
      continue;
    }

    for (const trailingMarker of markers) {
      const at = findOutsideQuotes(line, trailingMarker);
      if (at === -1) continue;
      let hit = classify(line.slice(at + trailingMarker.length));
      if (!hit) {
        const trailing = line.match(INLINE_TRAILING_RESTATE);
        if (trailing) hit = classify(trailing[0]);
      }
      if (hit) push(i + 1, line, hit);
      if (trailingMarker === "//" && hasBlockMarker(line.slice(at))) push(i + 1, line, BLOCK_MARKER_HIT, false);
      break;
    }
    i++;
  }
  return findings;
}

function applyFixes(content, file, findings) {
  const drop = new Set(findings.map((f) => f.line));
  const markers = lineMarkers(path.extname(file).toLowerCase());
  const eol = content.includes("\r\n") ? "\r\n" : "\n";
  const out = [];
  let removed = 0;
  content.split(/\r?\n/).forEach((line, index) => {
    if (!drop.has(index + 1)) {
      out.push(line);
      return;
    }
    const stripped = line.trim();
    if (["//", "#", "--", "/" + "*", "*", "{/" + "*"].some((opener) => stripped.startsWith(opener))) {
      removed++;
      return;
    }
    for (const marker of markers) {
      const at = findOutsideQuotes(line, marker);
      if (at !== -1) {
        out.push(line.slice(0, at).trimEnd());
        removed++;
        return;
      }
    }
    out.push(line);
  });
  const collapsed = [];
  let blanks = 0;
  for (const line of out) {
    blanks = line.trim() === "" ? blanks + 1 : 0;
    if (blanks <= 2) collapsed.push(line);
  }
  return { text: collapsed.join(eol), removed };
}

function git(root, args) {
  return execFileSync("git", ["-C", root, ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
}

function scannable(rel) {
  const parts = rel.split("/");
  return CODE_SUFFIXES.has(path.extname(rel).toLowerCase()) && !parts.some((part) => SKIP_DIRS.has(part));
}

function listFiles(root, scope, base) {
  const raw = base
    ? git(root, ["diff", "--name-only", "--diff-filter=ACMR", "-z", base, "--", scope])
    : git(root, ["ls-files", "-z", "--", scope]);
  return raw
    .split("\0")
    .filter(Boolean)
    .filter(scannable)
    .filter((rel) => existsSync(path.join(root, rel)));
}

function parseArgs(argv) {
  const opts = { path: ".", diff: null, check: false, fix: false, strict: false, json: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--path" || arg === "--diff") {
      const value = argv[++i];
      if (!value) throw new Error(`${arg} needs a value`);
      opts[arg.slice(2)] = value;
    } else if (arg === "--check" || arg === "--fix" || arg === "--strict" || arg === "--json") {
      opts[arg.slice(2)] = true;
    } else if (arg === "-h" || arg === "--help") {
      console.log(USAGE);
      process.exit(0);
    } else {
      throw new Error(`unknown argument: ${arg}`);
    }
  }
  if (opts.check && opts.fix) throw new Error("--check and --fix cannot be used together");
  return opts;
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`${error.message}\n\n${USAGE}`);
    return 2;
  }
  strict = opts.strict;

  const target = path.resolve(opts.path);
  if (!existsSync(target)) {
    console.error(`path not found: ${target}`);
    return 2;
  }

  let root;
  let files;
  try {
    const dir = statSync(target).isDirectory() ? target : path.dirname(target);
    root = git(dir, ["rev-parse", "--show-toplevel"]).trim();
    if (opts.diff) git(root, ["rev-parse", "--verify", "--quiet", `${opts.diff}^{commit}`]);
    files = listFiles(root, path.relative(root, target) || ".", opts.diff);
  } catch {
    console.error(
      opts.diff
        ? `git ref not found: ${opts.diff}. Run: git fetch origin main`
        : `not inside a git repository: ${target}`,
    );
    return 2;
  }

  if (!files.length) {
    if (!opts.json) console.log("No code files to scan.");
    else console.log("[]");
    return 0;
  }
  console.error(`Scanning ${files.length} tracked file(s).`);

  const scan = () =>
    files.flatMap((rel) => scanContent(rel, readFileSync(path.join(root, rel), "utf8")));

  let findings = scan();

  if (opts.fix && findings.length) {
    const byFile = Map.groupBy
      ? Map.groupBy(findings, (f) => f.file)
      : findings.reduce((map, f) => map.set(f.file, [...(map.get(f.file) ?? []), f]), new Map());
    for (const [rel, fileFindings] of byFile) {
      const abs = path.join(root, rel);
      const before = readFileSync(abs, "utf8");
      const { text, removed } = applyFixes(before, rel, fileFindings.filter((f) => f.fixable));
      if (removed && text !== before) {
        writeFileSync(abs, text);
        if (!opts.json) console.log(`fixed ${rel}: ${removed} line(s)`);
      }
    }
    findings = scan();
  }

  if (opts.json) {
    console.log(JSON.stringify(findings, null, 2));
  } else if (!findings.length) {
    console.log("No narrative comments found.");
  } else {
    console.log(`Found ${findings.length} narrative comment line(s):\n`);
    for (const f of findings) {
      console.log(`${f.kind}  ${f.file}:${f.line}\n  ${f.snippet.trim()}\n  -> ${f.suggestion}\n`);
    }
  }
  if (opts.fix && !opts.json) console.log(`Fix done. Remaining: ${findings.length}`);

  return findings.length && (opts.check || opts.fix) ? 1 : 0;
}

process.exitCode = main();
