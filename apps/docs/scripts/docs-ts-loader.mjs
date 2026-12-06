import { existsSync, readFileSync } from "node:fs"
import { dirname, extname, join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const docsRoot = join(dirname(fileURLToPath(import.meta.url)), "..")
const repoRoot = join(docsRoot, "../..")

function resolveAlias(specifier) {
  if (specifier.startsWith("@/registry/")) return join(repoRoot, "registry", specifier.slice("@/registry/".length))
  if (specifier.startsWith("@/specs/")) return join(repoRoot, "components", specifier.slice("@/specs/".length))
  if (specifier.startsWith("@/")) return join(docsRoot, specifier.slice(2))
  return null
}

function withExt(abs) {
  if (existsSync(abs) && extname(abs)) return abs
  for (const ext of [".ts", ".tsx", ".js", ".mjs", ".json"]) {
    if (existsSync(abs + ext)) return abs + ext
  }
  for (const ext of [".ts", ".tsx", ".js", ".mjs"]) {
    const idx = join(abs, "index" + ext)
    if (existsSync(idx)) return idx
  }
  return null
}

export async function resolve(specifier, context, nextResolve) {
  const aliased = resolveAlias(specifier)
  if (aliased) {
    const file = withExt(aliased)
    if (!file) throw new Error(`Cannot resolve ${specifier} -> ${aliased}`)
    return { url: pathToFileURL(file).href, shortCircuit: true }
  }
  if (specifier.startsWith(".") && context.parentURL) {
    const parentDir = dirname(fileURLToPath(context.parentURL))
    const file = withExt(join(parentDir, specifier))
    if (file) return { url: pathToFileURL(file).href, shortCircuit: true }
  }
  return nextResolve(specifier, context)
}

export async function load(url, context, nextLoad) {
  if (url.startsWith("file:") && url.endsWith(".json")) {
    return { format: "json", shortCircuit: true, source: readFileSync(fileURLToPath(url), "utf8") }
  }
  return nextLoad(url, context)
}
