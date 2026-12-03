// The legal pages are written by hand in Markdown, one file per page and language (in lib/legal), so the text the
// reader sees is the text that was reviewed. This module reads those files and returns the page as data. The page
// (LegalPage) and the .md version both come from it.
import fs from "node:fs"
import path from "node:path"

import { parseMarkdown } from "@/lib/docs/markdown"
import type { Block, Doc, DocSection } from "@/lib/docs/types"
import type { Lang } from "@/lib/i18n"

export type LegalPageId = "terms" | "privacy" | "license"

export type LegalContent = {
  title: string
  /** The line under the title: the update date, or the version. */
  updated: string
  /** Text between that line and the first section. */
  lead: Block[]
  sections: DocSection[]
}

/** The URL path of each page without a language prefix. The license page sits under /pro but is served by this site. */
export const LEGAL_PATHS: Record<LegalPageId, string> = {
  terms: "/terms",
  privacy: "/privacy",
  license: "/pro/license",
}

/** The Pro License Agreement is written in English only. The Vietnamese page shows it as written, with this note. */
const LICENSE_NOTE: Record<Lang, string | null> = {
  en: null,
  vi: "Thỏa thuận này hiện chỉ có bản tiếng Anh và được hiển thị nguyên văn bên dưới. Về ngôn ngữ áp dụng, xem mục 14.",
}

const DIRECTORY = "lib/legal"

function fileFor(page: LegalPageId, lang: Lang): string {
  // The license has one file; the other pages have one per language.
  const name = page === "license" ? "license.en.md" : `${page}.${lang}.md`
  const candidates = [path.join(process.cwd(), DIRECTORY, name), path.join(process.cwd(), "apps/docs", DIRECTORY, name)]
  const file = candidates.find((candidate) => fs.existsSync(candidate))
  if (!file) throw new Error(`${name} not found (cwd ${process.cwd()})`)
  return file
}

/** Section ids are the heading number, so a link such as #section-9 works in both languages. */
function sectionId(heading: string): string {
  const number = /^(\d+)\./.exec(heading)?.[1]
  return number ? `section-${number}` : heading.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
}

/** Splits a legal Markdown file into its title, its lead and its sections. Exported for the tests. */
export function parseLegal(source: string): LegalContent {
  const lines = source.replace(/\r\n/g, "\n").split("\n")
  const titleAt = lines.findIndex((line) => line.startsWith("# "))
  if (titleAt === -1) throw new Error("legal file has no # title")
  const headings = lines.flatMap((line, i) => (line.startsWith("## ") ? [i] : []))
  const first = headings[0] ?? lines.length
  const lead = parseMarkdown(lines.slice(titleAt + 1, first).join("\n"))
  const updated = lead[0]
  if (updated?.type !== "p") throw new Error("legal file has no date line under the title")
  const sections = headings.map((at, n) => {
    const title = lines[at].slice(3).trim()
    const end = headings[n + 1] ?? lines.length
    return { id: sectionId(title), title, blocks: parseMarkdown(lines.slice(at + 1, end).join("\n")) }
  })
  return { title: lines[titleAt].slice(2).trim(), updated: updated.text, lead: lead.slice(1), sections }
}

/** The page's content in `lang`, from its Markdown file. Reads the file, so call it on the server. */
export function legalContent(page: LegalPageId, lang: Lang): LegalContent {
  const content = parseLegal(fs.readFileSync(fileFor(page, lang), "utf8"))
  const note = page === "license" ? LICENSE_NOTE[lang] : null
  return note ? { ...content, lead: [{ type: "p", text: note }, ...content.lead] } : content
}

const sentence = (text: string) => /^(.+?[.!?])(\s|$)/.exec(text)?.[1] ?? text

/** The page as a Doc, for the .md route and llms.txt. */
export function legalDoc(page: LegalPageId, lang: Lang): Doc {
  const content = legalContent(page, lang)
  const lead = content.lead.flatMap((block) => (block.type === "p" ? [block.text] : []))
  const firstBody = content.sections[0]?.blocks.find((block) => block.type === "p")
  return {
    path: LEGAL_PATHS[page],
    title: content.title,
    description: sentence(firstBody?.type === "p" ? firstBody.text : content.title),
    intro: [content.updated, ...lead].join("\n\n"),
    sections: content.sections,
  }
}
