"use client"

// The cards on the components index. Each card renders the same preview the component page renders (the spec
// template at its defaults), live: it responds in place and keeps its own state. The card's heading is the link to the
// component page, and a press anywhere on the card that is not a control of the preview follows it, while the card
// grows into the page (lib/card-motion.ts). This is a client component because the previews hold state and several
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
import { PrefsRow } from "@/components/prefs-row"
import { FavoriteButton } from "@/components/library/favorite-button"
import { LibraryRow } from "@/components/library/library-row"
import { growFromCard, transit } from "@/lib/card-motion"
import { GROUP_ICONS, groupSlug } from "@/lib/group-icons"

// Links in a preview (Link, Breadcrumb, Pagination, an Alert action) point at in-page hashes; a click keeps the page.
function keepPage(event: React.MouseEvent) {
  if ((event.target as Element).closest("a[href]")) event.preventDefault()
}

function CardPreview({ name, lang, showAgain, fill }: { name: string; lang: Lang; showAgain: string; fill: boolean }) {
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
        // In the two rows of the wide library the stage takes the room the card has left over its footer.
        fill && "md:h-auto md:min-h-0 md:flex-1 md:shrink",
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
  className = "md:w-80 md:shrink-0",
  fill = false,
}: {
  name: string
  title: string
  description: string
  lang: Lang
  showAgain: string
  /** The list item's sizing: a fixed width in the sideways row, the grid's cell elsewhere. */
  className?: string
  /** Fill the height the row gives it: the stage grows or shrinks, the footer keeps its size (md up). */
  fill?: boolean
}) {
  const id = React.useId()
  const dict = getDictionary(lang)
  const articleRef = React.useRef<HTMLElement>(null)
  const linkRef = React.useRef<HTMLAnchorElement>(null)
  const summary = cardSummary(description)
  // The link starts the motion; Next then changes the route as for any link. A modified click (new tab) only opens.
  const onOpen = (event: React.MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    transit.openedId = name
    transit.listScroll = window.scrollY
    transit.direction = 0
    if (articleRef.current) growFromCard(articleRef.current)
  }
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
        ref={articleRef}
        aria-labelledby={id}
        data-card-id={name}
        onClick={onCardClick}
        className="relative isolate flex h-full cursor-pointer flex-col overflow-hidden rounded-container border border-border bg-background-surface transition-control duration-fast ease-standard hover:shadow-med"
      >
        <div className={cn("relative order-2 flex flex-1 flex-col gap-xs p-lg", fill && "md:flex-none", "transition-control duration-fast ease-standard hover:overlay-hover")}>
          <h3 id={id} className="flex items-center justify-between gap-sm text-sm font-medium text-text-primary">
            <Link ref={linkRef} href={componentHref(name, lang)} scroll={false} onClick={onOpen} className="rounded-element outline-hidden focus-visible:focus-ring">
              {title}
            </Link>
            <IconArrowRight size={16} className="shrink-0 text-icon-secondary" aria-hidden />
          </h3>
          {/* Two lines are always reserved, so every footer, and so every card, has the same height. */}
          <p className="line-clamp-2 min-h-[2lh] text-sm text-text-secondary">{summary}</p>
        </div>
        <CardPreview name={name} lang={lang} showAgain={showAgain} fill={fill} />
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

/** A group's own card at the start of its run of cards: its icon, name and count, on the soft accent fill. */
function GroupCard({ group, label, count, headingId }: { group: string; label: string; count: string; headingId: string }) {
  const Icon = GROUP_ICONS[group as keyof typeof GROUP_ICONS]
  return (
    <div
      data-group-card=""
      className="flex items-center gap-md rounded-container bg-accent-muted p-lg text-text-on-muted md:w-56 md:shrink-0 md:flex-col md:items-start md:justify-between md:p-xl"
    >
      <span className="inline-flex size-element-xl shrink-0 items-center justify-center rounded-element bg-background-page text-icon-accent">
        {Icon && <Icon size={20} aria-hidden />}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-xs md:flex-none">
        <h2 id={headingId} className="text-heading-3 text-text-on-muted text-balance">{label}</h2>
        <span className="font-mono text-sm text-text-on-muted">{count}</span>
      </div>
    </div>
  )
}

export function ComponentCards({
  lang,
  descriptions,
  intro,
}: {
  lang: Lang
  descriptions?: Record<string, string>
  /** The page's summary; with it the list opens with the page header, which stays in view while the row moves. */
  intro?: string
}) {
  const dict = getDictionary(lang)
  const groups = COMPONENT_GROUPS.map((group) => ({
    id: groupSlug(group),
    label: dict.groups[group],
    icon: React.createElement(GROUP_ICONS[group], { size: 20, "aria-hidden": true }),
  }))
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
    <LibraryRow header={header} groups={groups} navLabel={dict.library.groupsNav} navStart={<PrefsRow lang={lang} dict={dict} />}>
      {COMPONENT_GROUPS.map((group) => {
        const slug = groupSlug(group)
        const items = componentsIn(group)
        return (
          <section
            key={group}
            id={`group-${slug}`}
            data-group={slug}
            aria-labelledby={`group-${slug}-title`}
            className="flex scroll-mt-[calc(var(--site-header-height,4rem)+var(--spacing-md))] flex-col gap-md md:shrink-0 md:flex-row md:gap-lg"
          >
            <GroupCard group={group} label={dict.groups[group]} count={format(dict.library.groupCount, { count: items.length })} headingId={`group-${slug}-title`} />
            {/* Two rows from md up, filled down then across, so the row is half as long. */}
            <ul className="grid grid-cols-1 gap-md sm:grid-cols-2 md:auto-cols-max md:grid-flow-col md:grid-cols-none md:grid-rows-2 md:gap-lg">
              {items.map((c) => (
                <ComponentCard
                  key={c.name}
                  name={c.name}
                  title={c.title}
                  description={descriptions?.[c.name] ?? c.description}
                  lang={lang}
                  showAgain={dict.index.showAgain}
                  fill
                />
              ))}
            </ul>
          </section>
        )
      })}
    </LibraryRow>
  )
}
