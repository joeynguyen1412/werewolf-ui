import type { Snippet } from "svelte"
import type { ClassValue, HTMLAnchorAttributes, HTMLAttributes } from "svelte/elements"

export { default as BottomNav } from "./BottomNav.svelte"
export { default as BottomNavItem } from "./BottomNavItem.svelte"

export const bottomNavClassName = "fixed inset-x-0 bottom-0 z-sticky pointer-events-none pl-[calc(var(--spacing-md)+var(--spacing-safe-left))] pr-[calc(var(--spacing-md)+var(--spacing-safe-right))] pb-safe-bottom md:hidden"

export const bottomNavItemClassName = [
  "group/navitem relative flex min-h-(--size-element-xl) w-full flex-col items-center justify-center gap-2xs rounded-full px-xs py-xs",
  "font-sans text-xs font-medium tracking-body text-text-secondary outline-hidden transition-control duration-fast ease-standard",
  "motion-safe:active:scale-pressed focus-visible:focus-ring",
  "in-data-active:overlay-pressed",
  "in-data-indicator:bg-transparent in-data-indicator:bg-none in-data-indicator:shadow-none",
].join(" ")

// Hover recolors the label and icon of an item that is not selected, on a fine pointer only. No overlay: one under the
// sliding indicator flashed on every tap (Joey, 2026-11-30).
export const bottomNavIconClassName = "relative inline-flex [&_svg]:shrink-0 [&_svg]:text-icon-secondary [&_svg]:transition-[color] [&_svg]:duration-fast [&_svg]:ease-standard pointer-fine:not-in-data-active:group-hover/navitem:[&_svg]:text-icon-primary data-active:[&_svg]:text-icon-primary"
export const bottomNavIconsClassName = "grid *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard"
export const bottomNavLabelClassName = "max-w-full truncate font-sans text-xs font-medium text-text-secondary transition-[color] duration-fast ease-standard pointer-fine:not-in-data-active:group-hover/navitem:text-text-primary in-data-active:text-text-primary"
export const bottomNavListClassName = "relative isolate pointer-events-auto mx-auto mb-sm flex w-full max-w-panel-lg items-stretch gap-xs rounded-full px-md py-xs"
// chrome keeps text contrast only over the system's own surfaces. thin is solved for 4.5:1 over any backdrop, so it is
// the one to use over photos, video or a feed of user content.
export const bottomNavMaterialClassNames = {
  chrome: "material-chrome",
  thin: "material-thin shadow-med",
} as const
export type BottomNavMaterial = keyof typeof bottomNavMaterialClassNames
export const bottomNavIndicatorClassName = "pointer-events-none absolute left-0 top-xs bottom-xs rounded-full overlay-pressed transition-none motion-safe:transition-[translate,width] duration-seat ease-seat"
export const bottomNavBadgeClassName = "absolute start-md -top-sm h-inline-xs min-h-inline-xs min-w-inline-xs rounded-full bg-danger px-xs text-text-on-danger leading-none"
export const bottomNavDotClassName = "absolute -end-2xs -top-2xs"

export type BottomNavContext = {
  readonly value?: string
  readonly showLabels: boolean
  readonly countLabel: (label: string, count: number) => string
  readonly dotLabel: (label: string) => string
}

export const bottomNavKey = Symbol("bottom-nav")

export type BottomNavProps = {
  /** Names the navigation for screen readers. Default "Main". */
  label?: string
  /** The href of the current item. Without it each item's active decides. */
  value?: string
  showLabels?: boolean
  /** The name of an item with a count. Default "{label}, {count} new". */
  countLabel?: (label: string, count: number) => string
  /** The name of an item with a dot. Default "{label}, new". */
  dotLabel?: (label: string) => string
  material?: BottomNavMaterial
  class?: ClassValue
  /** BottomNavItems. */
  children?: Snippet
} & Omit<HTMLAttributes<HTMLElement>, "class" | "children">

export type BottomNavItemProps = {
  href: string
  label: string
  /** The icon of an item that is not selected. */
  icon: Snippet
  /** The filled icon of the selected item. Both stay mounted and cross-fade. */
  activeIcon?: Snippet
  active?: boolean
  count?: number
  /** Something is new, without a number. A count above zero wins over the dot. */
  dot?: boolean
  class?: ClassValue
} & Omit<HTMLAnchorAttributes, "href" | "class" | "children">
