import Link from "next/link"
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"

export type PagerLink = { href: string; title: string; label: string }

// The previous and next items at the end of a library page, in the order the sidebar lists them. Each link is named
// in full ("Previous: Button") and shows the direction word above the item's name.
export function PagePager({
  previous,
  next,
  label,
  previousWord,
  nextWord,
}: {
  previous: PagerLink | null
  next: PagerLink | null
  label: string
  previousWord: string
  nextWord: string
}) {
  if (!previous && !next) return null
  return (
    <nav aria-label={label} className="grid gap-md border-t border-border pt-xl sm:grid-cols-2">
      {previous && <PagerItem link={previous} word={previousWord} side="start" />}
      {next && <PagerItem link={next} word={nextWord} side="end" />}
    </nav>
  )
}

function PagerItem({ link, word, side }: { link: PagerLink; word: string; side: "start" | "end" }) {
  const Icon = side === "start" ? IconChevronLeft : IconChevronRight
  return (
    <Link
      href={link.href}
      aria-label={link.label}
      className={cn(
        "flex flex-col gap-xs rounded-container border border-border bg-background-surface p-lg outline-hidden transition-control duration-fast ease-standard hover:overlay-hover focus-visible:focus-ring",
        side === "end" && "items-end text-end sm:col-start-2",
      )}
    >
      <span className={cn("flex items-center gap-xs text-sm text-text-secondary", side === "end" && "flex-row-reverse")}>
        <Icon size={16} aria-hidden className="rtl:rotate-180" />
        {word}
      </span>
      <span className="text-sm font-medium text-text-primary">{link.title}</span>
    </Link>
  )
}
