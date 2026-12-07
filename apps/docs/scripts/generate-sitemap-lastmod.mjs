#!/usr/bin/env node
// Usage: npm run sitemap-lastmod -w @werewolf-ui/docs [--skip-fetch] [--check]
import { execFileSync } from "node:child_process"

const { repoRootFromCwd } = await import("../lib/sitemap-lastmod.ts")
const {
  buildLastmodMap,
  checkLastmod,
  formatLastmodFailures,
  isShallowRepository,
  LASTMOD_LAG_DAYS,
  readCommittedLastmod,
  writeSitemapLastmod,
} = await import("../lib/sitemap-lastmod-generate.ts")

const root = repoRootFromCwd()
const skipFetch = process.env.SITEMAP_LASTMOD_SKIP_FETCH === "1" || process.argv.includes("--skip-fetch")
const checkOnly = process.argv.includes("--check")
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
if (checkOnly) {
  const committed = readCommittedLastmod()
  const result = checkLastmod(committed, buildLastmodMap())
  if (!result.ok) {
    console.error(formatLastmodFailures(result.failures))
    process.exit(1)
  }
  console.log(`Sitemap lastmod is within ${LASTMOD_LAG_DAYS} days of git history (${Object.keys(committed).length} URLs)`)
} else {
  const { file, count } = writeSitemapLastmod()
  console.log(`Wrote ${count} lastmod dates to ${file}`)
}
