"use client"

// The cards on the components index. Each card renders the same preview the component page renders (the spec
// template at its defaults), live: it responds in place and keeps its own state. The footer below it, the card's
// heading and summary, is the link to the component page. This is a client component because the previews hold state
// and several templates pass handlers (onRemove, onClick) that cannot cross the server boundary.
import * as React from "react"
import Link from "next/link"
import { IconArrowRight, IconChevronDown } from "@tabler/icons-react"

import { Button } from "@/registry/werewolf/ui/button"
import { getDictionary } from "@/lib/dictionaries"
import { renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { useExampleValues } from "@/lib/example-state"
import { COMPONENT_GROUPS, cardSummary, componentHref, componentsIn } from "@/lib/nav"
import { controlsFor, defaultValues, hasPreview, previewTree } from "@/lib/previews"
import { SPECS } from "@/lib/specs"
import type { Lang } from "@/lib/i18n"

import { FitStage } from "@/components/fit-stage"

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
      className="order-1 h-64 shrink-0 border-b border-border bg-background-page p-lg [&_[data-slot=toast-viewport]]:static [&_[data-slot=toast-viewport]]:w-full [&_[data-slot=toast-viewport]]:max-w-panel-md [&_[data-slot=toast-viewport]]:p-0"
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

function ComponentCard({
  name,
  title,
  description,
  lang,
  showAgain,
}: {
  name: string
  title: string
  description: string
  lang: Lang
  showAgain: string
}) {
  const id = React.useId()
  return (
    <li>
      {/* The footer comes first in the DOM, so the component's name is read before its controls; order-1 on the stage
          draws the preview on top. */}
      <article
        aria-labelledby={id}
        className="flex h-full flex-col overflow-hidden rounded-container border border-border bg-background-surface"
      >
        <div className="relative order-2 flex flex-1 flex-col gap-xs p-lg transition-control duration-fast ease-standard hover:overlay-hover">
          <h3 id={id} className="flex items-center justify-between gap-sm text-sm font-medium text-text-primary">
            {/* The link stretches over the footer only (after:inset-0): the footer opens the page, the preview stays live. */}
            <Link href={componentHref(name, lang)} className="outline-hidden after:absolute after:inset-0 focus-visible:focus-ring">
              {title}
            </Link>
            <IconArrowRight size={16} className="shrink-0 text-icon-secondary" aria-hidden />
          </h3>
          {/* Two lines are always reserved, so every footer, and so every card, has the same height. */}
          <p className="line-clamp-2 min-h-[2lh] text-sm text-text-secondary">{cardSummary(description)}</p>
        </div>
        <CardPreview name={name} lang={lang} showAgain={showAgain} />
      </article>
    </li>
  )
}

export function ComponentCards({ lang, descriptions }: { lang: Lang; descriptions?: Record<string, string> }) {
  const dict = getDictionary(lang)
  return (
    <>
      {COMPONENT_GROUPS.map((group) => (
        <details key={group} open className="group border-t border-border pt-md">
          <summary className="flex min-h-(--size-target-min) cursor-pointer list-none items-center gap-md rounded-element py-sm outline-hidden focus-visible:focus-ring [&::-webkit-details-marker]:hidden">
            <h2 className="flex-1 text-heading-3">{dict.groups[group]}</h2>
            <span className="font-mono text-sm text-text-secondary">{componentsIn(group).length}</span>
            <IconChevronDown size={20} className="text-icon-secondary group-open:rotate-180" aria-hidden />
          </summary>
          <ul className="grid grid-cols-1 gap-md pt-md sm:grid-cols-2 lg:grid-cols-3">
            {componentsIn(group).map((c) => (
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
        </details>
      ))}
    </>
  )
}
