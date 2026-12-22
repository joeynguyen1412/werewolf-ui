import type { Snippet } from "svelte"
import type { ClassValue, HTMLAnchorAttributes, HTMLAttributes } from "svelte/elements"

export { default as Breadcrumb } from "./Breadcrumb.svelte"
export { default as BreadcrumbList } from "./BreadcrumbList.svelte"
export { default as BreadcrumbItem } from "./BreadcrumbItem.svelte"
export { default as BreadcrumbLink } from "./BreadcrumbLink.svelte"
export { default as BreadcrumbPage } from "./BreadcrumbPage.svelte"
export { default as BreadcrumbSeparator } from "./BreadcrumbSeparator.svelte"
export { default as BreadcrumbEllipsis } from "./BreadcrumbEllipsis.svelte"

// Token bindings mirror components/breadcrumb.spec.json. The path to the current page: ancestors are links in
// secondary text, the current page is primary text, a caret between them.
export const breadcrumbListClassName = "flex flex-wrap items-center gap-sm font-sans text-sm text-text-secondary"

export const breadcrumbItemClassName = "inline-flex items-center gap-xs"

// Underlined on hover, since the link color alone is close to the text around it. The underline is always drawn in a
// transparent color and fades in with the text, so it does not appear in one frame. Not transition-colors: it would
// fade the focus ring in from the text color.
export const breadcrumbLinkClassName = [
  "rounded-inner text-text-secondary underline decoration-transparent underline-offset-4",
  "transition-[color,text-decoration-color] duration-fast ease-standard",
  "outline-hidden hover:text-text-primary hover:decoration-current focus-visible:focus-ring",
].join(" ")

export const breadcrumbPageClassName = "text-text-primary"

// The caret turns around in a right-to-left page, so it still points from the parent to the child.
export const breadcrumbSeparatorClassName = "flex items-center text-icon-secondary [&_svg]:rtl:rotate-180"

export const breadcrumbEllipsisClassName = "flex size-6 items-center justify-center text-icon-secondary"

export type BreadcrumbPartProps = {
  class?: ClassValue
  children?: Snippet
} & Omit<HTMLAttributes<HTMLElement>, "class" | "children">

export type BreadcrumbLinkProps = {
  class?: ClassValue
  children?: Snippet
  /** Renders its own link element with the same attributes and look: spread `props` on it. SvelteKit routes a plain <a>, so a route link needs none. */
  child?: Snippet<[{ props: Record<string, unknown> }]>
} & Omit<HTMLAnchorAttributes, "class" | "children">
