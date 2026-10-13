"use client"

// The cards on the components index. Each card renders the same preview the component page renders (the spec
// template at its defaults), so the index shows the real component, not a picture of it. This is a client
// component because several templates pass handlers (onRemove, onClick) that cannot cross the server boundary.
import * as React from "react"
import Link from "next/link"
import { IconChevronDown } from "@tabler/icons-react"

import { getDictionary } from "@/lib/dictionaries"
import { renderJsx } from "@/lib/jsx-lite"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { COMPONENT_GROUPS, componentHref, componentsIn, firstSentence } from "@/lib/nav"
import { controlsFor, defaultValues, hasPreview, previewTree } from "@/lib/previews"
import { SPECS } from "@/lib/specs"
import type { Lang } from "@/lib/i18n"

// Previews wider or taller than the card shrink instead of clipping. Everything else renders at full size.
const FIT: Record<string, string> = {}

// The preview in a card is a picture: inert takes it out of the tab order and the accessibility tree, and
// clicks fall through to the card's link. The card keeps one tab stop (its title link) per component.
function CardPreview({ name }: { name: string }) {
  const spec = SPECS[name]
  if (!spec || !hasPreview(name)) return null
  const values = defaultValues(controlsFor(spec))
  // A toast dismisses itself and a card has no control to bring it back, so it never times out here.
  const tree = previewTree(spec, name === "toast" ? { ...values, duration: "Infinity" } : values)
  return (
    <div
      inert
      className={`flex w-full flex-1 items-center justify-center overflow-hidden p-lg [&_[data-slot=toast-viewport]]:static [&_[data-slot=toast-viewport]]:w-full [&_[data-slot=toast-viewport]]:max-w-sm [&_[data-slot=toast-viewport]]:p-0${FIT[name] ? ` ${FIT[name]}` : ""}`}
    >
      {renderJsx(tree, {
        components: scopeComponents,
        values: { ...exampleHandlers, open: true, setOpen: () => {} },
      })}
    </div>
  )
}

function ComponentCard({
  name,
  title,
  description,
  lang,
}: {
  name: string
  title: string
  description: string
  lang: Lang
}) {
  return (
    <li>
      <div className="relative flex h-full flex-col rounded-container border border-border bg-background-surface hover:overlay-hover">
        <div className="flex flex-col gap-xs p-lg pb-0">
          {/* The link stretches over the card (after:inset-0), so the whole card navigates while the link
              itself stays the single tab stop and carries the focus ring. */}
          <Link
            href={componentHref(name, lang)}
            className="w-fit text-md font-medium text-text-primary outline-hidden after:absolute after:inset-0 focus-visible:focus-ring"
          >
            {title}
          </Link>
          <span className="line-clamp-3 text-sm text-text-secondary">{firstSentence(description)}</span>
        </div>
        <CardPreview name={name} />
      </div>
    </li>
  )
}

export function ComponentCards({ lang }: { lang: Lang }) {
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
          <ul className="grid gap-md pt-md sm:grid-cols-2 lg:grid-cols-3">
            {componentsIn(group).map((c) => (
              <ComponentCard key={c.name} name={c.name} title={c.title} description={c.description} lang={lang} />
            ))}
          </ul>
        </details>
      ))}
    </>
  )
}
