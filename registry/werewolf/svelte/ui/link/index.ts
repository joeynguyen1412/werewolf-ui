import type { Snippet } from "svelte"
import type { ClassValue, HTMLAnchorAttributes } from "svelte/elements"

export { default as Link } from "./Link.svelte"

export type LinkVariant = "default" | "subtle"
export const linkClassName = [
  "inline-flex items-center gap-xs rounded-inner font-sans underline underline-offset-4",
  "transition-[color] duration-fast ease-standard outline-hidden focus-visible:focus-ring hover:text-text-primary",
  "[&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-icon-md",
].join(" ")
// The icon follows the link: accent next to accent text, secondary next to subtle text.
export const linkColors: Record<LinkVariant, string> = {
  default: "text-text-accent [&_svg]:text-icon-accent",
  subtle: "text-text-secondary [&_svg]:text-icon-secondary",
}

export type LinkProps = {
  variant?: LinkVariant
  /** Adds the external-link icon after the text. */
  external?: boolean
  /** Renders its own element with the link's attributes and styles instead of an <a>: spread `props` on it. SvelteKit routes a plain <a>, so a route link needs none. */
  child?: Snippet<[{ props: Record<string, unknown> }]>
  href?: string
  target?: string
  rel?: string
  class?: ClassValue
  children?: Snippet
} & Omit<HTMLAnchorAttributes, "class" | "children" | "href" | "target" | "rel">

/** rel with noopener and noreferrer added whenever the link opens a new browsing context. */
export function safeRel(target: string | undefined, ...values: (string | undefined)[]): string | undefined {
  const relationships = new Set(values.flatMap((value) => value?.split(/\s+/).filter(Boolean) ?? []))
  if (target?.toLowerCase() === "_blank") {
    relationships.add("noopener")
    relationships.add("noreferrer")
  }
  return relationships.size ? [...relationships].join(" ") : undefined
}
