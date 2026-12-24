"use client"

import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import * as AccordionPrimitive from "@radix-ui/react-accordion"
import { IconChevronDown, IconLayoutSidebar, IconX } from "@tabler/icons-react"

import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { Separator } from "@/registry/werewolf/ui/separator"
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/werewolf/ui/popover"
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/registry/werewolf/ui/sheet"
import { Tooltip, TooltipGroup } from "@/registry/werewolf/ui/tooltip"
import { cn } from "@/registry/werewolf/lib/utils"
import { indicatorStyle, useIndicatorBox } from "@/registry/werewolf/lib/indicator"

// Token bindings mirror components/sidebar.spec.json. App shell navigation: a column of sections and items beside
// the page, from the start edge by default. Below the md breakpoint the same content opens in a Sheet.
// Only the edge that faces the content draws the border; the side classes on the element add it.
// The column changes width over duration-medium when it collapses or opens, and clips what doesn't fit yet. While it
// is not a rail, its header, content and footer keep their open width, so the labels are revealed or covered by the
// moving edge instead of wrapping and truncating anew on every frame.
const sidebarClassName = [
  "hidden h-full w-panel-sidebar shrink-0 flex-col overflow-hidden border-border bg-background-surface [--ring-offset-color:var(--color-background-surface)]",
  "transition-none motion-safe:transition-[width] duration-medium ease-standard md:flex",
].join(" ")

// Inset chrome: the column sits on the sunken canvas and its edge border turns transparent, so the width math holds.
const sidebarInsetClassName = "border-transparent bg-background-sunken [--ring-offset-color:var(--color-background-sunken)]"

// The page content beside an inset Sidebar: one page-filled panel with the page radius, 8px from the canvas edges,
// padded spacing-2xl. Cards inside keep their surface fill and border. Below md the Sidebar is a Sheet, so the panel
// runs full bleed and keeps the bottom safe area, because nothing sits beside it.
const sidebarInsetContentClassName = [
  "flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto bg-background-page font-sans text-text-primary [--ring-offset-color:var(--color-background-page)]",
  "p-lg pb-[calc(var(--spacing-lg)+var(--spacing-safe-bottom))]",
  "md:m-sm md:rounded-page md:border md:border-border md:p-2xl",
].join(" ")

// The open width minus the border, for the header, content and footer while the column is not a rail.
const sidebarOpenChildrenClassName = "[&>*]:min-w-[calc(var(--size-panel-sidebar)-var(--border-width))]"

// The icon rail: one square md item plus spacing-sm on each side and the border, so it follows the touch size too
// (49px with the border on mouse, 53px on touch).
const sidebarRailClassName = "w-[calc(var(--size-element-md)+2*var(--spacing-sm)+var(--border-width))]"

// On the rail the header, content and footer pad with spacing-sm, so a square item fits the rail exactly.
const sidebarRailPaddingClassName = "p-sm"

// The same rail below md for a Sidebar with a SidebarBrand or the panel variant, drawn by CSS so the server markup and
// the first client render already match the viewport. Every part reads it from the data-compact attribute on the column.
const sidebarCompactRailClassName = "max-md:w-[calc(var(--size-element-md)+2*var(--spacing-sm)+var(--border-width))]"
const sidebarCompactPaddingClassName = "max-md:in-data-compact:p-sm"
const sidebarCompactOpenChildrenClassName = "md:[&>*]:min-w-[calc(var(--size-panel-sidebar)-var(--border-width))]"
const sidebarCompactItemClassName = "max-md:in-data-compact:justify-center max-md:in-data-compact:[--sidebar-item-pad:0]"
const sidebarCompactItemIconClassName = "max-md:in-data-compact:size-element-md"
const sidebarCompactHiddenClassName = "max-md:in-data-compact:hidden"
const sidebarCompactScreenReaderClassName = "max-md:in-data-compact:sr-only"

const sidebarHeaderClassName = "flex flex-col gap-sm p-md"

// relative: the current item's fill (sidebarIndicatorClassName) is placed inside the content and scrolls with it.
const sidebarContentClassName = "relative flex min-h-0 flex-1 flex-col gap-lg overflow-y-auto p-md"

// The current item's fill, one element that slides to the item the user picks, across sections and into or out of a
// group: translate, width and height over duration-seat, only when the user allows motion. It follows the item
// without sliding when only the layout moves it (a group opening above it, the rail). Items are relative, so they draw
// above it.
const sidebarIndicatorClassName =
  "pointer-events-none absolute left-0 top-0 rounded-element bg-accent-muted transition-none motion-safe:transition-[translate,width,height] duration-seat ease-seat"

const sidebarFooterClassName = "mt-auto flex flex-col gap-md p-md"

const sidebarSectionClassName = "flex flex-col gap-xs"

// The items of a section are a list; the list keeps the section's gap between items.
const sidebarSectionListClassName = "flex flex-col gap-xs"

const sidebarSectionLabelClassName = "px-sm py-xs font-sans text-xs font-medium text-text-secondary"
const sidebarGroupTriggerClassName = "group w-full text-start"
const SUBMENU_CLOSE_DELAY = 150

const sidebarItemClassName = [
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
const crossFadeIconsClassName = "grid shrink-0 *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard"

const sidebarItemActiveClassName = "bg-accent-muted text-text-on-muted [&_svg]:text-icon-accent in-data-indicator:bg-transparent"

// On the icon rail the item centers its icon; the label moves to the Tooltip and to screen readers.
const sidebarItemRailClassName = "justify-center px-0"

// An item with an icon is a square of the md control height on the rail, so its hover fill is square too.
const sidebarItemRailIconClassName = "size-element-md"

// Tailwind's md breakpoint, the width where the desktop column replaces the Sheet.
const DESKTOP_QUERY = "(width >= 48rem)"

type SidebarCollapsible = "icon" | "offcanvas" | "none"

type SidebarContextValue = {
  collapsed: boolean
  collapsible: SidebarCollapsible
  side: "left" | "right"
  setCollapsed: (collapsed: boolean) => void
  /** True when collapsible is icon and the sidebar is collapsed: items show their icon only, with Tooltips. */
  rail: boolean
  mobileOpen: boolean
  setMobileOpen: (open: boolean) => void
  mobileTriggerRef: React.RefObject<HTMLButtonElement | null>
  mobileSurface: boolean
  selectedValue: string | undefined
  setSelectedValue: (value: string) => void
  variant: "default" | "panel"
  registerBrand?: () => () => void
  closeFlyout?: () => void
}

const SidebarContext = React.createContext<SidebarContextValue | null>(null)

function useSidebar(): SidebarContextValue {
  const context = React.useContext(SidebarContext)
  if (!context) throw new Error("Sidebar parts must sit inside a SidebarProvider")
  return context
}

type SidebarProviderProps = {
  children: React.ReactNode
  /** Selected item's value, when controlled. */
  value?: string
  /** Selected item on first render. Items with values update selection when activated. */
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** Collapsed state, when you control it. Pair it with onCollapsedChange. */
  collapsed?: boolean
  /** Collapsed on first render. */
  defaultCollapsed?: boolean
  /** Only SidebarTrigger toggles collapse, so this fires once per trigger press. */
  onCollapsedChange?: (collapsed: boolean) => void
  /** icon keeps a rail of icons with Tooltips; offcanvas hides the sidebar on desktop entirely; none fixes it open. */
  collapsible?: SidebarCollapsible
  /** The edge the sidebar sits on. In a right-to-left page pass the side you want it drawn on. */
  side?: "left" | "right"
}

// Holds the state both the desktop sidebar and the mobile Sheet read. The toggle logic lives here so any part can
// change it, not only the trigger.
function SidebarProvider({
  children,
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapsedChange,
  collapsible = "icon",
  side = "left",
  value: valueProp,
  defaultValue,
  onValueChange,
}: SidebarProviderProps) {
  const [uncontrolledCollapsed, setUncontrolledCollapsed] = React.useState(defaultCollapsed)
  const collapsed = collapsedProp ?? uncontrolledCollapsed
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const mobileTriggerRef = React.useRef<HTMLButtonElement>(null)
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue)
  const selectedValue = valueProp ?? uncontrolledValue
  const setSelectedValue = React.useCallback((next: string) => {
    if (next === selectedValue) return
    setUncontrolledValue(next)
    onValueChange?.(next)
  }, [selectedValue, onValueChange])

  React.useEffect(() => {
    if (!window.matchMedia) return
    const desktop = window.matchMedia(DESKTOP_QUERY)
    const closeOnDesktop = () => {
      if (desktop.matches) setMobileOpen(false)
    }
    desktop.addEventListener("change", closeOnDesktop)
    return () => desktop.removeEventListener("change", closeOnDesktop)
  }, [])

  const setCollapsed = React.useCallback(
    (next: boolean) => {
      setUncontrolledCollapsed(next)
      onCollapsedChange?.(next)
    },
    [onCollapsedChange]
  )

  const value = React.useMemo<SidebarContextValue>(
    () => ({
      collapsed,
      collapsible,
      side,
      setCollapsed,
      rail: collapsible === "icon" && collapsed,
      mobileOpen,
      setMobileOpen,
      mobileTriggerRef,
      mobileSurface: false,
      selectedValue,
      setSelectedValue,
      variant: "default",
    }),
    [collapsed, collapsible, side, setCollapsed, mobileOpen, selectedValue, setSelectedValue]
  )

  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>
}

type SidebarProps = React.ComponentProps<"aside"> & {
  /** panel keeps a compact mobile rail with an internal toggle in SidebarBrand. */
  variant?: "default" | "panel"
  /** Sits on the sunken canvas with no visible edge, beside a SidebarInset that holds the page content. */
  inset?: boolean
  /** Names the Sheet below md. Without a SidebarBrand it also shows beside the Sheet's close button. */
  sheetTitle?: string
}

// The sidebar itself: the desktop column, hidden below md, plus a Sheet that opens on the same edge on small screens.
// Both render the same children.
function hasSidebarBrand(children: React.ReactNode): boolean {
  return React.Children.toArray(children).some((child) => {
    if (!React.isValidElement<{ children?: React.ReactNode }>(child)) return false
    return child.type === SidebarBrand || hasSidebarBrand(child.props.children)
  })
}

// When the column collapses to the rail, its contents keep the open layout until the width has finished moving, so
// the moving edge covers the labels instead of the items jumping to the rail layout on the first frame. Opening, the
// open layout comes back at once and the edge reveals it. Without a running width transition (reduced motion, a
// hidden column) the rail layout comes at once; a timer covers a transition that never reports its end.
function useRailLayout(rail: boolean, columnRef: React.RefObject<HTMLElement | null>): boolean {
  const [layoutRail, setLayoutRail] = React.useState(rail)
  if (!rail && layoutRail) setLayoutRail(false)

  React.useLayoutEffect(() => {
    if (!rail || layoutRail) return
    const node = columnRef.current
    const style = node ? getComputedStyle(node) : null
    const index = style ? style.transitionProperty.split(",").map((name) => name.trim()).indexOf("width") : -1
    const durations = style ? style.transitionDuration.split(",") : []
    // The duration list repeats when it is shorter than the property list.
    const duration = index >= 0 && durations.length ? parseFloat(durations[index % durations.length]) : 0
    if (!node || !(duration > 0)) {
      setLayoutRail(true)
      return
    }
    const done = (event: TransitionEvent) => {
      if (event.target === node && event.propertyName === "width") setLayoutRail(true)
    }
    const timer = window.setTimeout(() => setLayoutRail(true), duration * 1000 + 100)
    node.addEventListener("transitionend", done)
    node.addEventListener("transitioncancel", done)
    return () => {
      window.clearTimeout(timer)
      node.removeEventListener("transitionend", done)
      node.removeEventListener("transitioncancel", done)
    }
  }, [rail, layoutRail, columnRef])

  return rail && layoutRail
}

function Sidebar({ variant = "default", inset = false, sheetTitle, className, children, style, ...props }: SidebarProps) {
  const context = useSidebar()
  const { collapsed, collapsible, side, rail, mobileOpen, setMobileOpen, mobileTriggerRef } = context
  const desktop = useDesktop()
  const [mountedBrands, setMountedBrands] = React.useState(0)
  const registerBrand = React.useCallback(() => {
    setMountedBrands((count) => count + 1)
    return () => setMountedBrands((count) => count - 1)
  }, [])
  const panel = variant === "panel"
  const brand = mountedBrands > 0 || hasSidebarBrand(children)
  const brandedOffcanvas = brand && collapsible === "offcanvas" && collapsed
  const compact = panel || brand
  const visibleRail = rail || brandedOffcanvas || (compact && !desktop)
  const hidden = collapsible === "offcanvas" && collapsed && !brand
  const asideRef = React.useRef<HTMLElement>(null)
  const layoutRail = useRailLayout(visibleRail, asideRef)

  return (
    <>
      <aside
        ref={asideRef}
        data-slot="sidebar"
        data-collapsible={collapsible}
        data-variant={variant}
        data-inset={inset || undefined}
        data-collapsed={collapsed || undefined}
        data-compact={compact || undefined}
        className={cn(
          sidebarClassName,
          side === "left" ? "border-e" : "border-s",
          inset && sidebarInsetClassName,
          compact && "flex",
          compact && sidebarCompactRailClassName,
          visibleRail && sidebarRailClassName,
          !layoutRail && (compact ? sidebarCompactOpenChildrenClassName : sidebarOpenChildrenClassName),
          brandedOffcanvas && "[&_[data-slot=sidebar-content]]:hidden [&_[data-slot=sidebar-footer]]:hidden",
          hidden && "w-0 border-transparent",
          className
        )}
        {...props}
        style={{ ...style, ["--sidebar-item-pad" as string]: "max(var(--spacing-sm),min(var(--size-element-md)/2,var(--radius-element)))" }}
        inert={hidden || undefined}
        aria-hidden={hidden || undefined}
      >
        {/* On the rail, once one item's name has shown, the next one shows at once. */}
        <SidebarContext.Provider value={{ ...context, rail: layoutRail, variant, registerBrand }}>
          <TooltipGroup>{children}</TooltipGroup>
        </SidebarContext.Provider>
      </aside>
      {/* Below md the sidebar is a Sheet from the same edge, with the same content. The title names the dialog. Without
          a SidebarBrand, whose trigger closes the Sheet, the close button gets a row of its own above the content, with
          sheetTitle beside it, so the first item never sits under it. */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side={side}
          size="sm"
          showCloseButton={false}
          className="w-panel-popover gap-0 p-0"
          style={{ ["--sidebar-item-pad" as string]: "max(var(--spacing-sm),min(var(--size-element-md)/2,var(--radius-element)))" }}
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            mobileTriggerRef.current?.focus()
          }}
        >
          <SheetTitle className="sr-only">{sheetTitle ?? "Sidebar"}</SheetTitle>
          {!brand && (
            <div data-slot="sidebar-sheet-header" className="flex shrink-0 items-center gap-sm px-md pt-md">
              {sheetTitle && (
                <span aria-hidden="true" data-slot="sidebar-sheet-title" className="min-w-0 flex-1 truncate px-sm font-sans text-sm font-medium text-text-primary">
                  {sheetTitle}
                </span>
              )}
              <SheetClose asChild>
                <Button variant="ghost" iconOnly aria-label="Close sidebar" className="ms-auto">
                  <IconX size={16} aria-hidden="true" />
                </Button>
              </SheetClose>
            </div>
          )}
          <SidebarContext.Provider value={{ ...context, rail: false, mobileSurface: true, variant, registerBrand }}>
            {children}
          </SidebarContext.Provider>
        </SheetContent>
      </Sheet>
    </>
  )
}

function SidebarInset({ className, ...props }: React.ComponentProps<"main">) {
  return <main data-slot="sidebar-inset" className={cn(sidebarInsetContentClassName, className)} {...props} />
}

// The header, content and footer read the rail without requiring a provider, so they still render on their own.
function useRail(): boolean {
  return React.useContext(SidebarContext)?.rail ?? false
}

function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
  const rail = useRail()
  return (
    <div
      data-slot="sidebar-header"
      className={cn(sidebarHeaderClassName, rail && sidebarRailPaddingClassName, sidebarCompactPaddingClassName, className)}
      {...props}
    />
  )
}

type SidebarBrandProps = React.ComponentProps<"div"> & {
  name: string
  /** A custom logo. Without it the header shows a neutral placeholder. */
  logo?: React.ReactNode
}

function SidebarBrand({ name, logo, className, ...props }: SidebarBrandProps) {
  const { rail, collapsed, mobileSurface, registerBrand } = useSidebar()
  React.useEffect(() => registerBrand?.(), [registerBrand])
  const desktop = useDesktop()
  const label = mobileSurface ? "Close sidebar" : desktop && !collapsed ? "Collapse sidebar" : "Expand sidebar"
  return (
    <div data-slot="sidebar-brand" className={cn("flex items-center gap-sm", className)} {...props}>
      {!rail && <span data-slot="sidebar-logo" aria-hidden="true" className={cn("flex size-element-md shrink-0 items-center justify-center rounded-element border border-border bg-background-raised font-sans text-xs font-medium text-text-secondary", sidebarCompactHiddenClassName)}>
        {logo ?? "W"}
      </span>}
      <span className={rail ? "sr-only" : cn("min-w-0 flex-1 truncate font-sans text-sm font-medium text-text-primary", sidebarCompactScreenReaderClassName)}>{name}</span>
      <SidebarTrigger label={label} className={cn("shrink-0", !rail && "ms-auto max-md:in-data-compact:ms-0")} />
    </div>
  )
}

type SidebarContentProps = React.ComponentProps<"nav"> & {
  /** Names the navigation landmark the content is. Pass another name when the page has more than one navigation. */
  label?: string
}

// The scrolling content is the sidebar's one navigation landmark; its sections are named groups inside it.
function SidebarContent({ label = "Main", className, children, ref, ...props }: SidebarContentProps) {
  const rail = useRail()
  const navRef = React.useRef<HTMLElement | null>(null)
  const setRefs = React.useCallback(
    (node: HTMLElement | null) => {
      navRef.current = node
      if (typeof ref === "function") ref(node)
      else if (ref) ref.current = node
    },
    [ref]
  )
  // Null while no item here is current, while the current item is inside a closed group, and without layout: the
  // current item then draws its own fill.
  const { box, slide } = useIndicatorBox(navRef, {
    selected: '[data-slot="sidebar-item"][aria-current="page"]',
    items: '[data-slot="sidebar-item"],[data-slot="sidebar-group-content"],[data-slot="sidebar-section"]',
  })
  return (
    <nav
      ref={setRefs}
      data-slot="sidebar-content"
      aria-label={label}
      data-indicator={box ? "" : undefined}
      className={cn(sidebarContentClassName, rail && sidebarRailPaddingClassName, sidebarCompactPaddingClassName, className)}
      {...props}
    >
      {box && <span data-slot="sidebar-indicator" aria-hidden="true" className={sidebarIndicatorClassName} style={indicatorStyle(box, slide, "both")} />}
      {children}
    </nav>
  )
}

function SidebarFooter({ className, children, ...props }: React.ComponentProps<"div">) {
  const rail = useRail()
  return (
    <footer
      data-slot="sidebar-footer"
      className={cn(sidebarFooterClassName, rail && sidebarRailPaddingClassName, sidebarCompactPaddingClassName, className)}
      {...props}
    >
      <Separator />
      <div data-slot="sidebar-footer-actions" className="flex flex-col gap-sm">
        {children}
      </div>
    </footer>
  )
}

type SidebarSectionProps = React.ComponentProps<"div"> & {
  /** Names the group for screen readers and shows as its heading. Hidden on the icon rail. */
  label?: string
}

// A named group of items: role group, labelled by its visible heading, or by aria-label on the rail where the heading
// is hidden. Each child becomes a list item, so pass items directly, not inside a fragment.
function SidebarSection({ label, className, children, ...props }: SidebarSectionProps) {
  const { rail } = useSidebar()
  const labelId = React.useId()
  const showLabel = Boolean(label) && !rail
  return (
    <div
      data-slot="sidebar-section"
      role={label ? "group" : undefined}
      aria-labelledby={showLabel ? labelId : undefined}
      aria-label={label && !showLabel ? label : undefined}
      className={cn(sidebarSectionClassName, className)}
      {...props}
    >
      {showLabel && (
        <div id={labelId} data-slot="sidebar-section-label" className={cn(sidebarSectionLabelClassName, sidebarCompactHiddenClassName)} style={{ paddingInline: "var(--sidebar-item-pad)" }}>
          {label}
        </div>
      )}
      <ul data-slot="sidebar-section-list" className={sidebarSectionListClassName}>
        {React.Children.map(children, (child) => (child === null || child === undefined || typeof child === "boolean" ? null : <li>{child}</li>))}
      </ul>
    </div>
  )
}

type SidebarGroupProps = Omit<AccordionPrimitive.AccordionSingleProps, "type" | "collapsible" | "value" | "defaultValue" | "onValueChange"> & {
  label: string
  leadingIcon: React.ReactNode
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

function focusFirstDestination(container: HTMLElement | null) {
  const controls = container?.querySelectorAll<HTMLElement>("button,a[href]") ?? []
  const enabled = [...controls].find((control) => !control.hasAttribute("disabled") && control.ariaDisabled !== "true")
  enabled?.focus()
}

function useSidebarFlyout(disabled?: boolean) {
  const [open, setOpen] = React.useState(false)
  const contentRef = React.useRef<HTMLDivElement>(null)
  const closeTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const focusOnOpen = React.useRef(false)
  const cancelClose = React.useCallback(() => {
    if (closeTimer.current !== null) clearTimeout(closeTimer.current)
    closeTimer.current = null
  }, [])
  React.useEffect(() => cancelClose, [cancelClose])
  const closeLater = () => {
    cancelClose()
    closeTimer.current = setTimeout(() => {
      if (contentRef.current?.contains(document.activeElement)) return
      setOpen(false)
    }, SUBMENU_CLOSE_DELAY)
  }
  const hoverOpen = (event: React.PointerEvent) => {
    cancelClose()
    if (disabled || event.pointerType === "touch") return
    if (!open) focusOnOpen.current = false
    setOpen(true)
  }
  const enableFocus = () => { focusOnOpen.current = true }
  const activate = (event: React.MouseEvent) => {
    event.preventDefault()
    enableFocus()
    setOpen(true)
    focusFirstDestination(contentRef.current)
  }
  return { open, setOpen, contentRef, focusOnOpen, cancelClose, closeLater, hoverOpen, enableFocus, activate }
}

function SidebarGroupFlyout({ label, leadingIcon, children, disabled, className, ...props }: Omit<SidebarGroupProps, "open" | "defaultOpen" | "onOpenChange">) {
  const context = useSidebar()
  const { open, setOpen, contentRef, focusOnOpen, cancelClose, closeLater, hoverOpen, enableFocus, activate } = useSidebarFlyout(disabled)
  return (
    <div data-slot="sidebar-group" className={className} {...props}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button type="button" data-slot="sidebar-group-trigger" aria-label={label} disabled={disabled}
            className={cn(sidebarItemClassName, sidebarGroupTriggerClassName, sidebarItemRailClassName, sidebarItemRailIconClassName)}
            onPointerEnter={hoverOpen} onPointerLeave={closeLater} onPointerDown={enableFocus} onClick={activate}
            onKeyDown={enableFocus}>
            {leadingIcon}<span className="sr-only">{label}</span>
          </button>
        </PopoverTrigger>
        <PopoverContent ref={contentRef} data-slot="sidebar-submenu" aria-label={label} side={context.side === "left" ? "right" : "left"} align="start" className="w-56 p-sm"
          style={{ ["--sidebar-item-pad" as string]: "max(var(--spacing-sm),min(var(--size-element-md)/2,var(--radius-element)))" }}
          onPointerEnter={cancelClose} onPointerLeave={closeLater} onPointerDown={enableFocus} onKeyDown={enableFocus}
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            if (focusOnOpen.current) focusFirstDestination(contentRef.current)
          }}
          onCloseAutoFocus={(event) => { if (!focusOnOpen.current) event.preventDefault() }}>
          <p className="px-sm py-xs font-sans text-xs font-medium text-text-secondary" style={{ paddingInline: "var(--sidebar-item-pad)" }}>{label}</p>
          <SidebarContext.Provider value={{ ...context, rail: false, closeFlyout: () => setOpen(false) }}>
            <ul className="flex flex-col gap-sm">
              {React.Children.map(children, (child) => child === null || child === undefined || typeof child === "boolean" ? null : <li>{child}</li>)}
            </ul>
          </SidebarContext.Provider>
        </PopoverContent>
      </Popover>
    </div>
  )
}

function SidebarGroup({ label, leadingIcon, defaultOpen = false, open: openProp, onOpenChange, className, children, ...props }: SidebarGroupProps) {
  const { rail, side, setCollapsed, setMobileOpen, variant } = useSidebar()
  const desktop = useDesktop()
  const [localOpen, setLocalOpen] = React.useState(defaultOpen)
  const open = openProp ?? localOpen
  if (rail && variant === "panel" && desktop) {
    return <SidebarGroupFlyout label={label} leadingIcon={leadingIcon} className={className} {...props}>{children}</SidebarGroupFlyout>
  }
  const changeOpen = (value: string) => {
    if (rail) {
      if (desktop) setCollapsed(false)
      else setMobileOpen(true)
    }
    const next = value !== ""
    setLocalOpen(next)
    onOpenChange?.(next)
  }
  const trigger = (
    <AccordionPrimitive.Trigger data-slot="sidebar-group-trigger" aria-label={label} className={cn(sidebarItemClassName, sidebarGroupTriggerClassName, sidebarCompactItemClassName, "max-md:in-data-compact:w-element-md", rail && "w-element-md justify-center px-0")} style={{ paddingInline: rail ? undefined : "var(--sidebar-item-pad)" }}>
      {leadingIcon}
      <span className={rail ? "sr-only" : cn("min-w-0 flex-1 truncate", sidebarCompactScreenReaderClassName)}>{label}</span>
      {!rail && <IconChevronDown size={16} aria-hidden="true" className={cn("transition-none motion-safe:transition-transform duration-medium ease-standard group-data-[state=open]:rotate-180", sidebarCompactHiddenClassName)} />}
    </AccordionPrimitive.Trigger>
  )
  return (
    <AccordionPrimitive.Root type="single" collapsible value={rail ? "" : open ? "items" : ""} onValueChange={changeOpen} data-slot="sidebar-group" className={className} {...props}>
      <AccordionPrimitive.Item value="items">
        <AccordionPrimitive.Header>
          {rail ? <Tooltip content={label} side={side === "left" ? "right" : "left"}>{trigger}</Tooltip> : trigger}
        </AccordionPrimitive.Header>
        <AccordionPrimitive.Content data-slot="sidebar-group-content" inert={rail || !open || undefined} aria-hidden={rail || !open || undefined} className={cn("overflow-hidden [interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:h-0 data-[state=closed]:animate-exit-collapse", sidebarCompactHiddenClassName)}>
          {/* Nested labels line up with the trigger label: ms-md + ps-lg equals the 20px icon plus gap-sm, and both
              rows use the same inline padding. The rail sits on that icon's center (the padding plus half of
              size-icon-lg, from the list's ms-md). The end padding keeps each focus ring inside the clipping content. */}
          <ul
            className="relative ms-md flex flex-col gap-xs py-xs ps-lg pe-sm before:absolute before:inset-y-0 before:border-s before:border-border before:left-(--sidebar-rail)"
            style={{ ["--sidebar-rail" as string]: "calc(var(--sidebar-item-pad) + var(--size-icon-lg) / 2 - var(--spacing-md))" }}
          >
            {React.Children.map(children, (child) => child === null || child === undefined || typeof child === "boolean" ? null : <li>{child}</li>)}
          </ul>
        </AccordionPrimitive.Content>
      </AccordionPrimitive.Item>
    </AccordionPrimitive.Root>
  )
}

type SidebarItemProps = Omit<React.ComponentProps<"a">, "children" | "type"> & {
  children: React.ReactNode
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
  /** The Tabler icon before the label. */
  /** The filled-variant icon for the active item (Tabler: IconHomeFilled); falls back to leadingIcon. */
  leadingIcon?: React.ReactNode
  leadingIconOn?: React.ReactNode
  disabled?: boolean
}

// One destination. A link when href is set, a button otherwise, and asChild wraps any element (a router link).
// On the icon rail only the icon shows, wrapped in a Tooltip that names the item.
function SidebarItem({
  active: activeProp,
  value,
  asChild = false,
  href,
  count,
  leadingIcon,
  leadingIconOn,
  disabled = false,
  className,
  style,
  children,
  onClick,
  onClickCapture,
  ...props
}: SidebarItemProps) {
  const { rail, side, mobileOpen, setMobileOpen, selectedValue, setSelectedValue, closeFlyout } = useSidebar()
  const active = activeProp ?? (value !== undefined && value === selectedValue)
  const Comp = (asChild ? Slot : href !== undefined ? "a" : "button") as React.ElementType
  const child = asChild ? React.Children.only(children) as React.ReactElement<React.ComponentProps<"a">> : null
  const label = child ? child.props.children : children

  // Only the current page gets the filled variant; DESIGN.md 9.1. Tabler fills via *Filled icons, not a prop. Both stay
  // mounted in one cell and cross-fade, so the outline leaves as the fill arrives instead of swapping in one frame
  // (DESIGN.md 11, text and marks change in place).
  const icon =
    leadingIcon && leadingIconOn ? (
      <span data-slot="sidebar-item-icons" aria-hidden="true" className={crossFadeIconsClassName}>
        <span className={cn("inline-flex", active && "opacity-0")}>{leadingIcon}</span>
        <span className={cn("inline-flex", !active && "opacity-0")}>{leadingIconOn}</span>
      </span>
    ) : (
      (active && leadingIconOn) || leadingIcon
    )

  const content = (
    <>
      {icon}
      {rail && icon ? (
        <span className="sr-only">
          {label}
          {count !== undefined ? ` (${count})` : ""}
        </span>
      ) : (
        <>
          <span data-slot="sidebar-item-label" className={cn("truncate", icon && sidebarCompactScreenReaderClassName)}>
            {label}
          </span>
          {count !== undefined && (
            <Badge data-slot="sidebar-item-count" className={cn("ms-auto", icon && sidebarCompactScreenReaderClassName)}>
              {count}
            </Badge>
          )}
        </>
      )}
    </>
  )

  const blockActivation = (event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
  }

  // Picking a destination in the small-screen Sheet closes it. A router link prevents the default to navigate on the
  // client, so this does not check defaultPrevented.
  const activate = (event: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event)
    if (value !== undefined) setSelectedValue(value)
    closeFlyout?.()
    if (mobileOpen) setMobileOpen(false)
  }

  const item = (
    <Comp
      data-slot="sidebar-item"
      data-active={active || undefined}
      data-value={value}
      aria-current={active ? "page" : undefined}
      href={disabled ? undefined : href}
      // A button item never submits a form by accident.
      type={!asChild && href === undefined ? "button" : undefined}
      disabled={href === undefined && !asChild ? (disabled || undefined) : undefined}
      className={cn(
        sidebarItemClassName,
        !rail && "w-full text-start",
        active && sidebarItemActiveClassName,
        rail && sidebarItemRailClassName,
        rail && icon && sidebarItemRailIconClassName,
        sidebarCompactItemClassName,
        icon && sidebarCompactItemIconClassName,
        disabled && "pointer-events-none text-text-disabled [&_svg]:text-icon-disabled",
        className
      )}
      {...props}
      style={{ paddingInline: rail ? undefined : "var(--sidebar-item-pad)", ...style }}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : props.tabIndex}
      onClick={disabled ? blockActivation : activate}
      onClickCapture={disabled ? blockActivation : onClickCapture}
    >
      {child ? React.cloneElement(child, disabled ? {
        // Router adapters may require href even while disabled; capture blocks their activation.
        href: typeof child.type === "string" ? undefined : child.props.href,
        "aria-disabled": true,
        tabIndex: -1,
        onClick: blockActivation,
        onClickCapture: blockActivation,
      } : {}, content) : content}
    </Comp>
  )

  if (!rail) return item
  return (
    <Tooltip content={<>{label}{count !== undefined ? ` (${count})` : ""}</>} side={side === "left" ? "right" : "left"}>
      {disabled ? (
        // A disabled item takes no pointer events and leaves the tab order, so a wrapper hosts the Tooltip trigger:
        // hovering it still shows the name on the rail.
        <span data-slot="sidebar-item-tooltip-host" className="flex w-fit">
          {item}
        </span>
      ) : (
        item
      )}
    </Tooltip>
  )
}

type SidebarTriggerProps = React.ComponentProps<typeof Button> & {
  /** The name of the trigger, spoken and shown in its Tooltip. */
  label?: string
}

function subscribeDesktop(onChange: () => void) {
  if (!window.matchMedia) return () => {}
  const query = window.matchMedia(DESKTOP_QUERY)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

// Without matchMedia (tests, old runtimes) the desktop behavior wins. The server and the hydrating render also assume
// desktop; the small-screen look is drawn by CSS until the real width is read, so nothing moves at hydration.
function useDesktop(): boolean {
  return React.useSyncExternalStore(
    subscribeDesktop,
    () => (window.matchMedia ? window.matchMedia(DESKTOP_QUERY).matches : true),
    () => true
  )
}

// Toggles the sidebar: collapse on md and up, the Sheet below it. One button, so the caller's id, ref and other
// props land on one element. On a fixed sidebar (collapsible none) it only shows below md.
function SidebarTrigger({ label = "Toggle sidebar", className, onClick, ...props }: SidebarTriggerProps) {
  const { collapsed, collapsible, setCollapsed, mobileOpen, setMobileOpen, mobileTriggerRef, mobileSurface } = useSidebar()
  const desktop = useDesktop()

  return (
    <Tooltip content={label}>
      <Button
        variant="ghost"
        iconOnly
        aria-label={label}
        aria-expanded={mobileSurface ? mobileOpen : desktop ? !collapsed : mobileOpen}
        onClick={(event) => {
          onClick?.(event)
          if (event.defaultPrevented) return
          const wide = window.matchMedia ? window.matchMedia(DESKTOP_QUERY).matches : true
          if (mobileSurface) {
            setMobileOpen(false)
          } else if (wide) {
            setCollapsed(!collapsed)
          } else {
            mobileTriggerRef.current = event.currentTarget
            setMobileOpen(true)
          }
        }}
        className={cn(collapsible === "none" && "md:hidden", className)}
        {...props}
      >
        <IconLayoutSidebar size={16} />
      </Button>
    </Tooltip>
  )
}

export {
  Sidebar,
  SidebarBrand,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarGroup,
  SidebarInset,
  SidebarItem,
  SidebarProvider,
  SidebarSection,
  SidebarTrigger,
  sidebarClassName,
  sidebarCompactRailClassName,
  sidebarContentClassName,
  sidebarFooterClassName,
  sidebarHeaderClassName,
  sidebarIndicatorClassName,
  sidebarInsetClassName,
  sidebarInsetContentClassName,
  sidebarItemActiveClassName,
  sidebarItemClassName,
  sidebarItemRailClassName,
  sidebarItemRailIconClassName,
  sidebarRailClassName,
  sidebarRailPaddingClassName,
  sidebarSectionClassName,
  sidebarSectionLabelClassName,
  sidebarSectionListClassName,
  useSidebar,
  type SidebarContextValue,
}
