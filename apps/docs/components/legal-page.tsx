import { Inline } from "@/components/doc-view"
import type { Block, DocSection } from "@/lib/docs/types"
import type { Lang } from "@/lib/i18n"

const NO_TOKENS: ReadonlySet<string> = new Set()
const BARE_URL = /(?<!\]\()https?:\/\/[^\s)]+/g

/** The written URLs of the legal text become links. A full stop or comma after a URL is not part of it. */
function linkify(text: string): string {
  return text.replace(BARE_URL, (url) => {
    const clean = url.replace(/[.,;:]+$/, "")
    return `[${clean}](${clean})${url.slice(clean.length)}`
  })
}

function Blocks({ blocks, lang }: { blocks: readonly Block[]; lang: Lang }) {
  const inline = (text: string) => <Inline text={linkify(text)} lang={lang} tokenNames={NO_TOKENS} />
  return blocks.map((block, i) => {
    if (block.type === "p") return <p key={i} className="text-text-secondary">{inline(block.text)}</p>
    if (block.type !== "list") return null
    const List = block.ordered ? "ol" : "ul"
    return (
      <List
        key={i}
        className={`flex flex-col gap-sm ps-lg text-text-secondary ${block.ordered ? "list-decimal" : "list-disc"}`}
      >
        {block.items.map((item) => (
          <li key={item}>{inline(item)}</li>
        ))}
      </List>
    )
  })
}

export function LegalPage({
  title,
  updated,
  lead = [],
  sections,
  lang,
}: {
  title: string
  updated: string
  lead?: readonly Block[]
  sections: readonly DocSection[]
  lang: Lang
}) {
  return (
    <main className="mx-auto flex max-w-[720px] flex-col items-start gap-lg py-3xl pl-[calc(var(--spacing-md)+var(--spacing-safe-left))] pr-[calc(var(--spacing-md)+var(--spacing-safe-right))] md:pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] md:pr-[calc(var(--spacing-xl)+var(--spacing-safe-right))]">
      <h1 className="font-display text-heading-1">{title}</h1>
      <p className="text-sm text-text-secondary">{updated}</p>
      <Blocks blocks={lead} lang={lang} />
      {sections.map((section) => (
        <section key={section.id} aria-labelledby={section.id} className="flex flex-col items-start gap-sm">
          <h2
            id={section.id}
            className="scroll-mt-[calc(var(--site-header-height,8rem)+var(--spacing-lg))] text-heading-3 text-text-primary"
          >
            {section.title}
          </h2>
          <Blocks blocks={section.blocks} lang={lang} />
        </section>
      ))}
    </main>
  )
}
