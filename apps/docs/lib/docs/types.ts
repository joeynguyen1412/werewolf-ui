// A docs page as data. The page renders it as React and the .md version prints it as Markdown, so the two come from one
// source and can't drift. Text uses a small inline markup: `code`, **bold** and [label](/path) links. Site links are
// written without a language prefix and get one when rendered.
import type { RulePairId } from "@/components/rule-pairs"
import type { ScreenPairId } from "@/components/screen-pairs"
import type { Lang } from "@/lib/i18n"

export type Block =
  | { type: "p"; text: string }
  | { type: "code"; code: string; lang?: string }
  | { type: "list"; items: string[]; ordered?: boolean }
  | { type: "steps"; items: { title: string; blocks: Block[] }[] }
  | { type: "table"; head: string[]; rows: string[][] }
  // A picture on its own line, `![alt](src "ratio")` in Markdown. The ratio reserves its space before it loads.
  | { type: "image"; src: string; alt: string; ratio?: string }
  // A quoted passage, `> text` in Markdown.
  | { type: "quote"; text: string }
  // Something only the page can show (a live sample). The Markdown version prints `text` instead.
  | { type: "demo"; id: DemoId; text: string }

/** Live samples a Markdown file (a blog post) may place with a ```demo <id> fence. */
export const MARKDOWN_DEMOS = ["home-compare"] as const
export type MarkdownDemoId = (typeof MARKDOWN_DEMOS)[number]

export type DemoId = "typefaces" | "type-roles" | "icon-weights" | "icon-sizes" | "motion-timing" | RulePairId | ScreenPairId | MarkdownDemoId

export type DocSection = {
  id: string
  title: string
  blocks: Block[]
  sections?: DocSection[]
}

export type Doc = {
  /** Path without a language prefix, e.g. "/docs/installation". */
  path: string
  title: string
  description: string
  intro: string
  sections: DocSection[]
  /** Small text after the last section. */
  outro?: string
}

/** The text of one page in each language. Vietnamese is typed as the English shape, so a missing key fails to compile. */
export type Translated<T> = { en: T; vi: T }

export type DocBuilder = (lang: Lang) => Doc
