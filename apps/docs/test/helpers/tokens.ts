import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { build } from "@werewolf-ui/tokens/build"

export const repoRoot = path.resolve(import.meta.dirname, "../../../..")

type TokenMap = Record<string, string>

/** Builds tokens from the repo's default seed into a temp dir. */
export async function buildTokens() {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "ww-docs-"))
  await build({ out })
  const read = (mode: string): TokenMap =>
    JSON.parse(fs.readFileSync(path.join(out, "json", `${mode}.json`), "utf8")).tokens
  const dark = read("dark")
  return { out, dark, light: read("light"), names: Object.keys(dark), tailwindCss: path.join(out, "web/tailwind.css") }
}
