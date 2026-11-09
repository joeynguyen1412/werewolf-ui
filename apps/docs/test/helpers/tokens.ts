import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { build } from "@werewolf-ui/tokens/build"

export const repoRoot = path.resolve(import.meta.dirname, "../../../..")

type TokenMap = Record<string, string>

/** Rebuilds the token files in `out` when they hold a different set of tokens than a fresh build. True when it did. */
export async function ensureBuiltTokens(out: string, names: string[]) {
  const file = path.join(out, "json/dark.json")
  const have = fs.existsSync(file) ? Object.keys(JSON.parse(fs.readFileSync(file, "utf8")).tokens) : []
  const fresh = have.length === names.length && names.every((name) => have.includes(name))
  if (!fresh) await build({ out })
  return !fresh
}

export async function buildTokens() {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "ww-docs-"))
  await build({ out })
  const read = (mode: string): TokenMap =>
    JSON.parse(fs.readFileSync(path.join(out, "json", `${mode}.json`), "utf8")).tokens
  const dark = read("dark")
  return { out, dark, light: read("light"), names: Object.keys(dark), tailwindCss: path.join(out, "web/tailwind.css") }
}
