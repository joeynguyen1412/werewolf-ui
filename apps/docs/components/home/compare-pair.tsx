import type * as React from "react"
import { IconCheck, IconX } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Badge } from "@/registry/werewolf/ui/badge"
import type { HomeCopy } from "@/lib/docs/home"

function Side({
  side,
  label,
  notes,
  children,
}: {
  side: "before" | "after"
  label: React.ReactNode
  notes: string[]
  children: React.ReactNode
}) {
  const Icon = side === "before" ? IconX : IconCheck
  return (
    <figure data-side={side} className="m-0 flex min-w-0 flex-col gap-md">
      <figcaption>{label}</figcaption>
      <div
        aria-hidden="true"
        inert
        className="flex min-h-72 items-center rounded-container border border-border bg-background-page bg-specimen-grid p-lg"
      >
        {children}
      </div>
      <ul className="flex flex-col gap-xs">
        {notes.map((note) => (
          <li key={note} className="flex items-start gap-sm text-sm text-text-secondary">
            <Icon
              size={16}
              aria-hidden
              className={cn("mt-2xs shrink-0", side === "before" ? "text-text-danger" : "text-text-success")}
            />
            {note}
          </li>
        ))}
      </ul>
    </figure>
  )
}

/**
 * The same screen twice, each shown whole, with what is wrong on the left and what the system fixed on the right.
 * The screens are decorative; the two lists carry the comparison for every reader.
 */
export function ComparePair({
  before,
  after,
  labels,
}: {
  before: React.ReactNode
  after: React.ReactNode
  labels: HomeCopy["intro"]
}) {
  return (
    <div data-slot="compare" className="grid gap-xl md:grid-cols-2">
      <Side side="before" label={<Badge>{labels.before}</Badge>} notes={labels.beforeNotes}>
        {before}
      </Side>
      <Side side="after" label={<Badge variant="info">{labels.after}</Badge>} notes={labels.afterNotes}>
        {after}
      </Side>
    </div>
  )
}
