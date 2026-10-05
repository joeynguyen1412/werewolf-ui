import fs from "node:fs"
import path from "node:path"

/** Built token JSON. Next runs with cwd apps/docs; vitest often runs from the monorepo root. */
export function readTokenValues(mode: "dark" | "light"): Record<string, string> {
  const candidates = [
    path.join(process.cwd(), "dist/tokens/json", `${mode}.json`),
    path.join(process.cwd(), "../../dist/tokens/json", `${mode}.json`),
  ]
  const file = candidates.find((f) => fs.existsSync(f))
  if (!file) throw new Error(`token JSON not found for ${mode} (cwd ${process.cwd()})`)
  return JSON.parse(fs.readFileSync(file, "utf8")).tokens
}
