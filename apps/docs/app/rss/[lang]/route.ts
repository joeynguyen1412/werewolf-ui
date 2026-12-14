import { blogPosts, rssFeed } from "@/lib/blog"
import { isLang, locales } from "@/lib/i18n"

// The blog's RSS feed in each language, served at /blog/rss.xml and /vi/blog/rss.xml (next.config rewrites them here).
export const dynamic = "force-static"
export const dynamicParams = false
export const generateStaticParams = () => locales.map((lang) => ({ lang }))

export async function GET(_request: Request, { params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLang(lang)) return new Response("Not found", { status: 404 })
  return new Response(rssFeed(lang, blogPosts(lang, { drafts: false })), {
    headers: { "content-type": "application/rss+xml; charset=utf-8" },
  })
}
