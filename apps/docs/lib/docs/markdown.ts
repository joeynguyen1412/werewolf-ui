import { MARKDOWN_DEMOS, type Block, type Doc, type DocSection, type MarkdownDemoId } from "./types"

const FENCE = "```"
const ORDERED = /^\d+\. /
const IMAGE = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/
const COMMENT_START = "<!--"
const COMMENT_END = "-->"

/** Markdown of a block list, one blank line between blocks. */
export function blocksToMarkdown(blocks: Block[]): string {
  return blocks.map(blockToMarkdown).join("\n\n")
}

function blockToMarkdown(block: Block): string {
  switch (block.type) {
    case "p":
      return block.text
    case "code":
      return `${FENCE}${block.lang ?? ""}\n${block.code}\n${FENCE}`
    case "list":
      return block.items.map((item, i) => `${block.ordered ? `${i + 1}.` : "-"} ${item}`).join("\n")
    case "steps":
      return block.items
        .map((step, i) => [`${i + 1}. **${step.title}**`, indent(blocksToMarkdown(step.blocks), "   ")].join("\n\n"))
        .join("\n\n")
    case "table": {
      const row = (cells: string[]) => `| ${cells.map((c) => c.replace(/\|/g, "\\|")).join(" | ")} |`
      return [row(block.head), row(block.head.map(() => "---")), ...block.rows.map(row)].join("\n")
    }
    case "image":
      return `![${block.alt}](${block.src}${block.ratio ? ` "${block.ratio}"` : ""})`
    case "quote":
      return `> ${block.text}`
    case "demo":
      return block.text
  }
}

const indent = (text: string, prefix: string) =>
  text
    .split("\n")
    .map((line) => (line ? prefix + line : line))
    .join("\n")

function sectionToMarkdown(section: DocSection, level: number): string {
  return [
    `${"#".repeat(level)} ${section.title}`,
    blocksToMarkdown(section.blocks),
    ...(section.sections ?? []).map((s) => sectionToMarkdown(s, level + 1)),
  ]
    .filter(Boolean)
    .join("\n\n")
}

/** The page as Markdown: the title, the intro, then each section under its heading. */
export function docToMarkdown(doc: Doc): string {
  return (
    [`# ${doc.title}`, doc.intro, ...doc.sections.map((s) => sectionToMarkdown(s, 2)), doc.outro]
      .filter(Boolean)
      .join("\n\n") + "\n"
  )
}

/**
 * Markdown to blocks, for text that already lives in a Markdown file (the design skill, legal pages, blog posts).
 * Handles paragraphs, flat bullet and numbered lists, fenced code, simple tables (no escaped pipes), a picture on its
 * own line and `>` quotes. HTML comments are notes for the writer and are dropped. A fence whose info is
 * `demo <id>` places a live sample from MARKDOWN_DEMOS; its body is the text the Markdown version prints instead.
 */
export function parseMarkdown(source: string): Block[] {
  const blocks: Block[] = []
  const lines = source.replace(/\r\n/g, "\n").split("\n")
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) {
      i++
    } else if (line.trim().startsWith(COMMENT_START)) {
      while (i < lines.length && !lines[i].includes(COMMENT_END)) i++
      i++
    } else if (IMAGE.test(line.trim())) {
      const [, alt, src, ratio] = IMAGE.exec(line.trim())!
      blocks.push(ratio ? { type: "image", src, alt, ratio } : { type: "image", src, alt })
      i++
    } else if (line.startsWith("> ") || line === ">") {
      const text: string[] = []
      while (i < lines.length && (lines[i].startsWith("> ") || lines[i] === ">")) text.push(lines[i++].slice(2))
      blocks.push({ type: "quote", text: text.join(" ").trim() })
    } else if (line.startsWith(FENCE)) {
      const lang = line.slice(FENCE.length).trim() || undefined
      const code: string[] = []
      for (i++; i < lines.length && !lines[i].startsWith(FENCE); i++) code.push(lines[i])
      i++
      const demo = /^demo\s+(\S+)$/.exec(lang ?? "")
      if (demo) {
        const id = demo[1] as MarkdownDemoId
        if (!MARKDOWN_DEMOS.includes(id)) throw new Error(`unknown demo "${demo[1]}" (known: ${MARKDOWN_DEMOS.join(", ")})`)
        const text = code.join("\n").trim()
        if (!text) throw new Error(`demo "${id}" needs text inside its fence for the Markdown version`)
        blocks.push({ type: "demo", id, text })
      } else blocks.push({ type: "code", code: code.join("\n"), lang })
    } else if (line.startsWith("|") && /^\|[\s:|-]+\|$/.test(lines[i + 1] ?? "")) {
      const cells = (row: string) => row.trim().slice(1, -1).split("|").map((c) => c.trim())
      const head = cells(line)
      const rows: string[][] = []
      for (i += 2; i < lines.length && lines[i].startsWith("|"); i++) rows.push(cells(lines[i]))
      blocks.push({ type: "table", head, rows })
    } else if (/^[-*] /.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^[-*] /.test(lines[i])) items.push(lines[i++].slice(2))
      blocks.push({ type: "list", items })
    } else if (ORDERED.test(line)) {
      const items: string[] = []
      while (i < lines.length && ORDERED.test(lines[i])) items.push(lines[i++].replace(ORDERED, ""))
      blocks.push({ type: "list", items, ordered: true })
    } else {
      const text: string[] = []
      while (
        i < lines.length &&
        lines[i].trim() &&
        !lines[i].startsWith(FENCE) &&
        !lines[i].startsWith("> ") &&
        !IMAGE.test(lines[i].trim()) &&
        !/^[-*] /.test(lines[i]) &&
        !ORDERED.test(lines[i])
      )
        text.push(lines[i++])
      blocks.push({ type: "p", text: text.join(" ") })
    }
  }
  return blocks
}
