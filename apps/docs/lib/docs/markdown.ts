import type { Block, Doc, DocSection } from "./types"

const FENCE = "```"
const ORDERED = /^\d+\. /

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
 * Markdown to blocks, for text that already lives in a Markdown file (the design skill). Handles paragraphs, flat
 * bullet and numbered lists, fenced code and simple tables (no escaped pipes), which is all that file uses.
 */
export function parseMarkdown(source: string): Block[] {
  const blocks: Block[] = []
  const lines = source.replace(/\r\n/g, "\n").split("\n")
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) {
      i++
    } else if (line.startsWith(FENCE)) {
      const lang = line.slice(FENCE.length).trim() || undefined
      const code: string[] = []
      for (i++; i < lines.length && !lines[i].startsWith(FENCE); i++) code.push(lines[i])
      i++
      blocks.push({ type: "code", code: code.join("\n"), lang })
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
        !/^[-*] /.test(lines[i]) &&
        !ORDERED.test(lines[i])
      )
        text.push(lines[i++])
      blocks.push({ type: "p", text: text.join(" ") })
    }
  }
  return blocks
}
