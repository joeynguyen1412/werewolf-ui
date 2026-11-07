"use client"

// The cards on the components index. Each card renders the same preview the component page renders (the spec
// template at its defaults), live: it responds in place and keeps its own state. The card's heading is the link to the
// component page, and a press anywhere on the card that is not a control of the preview follows it. This is a client
// component because the previews hold state and several
// templates pass handlers (onRemove, onClick) that cannot cross the server boundary.
import * as React from "react"
import Link from "next/link"
import { IconArrowRight } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import { format, getDictionary } from "@/lib/dictionaries"
import { renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { useExampleValues } from "@/lib/example-state"
import { COMPONENT_GROUPS, cardSummary, componentHref, componentsIn } from "@/lib/nav"
import { controlsFor, defaultValues, hasPreview, previewTree } from "@/lib/previews"
import { SPECS } from "@/lib/specs"
import type { Lang } from "@/lib/i18n"

import { FitStage } from "@/components/fit-stage"
import { CopyPageButton } from "@/components/copy-page-button"
import { FavoriteButton } from "@/components/library/favorite-button"
import { LibraryList } from "@/components/library/library-list"
import { groupSlug } from "@/lib/group-icons"

// Links in a preview (Link, Breadcrumb, Pagination, an Alert action) point at in-page hashes; a click keeps the page.
function keepPage(event: React.MouseEvent) {
  if ((event.target as Element).closest("a[href]")) event.preventDefault()
}

function CardPreview({ name, lang, showAgain }: { name: string; lang: Lang; showAgain: string }) {
  const example = useExampleValues(true, lang)
  const spec = SPECS[name]
  if (!spec || !hasPreview(name)) return null
  const values = defaultValues(controlsFor(spec))
  // A toast dismisses itself and the card has no control to bring it back, so it never times out here.
  const tree = previewTree(spec, name === "toast" ? { ...values, duration: "Infinity" } : values, lang)
  // A preview that removed itself (a closed toast, a dismissed alert) leaves the stage empty: offer it back.
  const dismissed = (name === "toast" && !example.values.open) || !example.alertVisible
  const restore = () => {
    example.values.setOpen(true)
    example.setAlertVisible(true)
  }
  return (
    <FitStage
      data-preview=""
      onClickCapture={keepPage}
      className={cn(
        "order-1 h-64 shrink-0 border-b",
        "border-border bg-background-page p-lg [&_[data-slot=toast-viewport]]:static [&_[data-slot=toast-viewport]]:w-full [&_[data-slot=toast-viewport]]:max-w-panel-md [&_[data-slot=toast-viewport]]:p-0",
      )}
    >
      {/* A closing toast stays in the tree so it can animate out; the button joins it. */}
      {(name !== "alert" || example.alertVisible) && renderJsx(tree, { components: scopeComponents, values: example.values })}
      {dismissed && (
        <Button size="sm" variant="secondary" onClick={restore}>
          {showAgain}
        </Button>
      )}
    </FitStage>
  )
}

// What a press on the card leaves alone: the controls of the live preview, and the favorite button.
const CONTROLS =
  'a, button, input, select, textarea, label, summary, [contenteditable="true"], [role="button"], [role="checkbox"], [role="combobox"], [role="option"], [role="radio"], [role="slider"], [role="switch"], [role="tab"], [role="menuitem"]'

export function ComponentCard({
  name,
  title,
  description,
  lang,
  showAgain,
  className = "flex [&>article]:flex-1",
}: {
  name: string
  title: string
  description: string
  lang: Lang
  showAgain: string
  /** The list item's sizing. The default fills its grid cell. */
  className?: string
}) {
  const id = React.useId()
  const dict = getDictionary(lang)
  const linkRef = React.useRef<HTMLAnchorElement>(null)
  const summary = cardSummary(description)
  // A press on the card's surface (the stage around a preview, the summary) follows the link.
  const onCardClick = (event: React.MouseEvent) => {
    const target = event.target as HTMLElement
    if (target.closest(CONTROLS)) return
    linkRef.current?.click()
  }
  return (
    <li className={className}>
      {/* The footer comes first in the DOM, so the component's name is read before its controls; order-1 on the stage
          draws the preview on top. */}
      <article
        aria-labelledby={id}
        data-card-id={name}
        onClick={onCardClick}
        className="relative isolate flex h-full cursor-pointer flex-col overflow-hidden rounded-container border border-border bg-background-surface transition-control duration-fast ease-standard hover:shadow-med"
      >
        <div className="relative order-2 flex flex-1 flex-col gap-xs p-lg transition-control duration-fast ease-standard hover:overlay-hover">
          <h3 id={id} className="flex items-center justify-between gap-sm text-sm font-medium text-text-primary">
            <Link ref={linkRef} href={componentHref(name, lang)} className="rounded-element outline-hidden focus-visible:focus-ring">
              {title}
            </Link>
            <IconArrowRight size={16} className="shrink-0 text-icon-secondary" aria-hidden />
          </h3>
          {/* Two lines are always reserved, so every footer, and so every card, has the same height. */}
          <p className="line-clamp-2 min-h-[2lh] text-sm text-text-secondary">{summary}</p>
        </div>
        <CardPreview name={name} lang={lang} showAgain={showAgain} />
        <FavoriteButton
          entry={{ id: `component:${name}`, kind: "component", title, description: summary, path: `/components/${name}` }}
          saveLabel={format(dict.library.save, { name: title })}
          removeLabel={format(dict.library.remove, { name: title })}
          size="sm"
          className="absolute end-md top-md z-sticky"
        />
      </article>
    </li>
  )
}

export function ComponentCards({
  lang,
  descriptions,
  intro,
}: {
  lang: Lang
  descriptions?: Record<string, string>
  /** The page's summary; with it the list opens with the page header. */
  intro?: string
}) {
  const dict = getDictionary(lang)
  const header = intro ? (
    <header className="flex flex-wrap items-end justify-between gap-x-2xl gap-y-sm">
      <h1 className="font-display text-heading-1">{dict.header.components}</h1>
      <div className="flex max-w-prose flex-col items-start gap-sm md:items-end md:text-end">
        <p className="text-balance text-text-secondary">{intro}</p>
        <CopyPageButton label={dict.nav.copyPage} copiedLabel={dict.nav.copied} />
      </div>
    </header>
  ) : null
  return (
    <LibraryList header={header}>
      {COMPONENT_GROUPS.map((group) => {
        const slug = groupSlug(group)
        const items = componentsIn(group)
        return (
          <section
            key={group}
            id={`group-${slug}`}
            data-group={slug}
            aria-labelledby={`group-${slug}-title`}
            className="flex scroll-mt-[calc(var(--site-header-height,4rem)+var(--spacing-md))] flex-col gap-md"
          >
            {/* The sidebar names the group too, so the list opens each one with a plain heading, no card. */}
            <h2 id={`group-${slug}-title`} className="flex items-baseline gap-sm text-heading-3">
              {dict.groups[group]}
              <span className="font-mono text-sm text-text-secondary">{format(dict.library.groupCount, { count: items.length })}</span>
            </h2>
            {/* The sidebar takes the room of a column from md up. */}
            <ul className="grid grid-cols-1 gap-md sm:grid-cols-2 md:grid-cols-1 md:gap-lg lg:grid-cols-2 xl:grid-cols-3">
              {items.map((c) => (
                <ComponentCard
                  key={c.name}
                  name={c.name}
                  title={c.title}
                  description={descriptions?.[c.name] ?? c.description}
                  lang={lang}
                  showAgain={dict.index.showAgain}
                />
              ))}
            </ul>
          </section>
        )
      })}
    </LibraryList>
  )
}
