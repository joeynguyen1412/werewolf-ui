import type { Metadata } from "next"

import { BlogIndex } from "@/components/blog-view"
import { JsonLd } from "@/components/json-ld"
import { BLOG_PATH, blogPosts } from "@/lib/blog"
import { getDictionary } from "@/lib/dictionaries"
import { localePath, type Lang } from "@/lib/i18n"
import { breadcrumbList } from "@/lib/json-ld"
import { pageMetadata } from "@/lib/seo"

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = (await params).lang as Lang
  const dict = getDictionary(lang)
  const metadata = pageMetadata({
    lang,
    path: BLOG_PATH,
    title: `${dict.blog.title} · Werewolf`,
    description: dict.blog.description,
  })
  return {
    ...metadata,
    alternates: {
      ...metadata.alternates,
      types: { ...metadata.alternates?.types, "application/rss+xml": localePath(lang, `${BLOG_PATH}/rss.xml`) },
    },
  }
}

export default async function BlogPage({ params }: Props) {
  const lang = (await params).lang as Lang
  const dict = getDictionary(lang)
  return (
    <>
      <JsonLd
        data={breadcrumbList(lang, [
          { name: "Werewolf", path: "/" },
          { name: dict.blog.title, path: BLOG_PATH },
        ])}
      />
      <BlogIndex posts={blogPosts(lang)} lang={lang} />
    </>
  )
}
