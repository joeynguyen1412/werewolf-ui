#!/usr/bin/env node
// Writes apps/docs/lib/sitemap-lastmod.json from full git history.
// Usage: npm run sitemap-lastmod -w @werewolf-ui/docs
//        SITEMAP_LASTMOD_SKIP_FETCH=1 or --skip-fetch skips git fetch (CI, after a full checkout).
import { execFileSync } from "node:child_process"

const { repoRootFromCwd } = await import("../lib/sitemap-lastmod.ts")
const { isShallowRepository, writeSitemapLastmod } = await import("../lib/sitemap-lastmod-generate.ts")

const root = repoRootFromCwd()
const skipFetch = process.env.SITEMAP_LASTMOD_SKIP_FETCH === "1" || process.argv.includes("--skip-fetch")
if (!skipFetch) {
  try {
    execFileSync("git", ["fetch", "origin"], { cwd: root, stdio: "inherit" })
  } catch {
    console.warn("git fetch failed; generating lastmod from local history")
  }
}
if (isShallowRepository(root)) {
  console.error("Refusing to generate sitemap lastmod from a shallow git clone")
  process.exit(1)
}
const { file, count } = writeSitemapLastmod()
console.log(`Wrote ${count} lastmod dates to ${file}`)
