import { execFileSync } from "node:child_process"
import { existsSync, statSync } from "node:fs"
import { dirname, join } from "node:path"

import { isDocSlug } from "@/lib/docs"
import type { Lang } from "@/lib/i18n"
import { LEGAL_PATHS } from "@/lib/legal"
import { componentPath, components } from "@/lib/nav"

export function repoRootFromCwd(cwd = process.cwd()): string {
  const candidates = [cwd, join(cwd, ".."), join(cwd, "../..")]
  for (const dir of candidates) {
    if (existsSync(join(dir, "apps/docs/app/sitemap.ts")) && existsSync(join(dir, "components"))) return dir
  }
  let dir = cwd
  for (let i = 0; i < 8; i += 1) {
    if (existsSync(join(dir, "apps/docs/app/sitemap.ts"))) return dir
    const parent = dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  throw new Error(`werewolf-ui repo root not found from cwd ${cwd}`)
}

function docSource(slug: string): string {
  const file = slug === "design-skill" ? "skill.ts" : `${slug}.ts`
  return `apps/docs/lib/docs/${file}`
}

export function sourcesFor(path: string, lang: Lang): string[] {
  if (path === "/") return ["apps/docs/lib/docs/home.ts"]
  if (path === "/features") return ["apps/docs/app/[lang]/features/page.tsx"]
  if (path === "/pricing") return ["apps/docs/app/[lang]/pricing/page.tsx"]
  if (path === "/docs/foundations/colors") {
    return ["apps/docs/lib/docs/reference.ts", "apps/docs/app/[lang]/(docs)/docs/foundations/colors/page.tsx"]
  }
  if (path === "/docs/tokens") {
    return ["apps/docs/lib/docs/reference.ts", "apps/docs/app/[lang]/(docs)/docs/tokens/page.tsx"]
  }
  if (path === "/components") return ["apps/docs/lib/docs/reference.ts"]
  if (path === LEGAL_PATHS.terms) return [lang === "vi" ? "apps/docs/lib/legal/terms.vi.md" : "apps/docs/lib/legal/terms.en.md"]
  if (path === LEGAL_PATHS.privacy) {
    return [lang === "vi" ? "apps/docs/lib/legal/privacy.vi.md" : "apps/docs/lib/legal/privacy.en.md"]
  }
  if (path === LEGAL_PATHS.license) return ["apps/docs/lib/legal/license.en.md"]

  const docs = /^\/docs\/([^/]+)$/.exec(path)
  if (docs && isDocSlug(docs[1])) {
    const slug = docs[1]
    const files = [docSource(slug)]
    if (slug === "changelog") files.push("apps/docs/lib/docs/release.ts")
    if (slug === "design-skill") {
      files.push("skills/werewolf-design/SKILL.md")
      if (lang === "vi") files.push("apps/docs/lib/dictionaries/vi-copy/skill.md")
    }
    return files
  }

  const component = components.find((item) => componentPath(item.name) === path)
  if (component) {
    const files = [`components/${component.name}.spec.json`]
    if (lang === "vi") files.push(`apps/docs/lib/dictionaries/vi-copy/specs/${component.name}.json`)
    return files
  }

  throw new Error(`No sitemap source mapping for ${path}`)
}

function latestGitDate(root: string, files: string[]): Date | null {
  const existing = files.filter((file) => existsSync(join(root, file)))
  if (!existing.length) return null
  try {
    const out = execFileSync("git", ["log", "-1", "--format=%cI", "--", ...existing], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 5000,
    }).trim()
    if (!out) return null
    const date = new Date(out)
    return Number.isNaN(date.getTime()) ? null : date
  } catch {
    return null
  }
}

function latestFsDate(root: string, files: string[]): Date | null {
  let max = 0
  for (const file of files) {
    const full = join(root, file)
    if (existsSync(full)) max = Math.max(max, statSync(full).mtimeMs)
  }
  return max > 0 ? new Date(max) : null
}

export function lastModifiedFor(path: string, lang: Lang, cwd = process.cwd()): Date {
  const root = repoRootFromCwd(cwd)
  const files = sourcesFor(path, lang)
  const date = latestGitDate(root, files) ?? latestFsDate(root, files)
  if (!date) throw new Error(`No lastmod source for ${path}`)
  return date
}
