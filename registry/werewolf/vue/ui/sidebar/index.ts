import { Comment, Fragment, Text, computed, inject, onBeforeUnmount, onMounted, ref, type ComputedRef, type HTMLAttributes, type InjectionKey, type VNode } from "vue"

export { default as SidebarProvider } from "./SidebarProvider.vue"
export { default as Sidebar } from "./Sidebar.vue"
export { default as SidebarInset } from "./SidebarInset.vue"
export { default as SidebarHeader } from "./SidebarHeader.vue"
export { default as SidebarBrand } from "./SidebarBrand.vue"
export { default as SidebarContent } from "./SidebarContent.vue"
export { default as SidebarFooter } from "./SidebarFooter.vue"
export { default as SidebarSection } from "./SidebarSection.vue"
export { default as SidebarGroup } from "./SidebarGroup.vue"
export { default as SidebarItem } from "./SidebarItem.vue"
export { default as SidebarTrigger } from "./SidebarTrigger.vue"

// Token bindings mirror components/sidebar.spec.json. App shell navigation: a column of sections and items beside
// the page, from the start edge by default. Below the md breakpoint the same content opens in a Sheet.
// Only the edge that faces the content draws the border; the side classes on the element add it.
// The column changes width over duration-medium when it collapses or opens, and clips what doesn't fit yet. While it
// is not a rail, its header, content and footer keep their open width, so the labels are revealed or covered by the
// moving edge instead of wrapping and truncating anew on every frame.
export const sidebarClassName = [
  "hidden h-full w-panel-sidebar shrink-0 flex-col overflow-hidden border-border bg-background-surface [--ring-offset-color:var(--color-background-surface)]",
  "transition-none motion-safe:transition-[width] duration-medium ease-standard md:flex",
].join(" ")

// Inset chrome: the column sits on the sunken canvas and its edge border turns transparent, so the width math holds.
export const sidebarInsetClassName = "border-transparent bg-background-sunken [--ring-offset-color:var(--color-background-sunken)]"

// The page content beside an inset Sidebar: one page-filled panel with the page radius, 8px from the canvas edges,
// padded spacing-2xl. Cards inside keep their surface fill and border. Below md the Sidebar is a Sheet, so the panel
// runs full bleed and keeps the bottom safe area, because nothing sits beside it.
export const sidebarInsetContentClassName = [
  "flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto bg-background-page font-sans text-text-primary [--ring-offset-color:var(--color-background-page)]",
  "p-lg pb-[calc(var(--spacing-lg)+var(--spacing-safe-bottom))]",
  "md:m-sm md:rounded-page md:border md:border-border md:p-2xl",
].join(" ")

// The open width minus the border, for the header, content and footer while the column is not a rail.
export const sidebarOpenChildrenClassName = "[&>*]:min-w-[calc(var(--size-panel-sidebar)-var(--border-width))]"

// The icon rail: one square md item plus spacing-sm on each side and the border, so it follows the touch size too
// (49px with the border on mouse, 53px on touch).
export const sidebarRailClassName = "w-[calc(var(--size-element-md)+2*var(--spacing-sm)+var(--border-width))]"

// On the rail the header, content and footer pad with spacing-sm, so a square item fits the rail exactly.
export const sidebarRailPaddingClassName = "p-sm"

// The same rail below md for a Sidebar with a SidebarBrand or the panel variant, drawn by CSS so the server markup and
// the first client render already match the viewport. Every part reads it from the data-compact attribute on the column.
export const sidebarCompactRailClassName = "max-md:w-[calc(var(--size-element-md)+2*var(--spacing-sm)+var(--border-width))]"
export const sidebarCompactPaddingClassName = "max-md:in-data-compact:p-sm"
export const sidebarCompactOpenChildrenClassName = "md:[&>*]:min-w-[calc(var(--size-panel-sidebar)-var(--border-width))]"
export const sidebarCompactItemClassName = "max-md:in-data-compact:justify-center max-md:in-data-compact:[--sidebar-item-pad:0]"
export const sidebarCompactItemIconClassName = "max-md:in-data-compact:size-element-md"
export const sidebarCompactHiddenClassName = "max-md:in-data-compact:hidden"
export const sidebarCompactScreenReaderClassName = "max-md:in-data-compact:sr-only"

export const sidebarHeaderClassName = "flex flex-col gap-sm p-md"

// relative: the current item's fill (sidebarIndicatorClassName) is placed inside the content and scrolls with it.
export const sidebarContentClassName = "relative flex min-h-0 flex-1 flex-col gap-lg overflow-y-auto p-md"

// The current item's fill, one element that slides to the item the user picks, across sections and into or out of a
// group: translate, width and height over duration-seat, only when the user allows motion. It follows the item
// without sliding when only the layout moves it (a group opening above it, the rail). Items are relative, so they draw
// above it.
export const sidebarIndicatorClassName =
  "pointer-events-none absolute left-0 top-0 rounded-element bg-accent-muted transition-none motion-safe:transition-[translate,width,height] duration-seat ease-seat"

export const sidebarFooterClassName = "mt-auto flex flex-col gap-md p-md"

export const sidebarSectionClassName = "flex flex-col gap-xs"

// The items of a section are a list; the list keeps the section's gap between items.
export const sidebarSectionListClassName = "flex flex-col gap-xs"

export const sidebarSectionLabelClassName = "px-sm py-xs font-sans text-xs font-medium text-text-secondary"
export const sidebarGroupTriggerClassName = "group w-full text-start"
export const SUBMENU_CLOSE_DELAY = 150

export const sidebarItemClassName = [
  "relative flex min-h-(--size-element-md) items-center gap-sm rounded-element px-sm",
  // A transparent layer centered on the item keeps a 36px row or rail icon a 44px target on touch, size unchanged.
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "font-sans text-sm font-medium text-text-secondary",
  "[&_svg]:shrink-0 [&_svg]:text-icon-secondary",
  // transition-control, not transition-colors: it fades the hover and pressed overlays, never the focus ring.
  "transition-control duration-fast ease-standard",
  // The current item takes no hover layer: moving the pointer across the list would fade one in and out over the
  // sliding fill and read as a flicker. Pressing it still shows the pressed layer.
  "outline-hidden not-data-active:hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "disabled:pointer-events-none disabled:text-text-disabled disabled:[&_svg]:text-icon-disabled",
].join(" ")

// The current page: the muted accent fill DESIGN.md 5.1 lists for the active nav item, its strong text, and the accent
// icon (no icon-on-muted token exists; icon-accent is solved to 4.5:1 on accent-muted). The icon also switches to its
// fill weight. Once the content has placed its sliding fill, the item stops drawing its own, so the fill never shows twice.
// Two icons in one grid cell that cross-fade between the outline and the filled variant. Opacity still fades when the
// user asks for reduced motion, since nothing moves.
export const crossFadeIconsClassName = "grid shrink-0 *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard"

export const sidebarItemActiveClassName = "bg-accent-muted text-text-on-muted [&_svg]:text-icon-accent in-data-indicator:bg-transparent"

// On the icon rail the item centers its icon; the label moves to the Tooltip and to screen readers.
export const sidebarItemRailClassName = "justify-center px-0"

// An item with an icon is a square of the md control height on the rail, so its hover fill is square too.
export const sidebarItemRailIconClassName = "size-element-md"

// Tailwind's md breakpoint, the width where the desktop column replaces the Sheet.
export const DESKTOP_QUERY = "(width >= 48rem)"

export type SidebarCollapsible = "icon" | "offcanvas" | "none"

export type SidebarContextValue = {
  collapsed: boolean
  collapsible: SidebarCollapsible
  side: "left" | "right"
  setCollapsed: (collapsed: boolean) => void
  /** True when collapsible is icon and the sidebar is collapsed: items show their icon only, with Tooltips. */
  rail: boolean
  mobileOpen: boolean
  setMobileOpen: (open: boolean) => void
  /** The trigger that opened the Sheet, so focus goes back to it when the Sheet closes. */
  mobileTrigger: { value: HTMLElement | null }
  mobileSurface: boolean
  selectedValue: string | undefined
  setSelectedValue: (value: string) => void
  variant: "default" | "panel"
  registerBrand?: () => () => void
  closeFlyout?: () => void
}

export const sidebarKey: InjectionKey<ComputedRef<SidebarContextValue>> = Symbol("sidebar")

export type SidebarProviderProps = {
  /** Selected item on first render. Items with values update selection when activated. Bind v-model:value to control it. */
  defaultValue?: string
  /** Collapsed on first render. Bind v-model:collapsed to control it. */
  defaultCollapsed?: boolean
  /** icon keeps a rail of icons with Tooltips; offcanvas hides the sidebar on desktop entirely; none fixes it open. */
  collapsible?: SidebarCollapsible
  /** The edge the sidebar sits on. In a right-to-left page pass the side you want it drawn on. */
  side?: "left" | "right"
}

export type SidebarProps = {
  /** panel keeps a compact mobile rail with an internal toggle in SidebarBrand. */
  variant?: "default" | "panel"
  /** Sits on the sunken canvas with no visible edge, beside a SidebarInset that holds the page content. */
  inset?: boolean
  /** Names the Sheet below md. Without a SidebarBrand it also shows beside the Sheet's close button. */
  sheetTitle?: string
  class?: HTMLAttributes["class"]
}

export type SidebarSectionProps = {
  /** Names the group for screen readers and shows as its heading. Hidden on the icon rail. */
  label?: string
  class?: HTMLAttributes["class"]
}

export type SidebarGroupProps = {
  label: string
  /** v-model:open controls it instead. */
  defaultOpen?: boolean
  disabled?: boolean
  class?: HTMLAttributes["class"]
}

export type SidebarItemProps = {
  /** Identifies this item for selection managed by SidebarProvider. */
  value?: string
  /** The page this item points to: aria-current="page", the muted accent fill, and the icon switches to its filled variant. */
  active?: boolean
  /** For router links: the item's classes, state and disabled handling move onto its only child. */
  asChild?: boolean
  /** With it the item is a link; without it a button, so it still works before routing exists. */
  href?: string
  /** A number after the label, shown in a Badge. On the rail it moves into the Tooltip. */
  count?: number
  disabled?: boolean
  class?: HTMLAttributes["class"]
}

export type SidebarTriggerProps = {
  /** The name of the trigger, spoken and shown in its Tooltip. */
  label?: string
  class?: HTMLAttributes["class"]
}


/** The rendered nodes of a slot, with fragments opened and comments and blank text left out. */
export function slotNodes(nodes: VNode[] | VNode | undefined): VNode[] {
  return (Array.isArray(nodes) ? nodes : nodes ? [nodes] : []).flatMap((node) =>
    node.type === Fragment
      ? slotNodes(node.children as VNode[])
      : node.type === Comment || (node.type === Text && String(node.children).trim() === "")
        ? []
        : [node],
  )
}

/** True when the nodes hold the given component, at any depth: a SidebarBrand inside the SidebarHeader. */
export function containsComponent(nodes: VNode[] | undefined, component: unknown): boolean {
  return slotNodes(nodes).some((node) => {
    if (node.type === component) return true
    const children = node.children
    if (Array.isArray(children)) return containsComponent(children as VNode[], component)
    if (children && typeof children === "object" && "default" in children && typeof children.default === "function")
      return containsComponent((children.default as () => VNode[])(), component)
    return false
  })
}

/** True on md and up, where the column shows instead of the Sheet. */
export function isDesktopWidth() {
  return typeof window === "undefined" || !window.matchMedia ? true : window.matchMedia(DESKTOP_QUERY).matches
}

// Without matchMedia (tests, old runtimes) the desktop behavior wins. The server and the first client render also
// assume desktop; the small-screen look is drawn by CSS until the real width is read, so nothing moves at hydration.
export function useDesktop() {
  const desktop = ref(true)
  let query: MediaQueryList | null = null
  const update = () => (desktop.value = query?.matches ?? true)
  onMounted(() => {
    if (!window.matchMedia) return
    query = window.matchMedia(DESKTOP_QUERY)
    update()
    query.addEventListener("change", update)
  })
  onBeforeUnmount(() => query?.removeEventListener("change", update))
  return computed(() => desktop.value)
}

export function useSidebar() {
  const context = inject(sidebarKey, null)
  if (!context) throw new Error("useSidebar must be used within a SidebarProvider")
  return context
}

/** The element a component ref or an element ref points at. */
export const elementOf = (node: unknown) => {
  if (typeof HTMLElement === "undefined") return null
  const el = (node as { $el?: unknown } | null)?.$el ?? node
  return el instanceof HTMLElement ? el : null
}
