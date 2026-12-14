import { existsSync } from "node:fs"
import { dirname, join } from "node:path"

import { BLOG_PATH, blogPost, blogPosts, blogPostPath } from "@/lib/blog"
import type { Lang } from "@/lib/i18n"
import { localePath } from "@/lib/i18n"
import { LEGAL_PATHS } from "@/lib/legal"
import { componentPath, components } from "@/lib/nav"

export const SITEMAP_LASTMOD_JSON = "apps/docs/lib/sitemap-lastmod.json"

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
  if (path === "/pricing") return []
  if (path === "/docs/foundations/colors") {
    return ["apps/docs/lib/docs/reference.ts", "apps/docs/app/[lang]/(docs)/docs/foundations/colors/page.tsx"]
  }
  if (path === "/docs/tokens") {
    return ["apps/docs/lib/docs/reference.ts", "apps/docs/app/[lang]/(docs)/docs/tokens/page.tsx"]
  }
  if (path === "/components") return ["apps/docs/lib/docs/reference.ts"]
  // The list changes with its posts; with none it is dated on the module that renders it.
  if (path === BLOG_PATH) {
    const posts = blogPosts(lang, { drafts: false }).map((post) => post.source)
    return posts.length ? posts : ["apps/docs/lib/blog.ts"]
  }
  if (path.startsWith(`${BLOG_PATH}/`)) {
    const post = blogPost(path.slice(BLOG_PATH.length + 1), lang, { drafts: false })
    if (post && blogPostPath(post.slug) === path) return [post.source]
  }
  if (path === LEGAL_PATHS.terms) return [lang === "vi" ? "apps/docs/lib/legal/terms.vi.md" : "apps/docs/lib/legal/terms.en.md"]
  if (path === LEGAL_PATHS.privacy) {
    return [lang === "vi" ? "apps/docs/lib/legal/privacy.vi.md" : "apps/docs/lib/legal/privacy.en.md"]
  }
  if (path === LEGAL_PATHS.license) return ["apps/docs/lib/legal/license.en.md"]

  const docs = /^\/docs\/([^/]+)$/.exec(path)
  if (docs) {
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

export function lastModifiedFromMap(map: Record<string, string>, path: string, lang: Lang): string | undefined {
  const value = map[localePath(lang, path)]
  return value || undefined
}
