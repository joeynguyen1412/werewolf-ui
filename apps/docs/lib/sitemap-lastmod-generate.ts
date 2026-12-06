import { execFileSync } from "node:child_process"
import { existsSync, writeFileSync } from "node:fs"
import { join } from "node:path"

import { localePath, locales } from "@/lib/i18n"
import { sitePaths } from "@/lib/seo"
import { repoRootFromCwd, SITEMAP_LASTMOD_JSON, sourcesFor } from "@/lib/sitemap-lastmod"

export function isShallowRepository(root = repoRootFromCwd()): boolean {
  try {
    return (
      execFileSync("git", ["rev-parse", "--is-shallow-repository"], {
        cwd: root,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).trim() === "true"
    )
  } catch {
    return true
  }
}

function gitLastModified(root: string, files: string[]): string | undefined {
  const existing = files.filter((file) => existsSync(join(root, file)))
  if (!existing.length) return undefined
  try {
    const out = execFileSync("git", ["log", "-1", "--format=%cI", "--", ...existing], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 5000,
    }).trim()
    return out || undefined
  } catch {
    return undefined
  }
}

export function buildLastmodMap(cwd = process.cwd()): Record<string, string> {
  const root = repoRootFromCwd(cwd)
  if (isShallowRepository(root)) {
    throw new Error("Refusing to generate sitemap lastmod from a shallow git clone")
  }
  const map: Record<string, string> = {}
  for (const path of sitePaths()) {
    for (const lang of locales) {
      const iso = gitLastModified(root, sourcesFor(path, lang))
      if (iso) map[localePath(lang, path)] = iso
    }
  }
  return map
}

export function serializeLastmod(map: Record<string, string>): string {
  return `${JSON.stringify(map, Object.keys(map).sort(), 2)}\n`
}

export function writeSitemapLastmod(cwd = process.cwd()): { file: string; count: number } {
  const root = repoRootFromCwd(cwd)
  const map = buildLastmodMap(cwd)
  const file = join(root, SITEMAP_LASTMOD_JSON)
  writeFileSync(file, serializeLastmod(map))
  return { file, count: Object.keys(map).length }
}
