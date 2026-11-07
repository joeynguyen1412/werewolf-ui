#!/usr/bin/env python3
"""Find narrative (WHAT) comments: line comments that only restate the next line of code.

Usage:
  deslop_comments.py --check [--path P ...] [--diff BASE] [--json]
  deslop_comments.py --fix   [--path P ...] [--diff BASE]

Default mode flags short single-line comments that start with an action verb
("Set the value", "Loop over items") and give no reason. It never flags
directives, license or security notes, TODO/FIXME/NOTE, doc comments, or any
comment that states a reason (because, so, avoid, must, ...). Without --path
it scans every tracked source file. With --diff BASE it only reports comment
lines added since BASE (merge-base).
"""
import argparse, json, re, subprocess, sys
from pathlib import Path

EXT = {".ts": "//", ".tsx": "//", ".js": "//", ".mjs": "//", ".cjs": "//", ".jsx": "//",
       ".py": "#", ".sh": "#"}
SKIP_DIRS = ("node_modules/", "dist/", ".next/", "packages/vibe-test/runs/")

VERBS = {
    "set", "get", "create", "initialize", "initialise", "init", "loop", "iterate", "return",
    "call", "check", "define", "declare", "import", "export", "add", "remove", "update",
    "increment", "decrement", "assign", "compute", "calculate", "render", "handle", "build",
    "read", "write", "parse", "convert", "validate", "fetch", "store", "save", "load",
    "print", "log", "run", "start", "stop", "open", "close", "append", "push", "pop",
    "find", "filter", "map", "sort", "reset", "clear", "use", "make", "apply", "wrap",
    "register", "attach", "bind", "send", "emit", "trigger", "show", "hide", "toggle",
}
KEEP = re.compile(
    r"eslint|prettier|ts-|@ts|istanbul|c8 |noqa|pragma|type:|^!|license|copyright|spdx|"
    r"todo|fixme|hack|note|xxx|security|unsafe|safe|warn|deprecat|https?://|"
    r"because|since|so that|so we|so the|so it|otherwise|avoid|must|never|always|"
    r"workaround|only|instead|even if|unless|until|before|after|when|while|"
    r"in case|prevent|ensure|required|needed|bug|issue|#\d", re.I)


def comment_of(line, marker):
    s = line.strip()
    if marker == "//":
        m = re.fullmatch(r"(?:\{)?/\*\s*([^*].*?)\s*\*/(?:\})?", s)
        if m and not s.startswith("/**"):
            return m.group(1)
    if not s.startswith(marker) or s.startswith(marker + "!") or s.startswith("#!"):
        return None
    return s[len(marker):].strip()


def narrative(text):
    if not text or KEEP.search(text):
        return False
    words = re.findall(r"[A-Za-z']+", text)
    return 0 < len(words) <= 8 and words[0].lower() in VERBS and not text.endswith(":")


def files(paths):
    out = subprocess.run(["git", "ls-files", *paths], capture_output=True, text=True, check=True).stdout
    return [f for f in out.splitlines()
            if Path(f).suffix in EXT and not any(d in f for d in SKIP_DIRS) and f != "scripts/deslop_comments.py"]


def added_lines(base):
    mb = subprocess.run(["git", "merge-base", base, "HEAD"], capture_output=True, text=True)
    ref = mb.stdout.strip() if mb.returncode == 0 else base
    d = subprocess.run(["git", "diff", "-U0", ref, "--", "."], capture_output=True, text=True, check=True).stdout
    res, cur = {}, None
    for l in d.splitlines():
        if l.startswith("+++ b/"):
            cur = l[6:]
        elif l.startswith("@@") and cur:
            m = re.search(r"\+(\d+)(?:,(\d+))?", l)
            n = int(m.group(2)) if m.group(2) is not None else 1
            res.setdefault(cur, set()).update(range(int(m.group(1)), int(m.group(1)) + n))
    return res


def scan(fs, only=None):
    found = []
    for f in fs:
        marker = EXT[Path(f).suffix]
        try:
            lines = Path(f).read_text(encoding="utf-8").splitlines()
        except (OSError, UnicodeDecodeError):
            continue
        for i, line in enumerate(lines, 1):
            if only is not None and i not in only.get(f, ()):
                continue
            t = comment_of(line, marker)
            if t is None or not narrative(t):
                continue
            # A multi-line comment block is prose, not a one-line label.
            prev = comment_of(lines[i - 2], marker) if i > 1 else None
            nxt = comment_of(lines[i], marker) if i < len(lines) else None
            if prev is not None or nxt is not None:
                continue
            found.append({"file": f, "line": i, "text": t})
    return found


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--check", action="store_true")
    g.add_argument("--fix", action="store_true")
    ap.add_argument("--diff", metavar="BASE")
    ap.add_argument("--path", action="append", default=[])
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    only = added_lines(a.diff) if a.diff else None
    fs = files(a.path or ["."])
    if only is not None:
        fs = [f for f in fs if f in only]
    found = scan(fs, only)
    if a.fix:
        by = {}
        for x in found:
            by.setdefault(x["file"], set()).add(x["line"])
        for f, ls in by.items():
            lines = Path(f).read_text(encoding="utf-8").splitlines(keepends=True)
            Path(f).write_text("".join(l for i, l in enumerate(lines, 1) if i not in ls), encoding="utf-8")
        print(f"removed {len(found)} narrative comment(s)")
        return 0
    if a.json:
        print(json.dumps(found, indent=2))
    else:
        for x in found:
            print(f"{x['file']}:{x['line']}: narrative comment: {x['text']}")
        print(f"{len(found)} narrative comment(s)")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
