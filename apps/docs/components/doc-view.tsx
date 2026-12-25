import * as React from "react"
import Link from "next/link"
import { IconSettings, IconHome, IconHomeFilled } from "@tabler/icons-react"
import { CodeBlock } from "@/components/code-block"
import { MotionTiming } from "@/components/motion-demo"
import { RulePair } from "@/components/rule-pairs"
import { ScreenPair } from "@/components/screen-pairs"

import { cn } from "@/registry/werewolf/lib/utils"
import { Image } from "@/registry/werewolf/ui/image"
import { Token } from "@/registry/werewolf/ui/token"
import { OnThisPage } from "@/components/on-this-page"
import { CopyPageButton } from "@/components/copy-page-button"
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

export type Ctx = {
  lang: Lang
  tokenNames: ReadonlySet<string>
  /**
   * Draws a demo this module does not import itself, so a page that never shows it (a client component page) does not
   * bundle it. The blog passes one for MARKDOWN_DEMOS.
   */
  renderDemo?: (id: DemoId, text: string) => React.ReactNode
}

export function BlockView({ block, ctx }: { block: Block; ctx: Ctx }) {
  const dict = getDictionary(ctx.lang).componentDoc
  const inline = (text: string) => <Inline text={text} {...ctx} />
  switch (block.type) {
    case "p":
      return <p className="text-body text-text-secondary">{inline(block.text)}</p>
    case "code":
      return <CodeBlock code={block.code} lang={block.lang} labels={{ copy: dict.copy, copied: dict.copied }} />
    case "list": {
      const List = block.ordered ? "ol" : "ul"
      return (
        <List
          className={cn(
            "flex flex-col gap-sm ps-lg text-body text-text-secondary",
            block.ordered ? "list-decimal" : "list-disc",
          )}
        >
          {block.items.map((item) => (
            <li key={item}>{inline(item)}</li>
          ))}
        </List>
      )
    }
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
    case "image":
      return (
        <Image
          src={block.src}
          alt={block.alt}
          ratio={block.ratio ?? "16:9"}
          className="w-full border border-border"
        />
      )
    case "quote":
      return (
        <blockquote className="border-s-2 border-border-strong ps-lg text-body text-text-primary">
          {inline(block.text)}
        </blockquote>
      )
    case "demo":
      return ctx.renderDemo?.(block.id, block.text) ?? <Demo id={block.id} text={block.text} lang={ctx.lang} />
  }
}

const panelClassName =
  "flex flex-col gap-md rounded-container border border-border bg-background-page p-lg text-text-primary"

function Demo({ id, text, lang }: { id: DemoId; text: string; lang: Lang }) {
  switch (id) {
    case "motion-timing":
      return <MotionTiming lang={lang} />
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
            <IconHomeFilled size={20} aria-hidden className="text-icon-accent" />
            filled
          </div>
          <div className={item}>
            <IconHome size={20} aria-hidden className="text-icon-secondary" />
            outline
          </div>
        </div>
      )
    }
    case "home-compare":
      return <p className="text-body text-text-secondary">{text}</p>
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

export function SectionView({ section, level, ctx }: { section: DocSection; level: 2 | 3 | 4; ctx: Ctx }) {
  const Heading = `h${level}` as "h2" | "h3" | "h4"
  const headingClass =
    level === 2
      ? "text-heading-1"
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

export function DocView({ doc, lang, tokenNames }: { doc: Doc; lang: Lang; tokenNames: ReadonlySet<string> }) {
  const ctx = { lang, tokenNames }
  const dict = getDictionary(lang)
  const outline = doc.sections.map((s) => ({
    id: s.id,
    title: s.title,
    children: s.sections?.map((c) => ({ id: c.id, title: c.title })),
  }))
  return (
    <div className="mx-auto w-full xl:grid xl:grid-cols-[minmax(0,1fr)_calc(14rem+var(--spacing-lg))] xl:items-start">
      <div className="mx-auto flex w-full min-w-0 max-w-[720px] flex-col px-md pb-5xl md:px-xl">
        <header className="flex flex-col gap-lg pt-3xl pb-3xl md:pt-5xl md:pb-4xl">
          <h1 className="font-display text-display-1 text-balance">{doc.title}</h1>
          <p className="max-w-[640px] text-body text-text-secondary">
            <Inline text={doc.intro} {...ctx} />
          </p>
          <div>
            <CopyPageButton label={dict.nav.copyPage} copiedLabel={dict.nav.copied} size="md" />
          </div>
        </header>
        <main className="flex min-w-0 flex-col gap-4xl">
          {doc.sections.map((section) => (
            <SectionView key={section.id} section={section} level={2} ctx={ctx} />
          ))}
          {doc.outro && (
            <p className="text-sm text-text-secondary">
              <Inline text={doc.outro} {...ctx} />
            </p>
          )}
        </main>
      </div>
      <OnThisPage sections={outline} label={dict.nav.onThisPage} className="ml-0 pe-md pt-3xl md:pt-5xl" />
    </div>
  )
}
