import * as React from "react"
import Link from "next/link"
import { IconSettings, IconHome, IconHeart } from "@/lib/icons"
import { CodeBlock } from "@/components/code-block"
import { RulePair } from "@/components/rule-pairs"
import { ScreenPair } from "@/components/screen-pairs"

import { cn } from "@/registry/werewolf/lib/utils"
import { Token } from "@/registry/werewolf/ui/token"
import { OnThisPage } from "@/components/on-this-page"
import { getDictionary } from "@/lib/dictionaries"
import type { Block, DemoId, Doc, DocSection } from "@/lib/docs/types"
import { localePath, type Lang } from "@/lib/i18n"

const INLINE = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g

/** A link to a page of the site gets the language prefix. Anchors, files (tokens.css) and other sites stay as written. */
export function hrefFor(href: string, lang: Lang): string {
  if (!href.startsWith("/")) return href
  return /\.[a-z0-9]+$/i.test(href) ? href : localePath(lang, href)
}

const linkClassName =
  "text-text-primary underline underline-offset-2 outline-hidden focus-visible:focus-ring rounded-inner"

/** `code`, **bold** and [label](href). A code span that is a token name renders as a Token, like everywhere in the docs. */
export function Inline({ text, lang, tokenNames }: { text: string; lang: Lang; tokenNames: ReadonlySet<string> }) {
  return (
    <>
      {text.split(INLINE).map((part, i) => {
        if (part.startsWith("`")) {
          const code = part.slice(1, -1)
          return tokenNames.has(code) ? (
            <Token key={i}>{code}</Token>
          ) : (
            <code key={i} className="code-inline">
              {code}
            </code>
          )
        }
        if (part.startsWith("**"))
          return (
            <strong key={i} className="font-medium text-text-primary">
              {part.slice(2, -2)}
            </strong>
          )
        const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part)
        if (link) {
          const href = hrefFor(link[2], lang)
          return href.startsWith("/") && !/\.[a-z0-9]+$/i.test(href) ? (
            <Link key={i} href={href} className={linkClassName}>
              {link[1]}
            </Link>
          ) : (
            <a key={i} href={href} className={linkClassName}>
              {link[1]}
            </a>
          )
        }
        return <React.Fragment key={i}>{part}</React.Fragment>
      })}
    </>
  )
}

type Ctx = { lang: Lang; tokenNames: ReadonlySet<string> }

function BlockView({ block, ctx }: { block: Block; ctx: Ctx }) {
  const dict = getDictionary(ctx.lang).componentDoc
  const inline = (text: string) => <Inline text={text} {...ctx} />
  switch (block.type) {
    case "p":
      return <p className="text-body text-text-secondary">{inline(block.text)}</p>
    case "code":
      return <CodeBlock code={block.code} lang={block.lang} labels={{ copy: dict.copy, copied: dict.copied }} />
    case "list":
      return (
        <ul className="flex list-disc flex-col gap-sm ps-lg text-body text-text-secondary">
          {block.items.map((item) => (
            <li key={item}>{inline(item)}</li>
          ))}
        </ul>
      )
    case "steps":
      return (
        <ol className="flex list-decimal flex-col gap-lg ps-lg">
          {block.items.map((step) => (
            <li key={step.title} className="flex flex-col gap-sm">
              <span className="font-medium text-text-primary">{step.title}</span>
              {step.blocks.map((b, i) => (
                <BlockView key={i} block={b} ctx={ctx} />
              ))}
            </li>
          ))}
        </ol>
      )
    case "table":
      return (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border-strong text-xs text-text-tertiary">
                {block.head.map((h) => (
                  <th key={h} scope="col" className="py-sm pe-lg font-regular">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, i) => (
                <tr key={i} className="border-b border-border align-top">
                  {row.map((cell, j) => (
                    <td key={j} className={cn("py-sm pe-lg", j === 0 ? "text-text-primary" : "text-text-secondary")}>
                      {inline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case "demo":
      return <Demo id={block.id} text={block.text} />
  }
}

const panelClassName =
  "flex flex-col gap-md rounded-container border border-border bg-background-page p-lg text-text-primary"

function Demo({ id, text }: { id: DemoId; text: string }) {
  switch (id) {
    case "rule-gaps":
    case "rule-nesting":
    case "rule-metrics":
    case "rule-ring":
      return <RulePair id={id} text={text} />
    case "screen-shell":
    case "screen-topbar":
    case "screen-table-phone":
    case "screen-metrics-phone":
    case "screen-overlay-phone":
    case "screen-permissions":
    case "screen-text":
      return <ScreenPair id={id} text={text} />
    case "typefaces":
      return (
        <div className={panelClassName}>
          <p className="font-sans text-heading-2">{text}</p>
          <p className="font-mono text-sm">{text}</p>
        </div>
      )
    case "type-roles": {
      const [h1, h2, h3, body] = text.split("\n")
      return (
        <div className="grid gap-md md:grid-cols-2">
          {(["dark", "light"] as const).map((mode) => (
            <div key={mode} data-theme={mode} className={panelClassName}>
              <p className="text-heading-1">{h1}</p>
              <p className="text-heading-2">{h2}</p>
              <p className="text-heading-3">{h3}</p>
              <p className="text-body">{body}</p>
            </div>
          ))}
        </div>
      )
    }
    case "icon-weights": {
      const item = "flex h-element-md items-center gap-sm rounded-element px-sm text-sm font-medium text-text-secondary"
      return (
        <div className={cn(panelClassName, "max-w-xs")}>
          <div className={cn(item, "bg-accent-muted text-text-on-muted")}>
            <IconHome size={20} aria-hidden className="text-icon-primary" />
            Active
          </div>
          <div className={item}>
            <IconHome size={20} aria-hidden className="text-icon-secondary" />
            Inactive
          </div>
          <div className={item}>
            <IconHeart filled size={20} aria-hidden className="text-icon-accent" />
            Liked
          </div>
          <div className={item}>
            <IconHeart size={20} aria-hidden className="text-icon-secondary" />
            Not liked
          </div>
        </div>
      )
    }
    case "icon-sizes":
      return (
        <div className={cn(panelClassName, "flex-row items-end gap-xl")}>
          {[12, 16, 20].map((size) => (
            <div key={size} className="flex flex-col items-center gap-sm text-sm text-text-secondary">
              <IconHome size={size} aria-hidden className="text-icon-primary" />
              {size}px
            </div>
          ))}
        </div>
      )
  }
}

function SectionView({ section, level, ctx }: { section: DocSection; level: 2 | 3 | 4; ctx: Ctx }) {
  const Heading = `h${level}` as "h2" | "h3" | "h4"
  const headingClass =
    level === 2
      ? "text-heading-3"
      : level === 3
        ? "text-body font-medium text-text-primary"
        : "text-sm font-medium text-text-primary"
  return (
    <section aria-labelledby={section.id} className={cn("flex flex-col gap-md", level === 2 && "gap-lg")}>
      <Heading id={section.id} className={cn("scroll-mt-[calc(var(--site-header-height,8rem)+var(--size-element-lg)+var(--spacing-lg))] md:scroll-mt-[calc(var(--site-header-height,8rem)+var(--spacing-lg))]", headingClass)}>
        {section.title}
      </Heading>
      {section.blocks.map((block, i) => (
        <BlockView key={i} block={block} ctx={ctx} />
      ))}
      {section.sections?.length ? (
        // Subsections sit twice as far from each other as a heading from its own content.
        <div className="flex flex-col gap-2xl">
          {section.sections.map((child) => (
            <SectionView key={child.id} section={child} level={Math.min(level + 1, 4) as 3 | 4} ctx={ctx} />
          ))}
        </div>
      ) : null}
    </section>
  )
}

/** A docs page: title, intro, sections, and from xl the outline on the right. Text is capped at 720px. */
export function DocView({ doc, lang, tokenNames }: { doc: Doc; lang: Lang; tokenNames: ReadonlySet<string> }) {
  const ctx = { lang, tokenNames }
  const outline = doc.sections.map((s) => ({
    id: s.id,
    title: s.title,
    children: s.sections?.map((c) => ({ id: c.id, title: c.title })),
  }))
  return (
    <div className="mx-auto flex max-w-6xl gap-2xl px-md py-2xl md:px-xl">
      <main className="flex min-w-0 max-w-[720px] flex-1 flex-col gap-3xl">
        <header className="flex flex-col gap-md">
          <h1 className="font-display text-heading-1">{doc.title}</h1>
          <p className="text-body text-text-secondary">
            <Inline text={doc.intro} {...ctx} />
          </p>
        </header>
        {doc.sections.map((section) => (
          <SectionView key={section.id} section={section} level={2} ctx={ctx} />
        ))}
        {doc.outro && (
          <p className="text-sm text-text-secondary">
            <Inline text={doc.outro} {...ctx} />
          </p>
        )}
      </main>
      <OnThisPage sections={outline} label={getDictionary(lang).nav.onThisPage} />
    </div>
  )
}
