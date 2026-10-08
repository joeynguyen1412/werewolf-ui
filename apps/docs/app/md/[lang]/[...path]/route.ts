import { markdownFor, pathFromMarkdown } from "@/lib/docs/all"
import { isLang, locales } from "@/lib/i18n"
import { sitePaths } from "@/lib/seo"

// The Markdown version of every page, served at the page's path plus .md (next.config rewrites /x.md to here).
export const dynamic = "force-static"
export const dynamicParams = false

export const generateStaticParams = () =>
  locales.flatMap((lang) => sitePaths().map((path) => ({ lang, path: path === "/" ? ["index"] : path.slice(1).split("/") })))

export async function GET(_request: Request, { params }: { params: Promise<{ lang: string; path: string[] }> }) {
  const { lang, path } = await params
  const markdown = isLang(lang) ? markdownFor(pathFromMarkdown(path), lang) : null
  if (!markdown) return new Response("Not found", { status: 404 })
  return new Response(markdown, { headers: { "content-type": "text/markdown; charset=utf-8" } })
}
