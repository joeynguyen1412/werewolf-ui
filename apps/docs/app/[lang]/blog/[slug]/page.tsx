import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { BlogPostView } from "@/components/blog-view"
import { JsonLd } from "@/components/json-ld"
import { BLOG_PATH, blogPost, blogPostPath, blogSlugs } from "@/lib/blog"
import { getDictionary } from "@/lib/dictionaries"
import { localePath, type Lang } from "@/lib/i18n"
import { absoluteUrl, breadcrumbList } from "@/lib/json-ld"
import { pageMetadata } from "@/lib/seo"
import { SITE_URL } from "@/lib/site-url.mjs"

// Only published posts are built. A draft has no page in a build (dynamicParams is false), only in `npm run dev`.
export const dynamicParams = false
export const generateStaticParams = () => blogSlugs().map((slug) => ({ slug }))

type Props = { params: Promise<{ lang: string; slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params
  const post = blogPost(slug, lang as Lang)
  if (!post) return { title: "Not found" }
  const metadata = pageMetadata({
    lang: lang as Lang,
    path: blogPostPath(slug),
    title: `${post.title} · ${getDictionary(lang as Lang).blog.title} · Werewolf`,
    description: post.description,
    ogTitle: post.title,
  })
  const image = post.image ? { url: `${SITE_URL}${post.image}`, width: 1200, height: 630, alt: post.title } : null
  return {
    ...metadata,
    alternates: {
      ...metadata.alternates,
      types: { ...metadata.alternates?.types, "application/rss+xml": localePath(lang as Lang, `${BLOG_PATH}/rss.xml`) },
    },
    authors: [{ name: post.author }],
    keywords: post.tags,
    openGraph: {
      ...metadata.openGraph,
      type: "article",
      publishedTime: post.date,
      ...(post.updated ? { modifiedTime: post.updated } : {}),
      authors: [post.author],
      tags: post.tags,
      ...(image ? { images: [image] } : {}),
    },
    ...(image ? { twitter: { ...metadata.twitter, images: [image.url] } } : {}),
    ...(post.draft ? { robots: { index: false, follow: false } } : {}),
  }
}

export default async function BlogPostPage({ params }: Props) {
  const { lang, slug } = await params
  const typedLang = lang as Lang
  const post = blogPost(slug, typedLang)
  if (!post) notFound()
  const dict = getDictionary(typedLang)
  const url = absoluteUrl(typedLang, blogPostPath(slug))
  return (
    <>
      <JsonLd
        data={breadcrumbList(typedLang, [
          { name: "Werewolf", path: "/" },
          { name: dict.blog.title, path: BLOG_PATH },
          { name: post.title, path: blogPostPath(slug) },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          description: post.description,
          datePublished: post.date,
          dateModified: post.updated ?? post.date,
          inLanguage: post.lang,
          author: { "@type": "Person", name: post.author },
          keywords: post.tags.join(", "),
          mainEntityOfPage: url,
          url,
          image: `${SITE_URL}${post.image ?? (typedLang === "vi" ? "/og/og-vi.png" : "/og/og-default.png")}`,
        }}
      />
      <BlogPostView post={post} lang={typedLang} />
    </>
  )
}
