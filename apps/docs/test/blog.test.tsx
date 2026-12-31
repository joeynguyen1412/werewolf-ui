import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"

import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { BlogIndex, BlogPostView } from "@/components/blog-view"
import { blogPost, blogPostDoc, blogPosts, blogSlugs, headingId, parsePost, rssFeed } from "@/lib/blog"
import { markdownFor } from "@/lib/docs/all"
import { blocksToMarkdown, parseMarkdown } from "@/lib/docs/markdown"
import { locales } from "@/lib/i18n"
import { sitePaths } from "@/lib/seo"

const SAMPLE = `---
title: "Kết quả & bài học"
description: "Agent <đọc> UI tốt đến đâu."
date: 2026-12-14
author: Joey Nguyen
tags: [AXIS, benchmark]
---

Mở đầu bài.

## Kết quả

Đoạn một.

![Biểu đồ](/blog/sample/chart.png "4:3")

### Đường cơ sở

> Một câu trích.

## Kết quả

<!-- ghi chú cho người viết -->

\`\`\`ts
## not a heading
\`\`\`
`

describe("a post file", () => {
  const post = parsePost(SAMPLE, "sample", "vi")

  test("front matter fills the post; a draft is off unless it says true", () => {
    expect(post).toMatchObject({
      slug: "sample",
      lang: "vi",
      title: "Kết quả & bài học",
      description: "Agent <đọc> UI tốt đến đâu.",
      date: "2026-12-14",
      author: "Joey Nguyen",
      tags: ["AXIS", "benchmark"],
      draft: false,
      readingMinutes: 1,
      source: "apps/docs/content/blog/sample.vi.md",
    })
    expect(post.image).toBeUndefined()
    expect(post.cover).toBeUndefined()
  })

  test("a cover is a path under public/", () => {
    const withCover = SAMPLE.replace("author: Joey Nguyen", "author: Joey Nguyen\ncover: /blog/sample/cover.webp")
    expect(parsePost(withCover, "sample", "vi").cover).toBe("/blog/sample/cover.webp")
    expect(() => parsePost(withCover.replace("cover: /", "cover: "), "sample", "vi")).toThrow(/cover must be a path/)
  })

  test("## and ### become sections with ASCII anchors; text before them is the lead; fences keep their #", () => {
    expect(post.lead).toEqual([{ type: "p", text: "Mở đầu bài." }])
    expect(post.sections.map((s) => s.id)).toEqual(["ket-qua", "ket-qua-2"])
    expect(post.sections[0].sections?.[0]).toMatchObject({ id: "duong-co-so", title: "Đường cơ sở" })
    expect(post.sections[0].blocks).toContainEqual({ type: "image", src: "/blog/sample/chart.png", alt: "Biểu đồ", ratio: "4:3" })
    expect(post.sections[0].sections?.[0].blocks).toEqual([{ type: "quote", text: "Một câu trích." }])
    expect(post.sections[1].blocks).toEqual([{ type: "code", code: "## not a heading", lang: "ts" }])
    expect(headingId("Đây là Đà Nẵng!")).toBe("day-la-da-nang")
  })

  test("a missing field or a bad date fails, so a broken post fails the build", () => {
    expect(() => parsePost(SAMPLE.replace(/^author:.*$/m, ""), "sample", "vi")).toThrow(/author/)
    expect(() => parsePost(SAMPLE.replace("2026-12-14", "14/12/2026"), "sample", "vi")).toThrow(/YYYY-MM-DD/)
    expect(() => parsePost(SAMPLE.replace("tags:", "draft: yes\ntags:"), "sample", "vi")).toThrow(/draft/)
    expect(() => parsePost("no front matter", "sample", "vi")).toThrow(/front matter/)
  })

  test("pictures, quotes and comments parse and print back", () => {
    const source = '![A chart](/blog/a/chart.png "16:9")\n\n> Quoted\n> on two lines.\n\n<!-- a note -->\n\nText.'
    const blocks = parseMarkdown(source)
    expect(blocks).toEqual([
      { type: "image", src: "/blog/a/chart.png", alt: "A chart", ratio: "16:9" },
      { type: "quote", text: "Quoted on two lines." },
      { type: "p", text: "Text." },
    ])
    expect(blocksToMarkdown(blocks)).toBe('![A chart](/blog/a/chart.png "16:9")\n\n> Quoted on two lines.\n\nText.')
  })
})

describe("demos in a post", () => {
  test("a ```demo <id> fence places a live sample; its text is what the Markdown version prints", () => {
    const blocks = parseMarkdown("```demo home-compare\nThe homepage comparison.\n```")
    expect(blocks).toEqual([{ type: "demo", id: "home-compare", text: "The homepage comparison." }])
    expect(blocksToMarkdown(blocks)).toBe("The homepage comparison.")
  })

  test("an unknown demo or one with no text fails, so a typo fails the build", () => {
    expect(() => parseMarkdown("```demo nope\nText.\n```")).toThrow(/unknown demo "nope"/)
    expect(() => parseMarkdown("```demo home-compare\n```")).toThrow(/needs text/)
  })

  test("the AXIS post draws the homepage comparison in the post's language", () => {
    for (const [lang, caption] of [["en", "not a measured result"], ["vi", "không phải kết quả đo được"]] as const) {
      const post = blogPost("axis-benchmark", lang, { drafts: true })!
      expect(post.lang).toBe(lang)
      const html = renderToStaticMarkup(<BlogPostView post={post} lang={lang} />)
      expect(html).toContain('data-slot="home-compare"')
      expect(html).toContain('data-slot="compare"')
      expect(html).toContain(caption)
    }
  })
})

describe("posts in content/blog", () => {
  const dir = path.join(process.cwd(), "content/blog")
  const files = fs.readdirSync(dir).filter((name) => name.endsWith(".md") && name !== "README.md")

  test("every file parses and uses no em dash", () => {
    expect(files.length).toBeGreaterThan(0)
    for (const name of files) expect(fs.readFileSync(path.join(dir, name), "utf8"), name).not.toContain(String.fromCharCode(0x2014))
    expect(blogSlugs({ drafts: true }).length).toBeGreaterThan(0)
  })

  test("the AXIS post is published in both languages: the list, sitemap, .md and feed show it", () => {
    expect(blogSlugs({ drafts: false })).toContain("axis-benchmark")
    expect(sitePaths()).toContain("/blog/axis-benchmark")
    for (const lang of locales) {
      const post = blogPost("axis-benchmark", lang, { drafts: false })!
      expect(post.lang).toBe(lang)
      expect(post.draft).toBe(false)
      expect(blogPosts(lang, { drafts: false }).map((p) => p.slug)).toContain("axis-benchmark")
      expect(rssFeed(lang, blogPosts(lang, { drafts: false }))).toContain("axis-benchmark")
      expect(markdownFor("/blog/axis-benchmark", lang)).toContain(post.title)
      expect(blogPostDoc("axis-benchmark", lang)?.title).toBe(post.title)
    }
  })

  test("every cover and share image is a file, and a cover brings its blurred stand-in", () => {
    const pub = path.join(process.cwd(), "public")
    for (const slug of blogSlugs({ drafts: true }))
      for (const lang of locales) {
        const post = blogPost(slug, lang, { drafts: true })!
        for (const file of [post.cover, post.image?.split("?")[0]]) if (file) expect(fs.existsSync(path.join(pub, file)), file).toBe(true)
        if (post.cover && fs.existsSync(path.join(pub, post.cover.replace(/(\.[a-z]+)$/, ".blur$1"))))
          expect(post.coverPlaceholder).toMatch(/^data:image\/webp;base64,/)
      }
    const axis = blogPost("axis-benchmark", "en", { drafts: false })!
    expect(axis.cover).toBe("/blog/axis-benchmark/cover.webp")
    expect(axis.image).toMatch(/^\/blog\/axis-benchmark\/og\.png\?v=/)
  })

  test("a share image's URL changes with the picture, so link previews don't keep an old one", () => {
    const pub = path.join(process.cwd(), "public")
    for (const slug of blogSlugs({ drafts: true }))
      for (const lang of locales) {
        const { image } = blogPost(slug, lang, { drafts: true })!
        if (!image) continue
        const [file, version] = image.split("?v=")
        const hash = createHash("sha256").update(fs.readFileSync(path.join(pub, file))).digest("hex")
        expect(version, `${slug}.${lang}`).toBe(hash.slice(0, 8))
      }
  })

  test("a post written in both languages goes out in both at once", () => {
    for (const slug of blogSlugs({ drafts: true })) {
      const [en, vi] = [blogPost(slug, "en", { drafts: true })!, blogPost(slug, "vi", { drafts: true })!]
      if (en.lang === vi.lang) continue
      expect(en.draft, slug).toBe(vi.draft)
      expect(en.date, slug).toBe(vi.date)
    }
  })

  test("a post in one language shows on both pages, with a note on the other one", () => {
    const html = renderToStaticMarkup(<BlogPostView post={parsePost(SAMPLE, "sample", "vi")} lang="en" />)
    expect(html).toContain("This post is in Vietnamese only for now")
    expect(html).toContain('lang="vi"')
  })
})

describe("pages", () => {
  const post = parsePost(SAMPLE, "sample", "vi")

  test("the list shows each post with its date, reading time and tags, linked to its page", () => {
    const html = renderToStaticMarkup(<BlogIndex posts={[post]} lang="vi" />)
    expect(html).toContain('href="/vi/blog/sample"')
    expect(html).toContain('dateTime="2026-12-14"')
    expect(html).toContain("1 phút đọc")
    expect(html).toContain("benchmark")
    expect(html).toContain('href="/vi/blog/rss.xml"')
  })

  test("a cover shows on the post page and on its card, decorative, and the card loads it lazily", () => {
    const covered = { ...post, cover: "/blog/sample/cover.webp", coverPlaceholder: "data:image/webp;base64,AAAA" }
    const card = renderToStaticMarkup(<BlogIndex posts={[covered]} lang="vi" />)
    expect(card).toContain('src="/blog/sample/cover.webp"')
    expect(card).toContain('src="data:image/webp;base64,AAAA"')
    expect(card).toContain('loading="lazy"')
    const page = renderToStaticMarkup(<BlogPostView post={covered} lang="vi" />)
    expect(page).toContain("aspect-ratio:40 / 21")
    expect(page).toContain('src="/blog/sample/cover.webp"')
    expect(page).toContain('loading="eager"')
    expect(page).toMatch(/<img[^>]*data-slot="image-full"[^>]*alt=""/)
    expect(renderToStaticMarkup(<BlogIndex posts={[post]} lang="vi" />)).not.toContain('data-slot="image"')
  })

  test("a card puts its cover beside the text, with corners that follow the card's", () => {
    const covered = { ...post, cover: "/blog/sample/cover.webp" }
    const card = renderToStaticMarkup(<BlogIndex posts={[covered]} lang="vi" />)
    const tag = (slot: string) => card.match(new RegExp(`<[^>]*data-slot="${slot}"[^>]*>`))?.[0] ?? ""
    for (const name of ["@container", "rounded-container", "p-sm"]) expect(tag("blog-post-row")).toContain(name)
    expect(card).toContain("@min-[35rem]:flex-row")
    expect(tag("image")).toContain("aspect-ratio:4 / 3")
    expect(card.match(/line-clamp-3/g)).toHaveLength(2)
    expect(card).not.toContain(post.author)
    expect(renderToStaticMarkup(<BlogPostView post={post} lang="vi" />)).toContain(post.author)
    expect(tag("image")).toContain("rounded-[max(calc(var(--radius-container)_-_var(--spacing-sm)_-_var(--border-width)),0px)]")
  })

  test("the list with no post shows an empty state", () => {
    const html = renderToStaticMarkup(<BlogIndex posts={[]} lang="en" />)
    expect(html).toContain('data-slot="empty-state"')
    expect(html).toContain("No posts yet")
  })

  test("a post page has one h1, its sections, and a draft badge only for a draft", () => {
    const html = renderToStaticMarkup(<BlogPostView post={post} lang="vi" />)
    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(html).toContain('id="ket-qua"')
    expect(html).toContain('id="duong-co-so"')
    expect(html).toContain("<blockquote")
    expect(html).not.toContain("Bản nháp")
    expect(renderToStaticMarkup(<BlogPostView post={{ ...post, draft: true }} lang="vi" />)).toContain("Bản nháp")
  })

  test("the list has Markdown in both languages", () => {
    for (const lang of locales) expect(markdownFor("/blog", lang)).toMatch(/^# Blog\n/)
  })
})

describe("RSS", () => {
  const post = parsePost(SAMPLE, "sample", "vi")

  test("the feed escapes text and links each post absolutely", () => {
    const feed = rssFeed("vi", [post])
    expect(feed).toContain("<title>Kết quả &amp; bài học</title>")
    expect(feed).toContain("Agent &lt;đọc&gt; UI")
    expect(feed).toContain("<link>https://www.werewolf-ui.dev/vi/blog/sample</link>")
    expect(feed).toContain('href="https://www.werewolf-ui.dev/vi/blog/rss.xml" rel="self"')
    expect(feed).toContain("<pubDate>Mon, 14 Dec 2026 00:00:00 GMT</pubDate>")
    expect(feed).toContain("<category>AXIS</category>")
  })

  test("the route serves RSS for each language and 404s the rest", async () => {
    const { GET, generateStaticParams } = await import("@/app/rss/[lang]/route")
    const get = (lang: string) => GET(new Request("http://localhost/x"), { params: Promise.resolve({ lang }) })
    const ok = await get("en")
    expect(ok.headers.get("content-type")).toBe("application/rss+xml; charset=utf-8")
    expect(await ok.text()).toContain("<rss version=\"2.0\"")
    expect((await get("fr")).status).toBe(404)
    expect(generateStaticParams()).toEqual([{ lang: "en" }, { lang: "vi" }])
  })
})
