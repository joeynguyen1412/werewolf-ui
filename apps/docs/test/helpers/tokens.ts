import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { build } from "@werewolf-ui/tokens/build"
import { readBuiltTokens } from "@werewolf-ui/tokens/read"

export const repoRoot = path.resolve(import.meta.dirname, "../../../..")

type TokenMap = Record<string, string>

/** Rebuilds the token files in `out` when they hold a different set of tokens than a fresh build. True when it did. */
export async function ensureBuiltTokens(out: string, names: string[]) {
  const jsonDir = path.join(out, "json")
  let have: string[] = []
  if (fs.existsSync(path.join(jsonDir, "werewolf.resolver.json"))) {
    try {
      have = Object.keys(readBuiltTokens(jsonDir, { theme: "dark" }).tokens)
    } catch {
      have = []
    }
  }
  const fresh = have.length === names.length && names.every((name) => have.includes(name))
  if (!fresh) await build({ out })
  return !fresh
}

export async function buildTokens() {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "ww-docs-"))
  await build({ out })
  const jsonDir = path.join(out, "json")
  const read = (mode: "dark" | "light"): TokenMap =>
    readBuiltTokens(jsonDir, { theme: mode }).tokens as TokenMap
  const dark = read("dark")
  return { out, dark, light: read("light"), names: Object.keys(dark), tailwindCss: path.join(out, "web/tailwind.css") }
}
