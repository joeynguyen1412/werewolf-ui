#!/usr/bin/env node
// Writes apps/docs/lib/sitemap-lastmod.json from full git history.
// Usage: npm run sitemap-lastmod -w @werewolf-ui/docs
import { execFileSync } from "node:child_process"

const { repoRootFromCwd } = await import("../lib/sitemap-lastmod.ts")
const { isShallowRepository, writeSitemapLastmod } = await import("../lib/sitemap-lastmod-generate.ts")

const root = repoRootFromCwd()
try {
  execFileSync("git", ["fetch", "origin"], { cwd: root, stdio: "inherit" })
} catch {
  console.warn("git fetch failed; generating lastmod from local history")
}
if (isShallowRepository(root)) {
  console.error("Refusing to generate sitemap lastmod from a shallow git clone")
  process.exit(1)
}
const { file, count } = writeSitemapLastmod()
console.log(`Wrote ${count} lastmod dates to ${file}`)
