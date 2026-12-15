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

  test("the AXIS post is a draft: no build, list, sitemap, .md or feed shows it", () => {
    for (const lang of locales) {
      expect(blogPost("axis-benchmark", lang, { drafts: true })?.draft).toBe(true)
      expect(blogPost("axis-benchmark", lang, { drafts: false })).toBeNull()
    }
    expect(blogSlugs({ drafts: false })).not.toContain("axis-benchmark")
    expect(sitePaths()).not.toContain("/blog/axis-benchmark")
    for (const lang of locales) {
      expect(blogPosts(lang, { drafts: false }).map((p) => p.slug)).not.toContain("axis-benchmark")
      expect(rssFeed(lang, blogPosts(lang, { drafts: false }))).not.toContain("axis-benchmark")
      expect(markdownFor("/blog/axis-benchmark", lang)).toBeNull()
      expect(blogPostDoc("axis-benchmark", lang)).toBeNull()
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
