// Blog posts are written by hand in Markdown, one file per post and language, in content/blog:
// `<slug>.vi.md` and `<slug>.en.md`. The file name is the URL (/blog/<slug>), the front matter carries the title,
// description, date, author and tags, and the body is the Markdown that lib/docs/markdown.ts reads. This module turns
// a file into a post and a post into a Doc, so the page, its .md version and the RSS feed come from one source.
// How to add a post: content/blog/README.md.
import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"

import { BLOG_PATH, blogPostPath } from "@/lib/blog-path"
import { getDictionary } from "@/lib/dictionaries"
import { blocksToMarkdown, parseMarkdown } from "@/lib/docs/markdown"
import type { Block, Doc, DocSection } from "@/lib/docs/types"
import { localePath, locales, otherLang, type Lang } from "@/lib/i18n"
import { SITE_URL } from "@/lib/site-url.mjs"

const DIRECTORY = "content/blog"
const FILE = /^([a-z0-9]+(?:-[a-z0-9]+)*)\.(en|vi)\.md$/
const DATE = /^\d{4}-\d{2}-\d{2}$/
/** Words a minute for the reading time. Rounded up, never under one minute. */
const WORDS_PER_MINUTE = 220

export { BLOG_PATH, blogPostPath }

export type BlogPost = {
  slug: string
  /** The language the text is written in. It differs from the page's language when the post has no translation yet. */
  lang: Lang
  title: string
  description: string
  /** Publication day, YYYY-MM-DD. */
  date: string
  /** Day of the last real change, YYYY-MM-DD, when there was one. */
  updated?: string
  author: string
  tags: string[]
  /**
   * Share image, a path under public/ (e.g. /blog/axis-benchmark/og.png). The site's own image when absent. A post read
   * from content/blog adds the file's version (og.png?v=95470c13), see versioned().
   */
  image?: string
  /** Cover picture at the top of the post and on its list cards, a path under public/ (e.g. /blog/axis-benchmark/cover.webp). */
  cover?: string
  /**
   * The cover's blurred stand-in as a data URL, read from a tiny file next to it (cover.webp: cover.blur.webp), so the
   * card shows the picture's tones at once instead of an empty gray frame.
   */
  coverPlaceholder?: string
  /** A draft shows only in `npm run dev`: never in a build, the list, the sitemap, the feed or llms. */
  draft: boolean
  /** Text above the first `##` heading. */
  lead: Block[]
  sections: DocSection[]
  readingMinutes: number
  /** The path of the source file from the repository root, for the sitemap's lastmod. */
  source: string
}

function directory(): string {
  const candidates = [path.join(process.cwd(), DIRECTORY), path.join(process.cwd(), "apps/docs", DIRECTORY)]
  const found = candidates.find((candidate) => fs.existsSync(candidate))
  if (!found) throw new Error(`${DIRECTORY} not found (cwd ${process.cwd()})`)
  return found
}

/** `key: value` lines between two `---` lines. Values may be quoted; tags are a comma list, with or without [ ]. */
function frontMatter(source: string): { data: Record<string, string>; body: string } {
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(source)
  if (!match) throw new Error("blog post has no front matter (--- lines at the top)")
  const data: Record<string, string> = {}
  for (const line of match[1].split("\n")) {
    if (!line.trim() || line.trim().startsWith("#")) continue
    const at = line.indexOf(":")
    if (at === -1) throw new Error(`front matter line without a colon: ${line}`)
    const value = line.slice(at + 1).trim()
    data[line.slice(0, at).trim()] = /^".*"$|^'.*'$/.test(value) ? value.slice(1, -1) : value
  }
  return { data, body: source.slice(match[0].length) }
}

/** A heading's anchor: lower case ASCII, so Vietnamese headings get readable ids (Kết quả -> ket-qua). */
export function headingId(title: string): string {
  return (
    title
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "section"
  )
}

/** `##` starts a section, `###` a subsection and `####` one more level. Text before the first `##` is the lead. */
function splitSections(body: string): { lead: Block[]; sections: DocSection[] } {
  const lines = body.split("\n")
  const used = new Map<string, number>()
  const id = (title: string) => {
    const base = headingId(title)
    const n = (used.get(base) ?? 0) + 1
    used.set(base, n)
    return n === 1 ? base : `${base}-${n}`
  }
  type Entry = { section: DocSection; level: number; text: string[] }
  const lead: string[] = []
  const root: Entry[] = []
  const all: Entry[] = []
  const stack: Entry[] = []
  let inFence = false
  for (const line of lines) {
    if (line.startsWith("```")) inFence = !inFence
    const heading = inFence ? null : /^(#{2,4}) (.+)$/.exec(line)
    if (!heading) {
      ;(stack.at(-1)?.text ?? lead).push(line)
      continue
    }
    const level = heading[1].length
    const title = heading[2].trim()
    const entry: Entry = { section: { id: id(title), title, blocks: [] }, level, text: [] }
    while (stack.length && stack.at(-1)!.level >= level) stack.pop()
    const parent = stack.at(-1)
    if (parent) (parent.section.sections ??= []).push(entry.section)
    else root.push(entry)
    stack.push(entry)
    all.push(entry)
  }
  for (const entry of all) entry.section.blocks = parseMarkdown(entry.text.join("\n"))
  return { lead: parseMarkdown(lead.join("\n")), sections: root.map((entry) => entry.section) }
}

function words(blocks: Block[]): number {
  return blocksToMarkdown(blocks).split(/\s+/).filter(Boolean).length
}

function countWords(lead: Block[], sections: DocSection[]): number {
  const inSection = (s: DocSection): number => words(s.blocks) + (s.sections ?? []).reduce((n, c) => n + inSection(c), 0)
  return words(lead) + sections.reduce((n, s) => n + inSection(s), 0)
}

/** Reads one post file. Throws on a missing or malformed field, so a broken post fails the build, not the reader. */
export function parsePost(source: string, slug: string, lang: Lang, file = ""): BlogPost {
  const { data, body } = frontMatter(source.replace(/\r\n/g, "\n"))
  const where = file || `${slug}.${lang}.md`
  for (const key of ["title", "description", "date", "author"])
    if (!data[key]) throw new Error(`${where}: front matter needs "${key}"`)
  if (!DATE.test(data.date)) throw new Error(`${where}: date must be YYYY-MM-DD`)
  if (data.updated && !DATE.test(data.updated)) throw new Error(`${where}: updated must be YYYY-MM-DD`)
  if (data.draft && data.draft !== "true" && data.draft !== "false") throw new Error(`${where}: draft must be true or false`)
  if (data.image && !data.image.startsWith("/")) throw new Error(`${where}: image must be a path under public/, like /blog/${slug}/og.png`)
  if (data.cover && !data.cover.startsWith("/")) throw new Error(`${where}: cover must be a path under public/, like /blog/${slug}/cover.webp`)
  const { lead, sections } = splitSections(body)
  return {
    slug,
    lang,
    title: data.title,
    description: data.description,
    date: data.date,
    ...(data.updated ? { updated: data.updated } : {}),
    author: data.author,
    tags: (data.tags ?? "")
      .replace(/^\[|\]$/g, "")
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
    ...(data.image ? { image: data.image } : {}),
    ...(data.cover ? { cover: data.cover } : {}),
    draft: data.draft === "true",
    lead,
    sections,
    readingMinutes: Math.max(1, Math.ceil(countWords(lead, sections) / WORDS_PER_MINUTE)),
    source: `apps/docs/${DIRECTORY}/${slug}.${lang}.md`,
  }
}

/** Drafts show only in `next dev`, so Joey can read one at localhost before it goes out. */
export const showDrafts = () => process.env.NODE_ENV === "development"

/**
 * The path with a short hash of the file's content. Chat apps and social sites keep a share image by its URL, so a new
 * picture under the old file name would go on showing the old one in link previews.
 */
function versioned(file: string, publicDir: string): string {
  const hash = createHash("sha256").update(fs.readFileSync(path.join(publicDir, file))).digest("hex")
  return `${file}?v=${hash.slice(0, 8)}`
}

/**
 * Fails the build when a cover or share image is missing from public/, versions the share image's URL, and inlines the
 * cover's blurred stand-in.
 */
function withPictures(source: BlogPost, dir: string, name: string): BlogPost {
  const publicDir = path.join(dir, "../../public")
  for (const key of ["cover", "image"] as const) {
    const file = source[key]
    if (file && !fs.existsSync(path.join(publicDir, file)))
      throw new Error(`${DIRECTORY}/${name}: ${key} ${file} is not a file under apps/docs/public`)
  }
  const post = source.image ? { ...source, image: versioned(source.image, publicDir) } : source
  if (!post.cover) return post
  const blur = path.join(publicDir, post.cover.replace(/(\.[a-z]+)$/, ".blur$1"))
  if (!fs.existsSync(blur)) return post
  const type = path.extname(blur) === ".png" ? "png" : path.extname(blur) === ".jpg" ? "jpeg" : "webp"
  return { ...post, coverPlaceholder: `data:image/${type};base64,${fs.readFileSync(blur).toString("base64")}` }
}

/** Every post file, as { slug: { en?, vi? } }. */
function readAll(): Map<string, Partial<Record<Lang, BlogPost>>> {
  const dir = directory()
  const posts = new Map<string, Partial<Record<Lang, BlogPost>>>()
  for (const name of fs.readdirSync(dir).sort()) {
    if (!name.endsWith(".md") || name === "README.md") continue
    const match = FILE.exec(name)
    if (!match) throw new Error(`${DIRECTORY}/${name}: name a post <slug>.en.md or <slug>.vi.md, slug in lower-case-kebab`)
    const [, slug, lang] = match as unknown as [string, string, Lang]
    const post = withPictures(parsePost(fs.readFileSync(path.join(dir, name), "utf8"), slug, lang, `${DIRECTORY}/${name}`), dir, name)
    posts.set(slug, { ...posts.get(slug), [lang]: post })
  }
  return posts
}

/**
 * The post at `slug` for a page in `lang`. A post written in one language only shows that text on both pages, with a
 * note on the other one (like the Pro License Agreement), so every post has a page in each language.
 */
export function blogPost(slug: string, lang: Lang, { drafts = showDrafts() } = {}): BlogPost | null {
  const files = readAll().get(slug)
  const post = files?.[lang] ?? files?.[otherLang(lang)] ?? null
  if (!post || (post.draft && !drafts)) return null
  return post
}

/** Published posts for a page in `lang`, newest first. */
export function blogPosts(lang: Lang, { drafts = showDrafts() } = {}): BlogPost[] {
  return [...readAll().keys()]
    .map((slug) => blogPost(slug, lang, { drafts }))
    .filter((post): post is BlogPost => post !== null)
    .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
}

/** Slugs with a public page. Drafts are left out, so a build never renders them. */
export function blogSlugs({ drafts = showDrafts() } = {}): string[] {
  return [...new Set(locales.flatMap((lang) => blogPosts(lang, { drafts }).map((post) => post.slug)))].sort()
}

/** "14 December 2026" or "14 tháng 12, 2026". Dates are calendar days, so they print in UTC. */
export function formatPostDate(date: string, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === "vi" ? "vi-VN" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`))
}

/** The note above a post shown in the other language, or null when the post is in the page's language. */
export function translationNote(post: BlogPost, lang: Lang): string | null {
  return post.lang === lang ? null : getDictionary(lang).blog.untranslated
}

/** Date, author and reading time on one line, as the page and the .md version show it. */
export function postMeta(post: BlogPost, lang: Lang): string {
  const dict = getDictionary(lang).blog
  return [formatPostDate(post.date, lang), post.author, dict.readingTime.replace("{minutes}", String(post.readingMinutes))].join(" · ")
}

/** One post as a Doc, for the .md route. */
export function blogPostDoc(slug: string, lang: Lang): Doc | null {
  const post = blogPost(slug, lang)
  if (!post) return null
  const note = translationNote(post, lang)
  const tags = post.tags.length ? `${getDictionary(lang).blog.tags}: ${post.tags.join(", ")}` : ""
  return {
    path: blogPostPath(slug),
    title: post.title,
    description: post.description,
    intro: [note, postMeta(post, lang), tags, post.description, blocksToMarkdown(post.lead)].filter(Boolean).join("\n\n"),
    sections: post.sections,
  }
}

/** The list page as a Doc, for the .md route. */
export function blogIndexDoc(lang: Lang): Doc {
  const dict = getDictionary(lang).blog
  const posts = blogPosts(lang)
  const items = posts.map(
    (post) => `[${post.title}](${blogPostPath(post.slug)}) (${formatPostDate(post.date, lang)}): ${post.description}`,
  )
  return {
    path: BLOG_PATH,
    title: dict.title,
    description: dict.description,
    intro: dict.description,
    sections: [
      {
        id: "posts",
        title: dict.posts,
        blocks: items.length ? [{ type: "list", items }] : [{ type: "p", text: dict.emptyText }],
      },
    ],
  }
}

const xml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;")

/** RSS 2.0 for the list page in `lang`. Links are absolute; each item carries its description, not the full text. */
export function rssFeed(lang: Lang, posts: readonly BlogPost[]): string {
  const dict = getDictionary(lang).blog
  const page = `${SITE_URL}${localePath(lang, BLOG_PATH)}`
  const self = `${SITE_URL}${localePath(lang, `${BLOG_PATH}/rss.xml`)}`
  const rfc822 = (date: string) => new Date(`${date}T00:00:00Z`).toUTCString()
  const items = posts.map((post) => {
    const url = `${SITE_URL}${localePath(lang, blogPostPath(post.slug))}`
    return [
      "    <item>",
      `      <title>${xml(post.title)}</title>`,
      `      <link>${url}</link>`,
      `      <guid isPermaLink="true">${url}</guid>`,
      `      <pubDate>${rfc822(post.date)}</pubDate>`,
      `      <dc:creator>${xml(post.author)}</dc:creator>`,
      ...post.tags.map((tag) => `      <category>${xml(tag)}</category>`),
      `      <description>${xml(post.description)}</description>`,
      "    </item>",
    ].join("\n")
  })
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">',
    "  <channel>",
    `    <title>${xml(`Werewolf UI ${dict.title}`)}</title>`,
    `    <link>${page}</link>`,
    `    <description>${xml(dict.description)}</description>`,
    `    <language>${lang === "vi" ? "vi-VN" : "en-US"}</language>`,
    `    <atom:link href="${self}" rel="self" type="application/rss+xml" />`,
    ...(posts[0] ? [`    <lastBuildDate>${rfc822(posts[0].updated ?? posts[0].date)}</lastBuildDate>`] : []),
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n")
}
