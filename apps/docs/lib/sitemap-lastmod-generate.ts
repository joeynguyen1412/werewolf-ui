import { execFileSync } from "node:child_process"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

import { localePath, locales } from "@/lib/i18n"
import { sitePaths } from "@/lib/seo"
import { repoRootFromCwd, SITEMAP_LASTMOD_JSON, sourcesFor } from "@/lib/sitemap-lastmod"

export const LASTMOD_LAG_DAYS = 3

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
    const out = execFileSync("git", ["log", "-1", "--format=%cs", "--", ...existing], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 5000,
    }).trim()
    return /^\d{4}-\d{2}-\d{2}$/.test(out) ? out : undefined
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
      const date = gitLastModified(root, sourcesFor(path, lang))
      if (date) map[localePath(lang, path)] = date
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

export function utcToday(now = new Date()): string {
  return now.toISOString().slice(0, 10)
}

export function daysBetween(later: string, earlier: string): number {
  const a = Date.parse(`${later}T00:00:00Z`)
  const b = Date.parse(`${earlier}T00:00:00Z`)
  if (Number.isNaN(a) || Number.isNaN(b)) throw new Error(`Invalid lastmod date: ${later} or ${earlier}`)
  return Math.round((a - b) / 86_400_000)
}

export type LastmodCheckFailure = {
  path: string
  gitDate: string
  jsonDate: string | null
  lagDays: number
}

export function checkLastmod(
  committed: Record<string, string>,
  gitMap: Record<string, string>,
  today = utcToday(),
): { ok: boolean; failures: LastmodCheckFailure[] } {
  const failures: LastmodCheckFailure[] = []
  for (const [path, gitDate] of Object.entries(gitMap)) {
    const jsonDate = committed[path]
    if (!jsonDate) {
      const lagDays = daysBetween(today, gitDate)
      if (lagDays > LASTMOD_LAG_DAYS) failures.push({ path, gitDate, jsonDate: null, lagDays })
      continue
    }
    const lagDays = daysBetween(gitDate, jsonDate)
    if (lagDays > LASTMOD_LAG_DAYS) failures.push({ path, gitDate, jsonDate, lagDays })
  }
  return { ok: failures.length === 0, failures }
}

export function readCommittedLastmod(cwd = process.cwd()): Record<string, string> {
  const file = join(repoRootFromCwd(cwd), SITEMAP_LASTMOD_JSON)
  return JSON.parse(readFileSync(file, "utf8")) as Record<string, string>
}

export function formatLastmodFailures(failures: LastmodCheckFailure[]): string {
  const lines = [
    `Sitemap lastmod lags git by more than ${LASTMOD_LAG_DAYS} days:`,
    ...failures.map((item) =>
      item.jsonDate
        ? `  ${item.path}  json=${item.jsonDate}  git=${item.gitDate}  lag=${item.lagDays}d`
        : `  ${item.path}  missing from JSON  git=${item.gitDate}  lag=${item.lagDays}d vs today`,
    ),
  ]
  return lines.join("\n")
}
