import type { Snippet } from "svelte"
import type { ClassValue, HTMLAnchorAttributes, HTMLAttributes } from "svelte/elements"

export { default as Navbar } from "./Navbar.svelte"
export { default as NavbarBrand } from "./NavbarBrand.svelte"
export { default as NavbarLinks } from "./NavbarLinks.svelte"
export { default as NavbarLink } from "./NavbarLink.svelte"
export { default as NavbarMenu } from "./NavbarMenu.svelte"
export { default as NavbarActions } from "./NavbarActions.svelte"

export type NavbarProps = Omit<HTMLAttributes<HTMLElement>, "class" | "children"> & {
  /** Names the navigation landmark, such as "Main". */
  label: string
  /** Names the button that opens the links on a narrow bar, and the sheet they open in. Default "Menu". */
  menuLabel?: string
  sticky?: boolean
  class?: ClassValue
  children?: Snippet
}

export type NavbarLinkProps = Omit<HTMLAnchorAttributes, "class" | "children"> & {
  active?: boolean
  /** Makes your own element (a router link) the link, as asChild does in React: spread props on it. */
  child?: Snippet<[{ props: Record<string, unknown> }]>
  class?: ClassValue
  children?: Snippet
}

export type NavbarBrandProps = Omit<HTMLAnchorAttributes, "class" | "children"> & {
  child?: Snippet<[{ props: Record<string, unknown> }]>
  class?: ClassValue
  children?: Snippet
}

export type NavbarMenuProps = {
  label: string
  defaultOpen?: boolean
  /** An icon in the trigger, before the label. */
  icon?: Snippet
  /** The NavbarLinks of the submenu. */
  children?: Snippet
}

export type NavbarClassProps = Omit<HTMLAttributes<HTMLElement>, "class" | "children"> & {
  class?: ClassValue
  children?: Snippet
}

export type NavbarContext = {
  inMenu: boolean
  close: () => void
  readonly menuLabel: string
  readonly rowCollapsed: boolean
  /** Set by a NavbarMenu while it reads which of its links is current: the links list themselves and draw nothing. */
  collect?: (active: () => boolean) => () => void
}

export const navbarKey = Symbol("Navbar")

export type MenuCoordinator = {
  readonly openId: string | null
  claim: (id: string) => void
  release: (id: string) => void
}

export const menuCoordinatorKey = Symbol("NavbarMenuCoordinator")

// The bar collapses from its own width, so a narrow column does not show the desktop row.
export const navbarRootClassName =
  "@container flex min-w-0 items-center gap-lg border-b border-border bg-background-page px-lg py-sm font-sans"
export const navbarStickyClassName = "sticky top-0 z-sticky material-thin"
export const navbarBrandClassName = [
  "relative flex shrink-0 items-center @max-sm:me-auto gap-sm rounded-element text-md font-medium text-text-primary [&_svg]:text-icon-primary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "outline-hidden transition-control duration-fast ease-standard focus-visible:focus-ring",
].join(" ")
// relative: the current link's fill (navbarIndicatorClassName) is placed inside the list.
export const navbarListClassName =
  "relative flex shrink-0 list-none items-center gap-xs p-0"
export const navbarMenuListClassName =
  "relative flex list-none flex-col gap-xs p-0"
// The current link's fill, one element that slides to the link the user picks: translate, width and height over
// duration-seat, only when the user allows motion. In the row it also marks a submenu trigger whose page is current;
// in the small-screen Sheet it marks the current link, inside an open submenu too. Links are relative, so they draw
// above it.
export const navbarIndicatorClassName =
  "pointer-events-none absolute left-0 top-0 rounded-element bg-accent-muted transition-none motion-safe:transition-[translate,width,height] duration-seat ease-seat"
export const navbarLinkClassName = [
  "relative flex h-element-md items-center gap-sm rounded-element px-md text-sm font-medium whitespace-nowrap text-text-secondary [&_svg]:text-icon-secondary",
  "outline-hidden transition-control duration-fast ease-standard",
  // The current link takes no hover: moving the pointer along the row would fade a layer in and out over the sliding
  // fill and read as a flicker. Pressing it still shows the pressed layer.
  "not-data-current:hover:text-text-primary not-data-current:hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "data-current:bg-accent-muted data-current:text-text-on-muted data-current:[&_svg]:text-icon-accent",
  // Once the list has placed its sliding fill, the current link stops drawing its own, so the fill never shows twice.
  "in-data-indicator:data-current:bg-transparent",
].join(" ")
export const navbarMenuLinkClassName =
  "h-element-lg w-full whitespace-normal text-start"
export const navbarActionsClassName =
  "ms-auto flex shrink-0 items-center gap-sm"
// Same duration as the Accordion and Collapsible chevrons, so every disclosure turns at one speed.
export const navbarChevronClassName =
  "shrink-0 motion-safe:transition-transform motion-safe:duration-medium motion-safe:ease-standard"
// The submenu inside the mobile sheet grows and shrinks like Collapsible, so the links below it move instead of jumping.
// Height animates where interpolate-size is supported; elsewhere it opens in one step and still fades on exit.
export const navbarSubmenuCollapseClassName = [
  "overflow-hidden",
  "[interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter",
  "starting:opacity-0 motion-safe:starting:h-0",
  "data-[state=closed]:animate-exit-collapse",
].join(" ")

// The sheet listens for Escape on document capture, so an open disclosure cancels that and closes itself.
export function submenuHandlesEscape(target: EventTarget | null) {
  let node = target instanceof Element ? target : null
  while (node) {
    if (node.matches("[data-slot='navbar-submenu']")) return true
    if (
      node.matches("[data-slot='navbar-submenu-trigger']") &&
      node.getAttribute("aria-expanded") === "true"
    ) {
      return true
    }
    node = node.parentElement
  }
  return false
}

export function isSubmenuTrigger(target: EventTarget | null) {
  let node = target instanceof Element ? target : null
  while (node) {
    if (node.matches("[data-slot='navbar-submenu-trigger']")) return true
    node = node.parentElement
  }
  return false
}

export function navbarRowMinPx() {
  const fontSize = Number.parseFloat(
    getComputedStyle(document.documentElement).fontSize,
  )
  return 40 * (Number.isFinite(fontSize) && fontSize > 0 ? fontSize : 16)
}

function parsedPx(value: string) {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export function navbarContentWidth(element: HTMLElement) {
  const box = element.getBoundingClientRect()
  const style = getComputedStyle(element)
  return (
    box.width -
    parsedPx(style.paddingLeft) -
    parsedPx(style.paddingRight) -
    parsedPx(style.borderLeftWidth) -
    parsedPx(style.borderRightWidth)
  )
}

export function navbarRowIsNarrow(width: number) {
  return width > 0 && width < navbarRowMinPx()
}

export function anotherSubmenuHasFocus(
  ownTrigger: HTMLElement | null,
  ownPanelId: string,
) {
  const active = document.activeElement
  if (!(active instanceof Element)) return false
  if (ownTrigger === active || ownTrigger?.contains(active)) return false
  let node: Element | null = active
  while (node) {
    if (node.id === ownPanelId) return false
    if (
      node.matches("[data-slot='navbar-submenu']") ||
      node.matches("[data-slot='navbar-submenu-trigger']")
    ) {
      return true
    }
    node = node.parentElement
  }
  return false
}

export function firstNavbarLink(node: ParentNode | null) {
  if (!node) return null
  for (const element of node.querySelectorAll("*")) {
    if (element.matches("[data-slot='navbar-link']"))
      return element as HTMLElement
  }
  return null
}

