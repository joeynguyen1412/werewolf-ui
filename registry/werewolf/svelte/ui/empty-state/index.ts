import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"

export { default as EmptyState } from "./EmptyState.svelte"

export type EmptyStateProps = {
  /** The heading. A snippet takes richer content. */
  title?: string | Snippet
  /** A sentence under the title. A snippet takes richer content. */
  description?: string | Snippet
  class?: ClassValue
  "aria-label"?: string
  "aria-labelledby"?: string
  /** A decorative Tabler icon over the title, hidden from screen readers. */
  icon?: Snippet
  /** Actions under the description, such as a Button. */
  action?: Snippet
} & Omit<HTMLAttributes<HTMLElement>, "class" | "title" | "children">
