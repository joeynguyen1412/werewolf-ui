export { default as EmptyState } from "./EmptyState.vue"

export type EmptyStateProps = {
  /** The heading. The `title` slot takes richer content. */
  title?: string
  /** A sentence under the title. The `description` slot takes richer content. */
  description?: string
  class?: import("vue").HTMLAttributes["class"]
  ariaLabel?: string
  ariaLabelledby?: string
}
