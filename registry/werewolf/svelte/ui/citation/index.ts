import type { Snippet } from "svelte"
import type { ClassValue, HTMLButtonAttributes } from "svelte/elements"

import { cn } from "@/registry/werewolf/lib/utils"

export { default as Citation } from "./Citation.svelte"

// Token bindings mirror components/citation.spec.json. Inline source pill with a 44px touch hit-area extension that
// opens a keyboard- and touch-accessible preview card.
export const citationTriggerClassName = cn(
  "relative inline-flex h-inline-sm shrink-0 items-center justify-center gap-2xs rounded-full px-xs align-middle",
  "bg-background-gray font-mono text-xs font-medium text-text-secondary whitespace-nowrap select-none cursor-pointer",
  // Hit area: a transparent ::before ensures size-target-min (44px on touch) around the 20px inline pill.
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard hover:overlay-hover active:overlay-pressed outline-hidden focus-visible:focus-ring"
)

export const citationContentClassName = "flex flex-col gap-xs"
export const citationDomainClassName = "flex items-center justify-between gap-sm text-xs text-text-tertiary [&_svg]:shrink-0"
export const citationLinkClassName =
  "inline-block rounded-inner font-sans text-sm font-medium text-text-primary underline underline-offset-4 outline-hidden transition-[color] duration-fast ease-standard hover:text-text-accent focus-visible:focus-ring"
export const citationSnippetClassName = "text-xs text-text-secondary"

export function deriveDomain(href: string): string {
  const trimmed = href.trim()
  if (!trimmed) return ""
  try {
    const parsed = new URL(trimmed)
    if (parsed.hostname) return parsed.hostname.replace(/^www\./i, "")
  } catch {
    // Relative or partial URLs cannot construct URL without a base; fall back to host-like parsing.
  }
  if (trimmed.startsWith("/")) return trimmed
  return trimmed.replace(/^https?:\/\/(?:www\.)?/i, "").split(/[/?#]/)[0] || trimmed
}

export function safeHref(href: string): string {
  const trimmed = href.trim()
  // Security: block executable URI schemes in rendered external links.
  if (/^(?:javascript|vbscript|data):/i.test(trimmed)) return "#"
  return trimmed || "#"
}

export interface CitationProps extends Omit<HTMLButtonAttributes, "class" | "children" | "type" | "title" | "aria-label"> {
  /** Optional reference number or label shown inside the inline pill, such as 1. */
  index?: number | string
  /** Source title shown as an external link in the preview card and in the trigger aria-label. */
  title: string
  /** Source URL linked from the preview card and used to derive domain when omitted. */
  href: string
  /** Short host label. Derived safely from href when omitted. */
  domain?: string
  /** Optional quoted excerpt shown in the preview popover. A snippet takes richer content. */
  snippet?: string | Snippet
  /** Shows the domain beside the index inside the inline pill. Default false. */
  showDomain?: boolean
  /** bind:open to control the card. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  "aria-label"?: string
  class?: ClassValue
}
