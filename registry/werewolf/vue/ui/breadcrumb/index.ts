import type { HTMLAttributes } from "vue"

export { default as Breadcrumb } from "./Breadcrumb.vue"
export { default as BreadcrumbList } from "./BreadcrumbList.vue"
export { default as BreadcrumbItem } from "./BreadcrumbItem.vue"
export { default as BreadcrumbLink } from "./BreadcrumbLink.vue"
export { default as BreadcrumbPage } from "./BreadcrumbPage.vue"
export { default as BreadcrumbSeparator } from "./BreadcrumbSeparator.vue"
export { default as BreadcrumbEllipsis } from "./BreadcrumbEllipsis.vue"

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

export interface BreadcrumbPartProps {
  class?: HTMLAttributes["class"]
}

export interface BreadcrumbLinkProps extends BreadcrumbPartProps {
  /** Renders the app's own link component (a router link) with the same look, through its default slot. */
  asChild?: boolean
}
