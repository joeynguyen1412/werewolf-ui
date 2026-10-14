"use client"

import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { IconLayoutSidebar } from "@tabler/icons-react"

import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { Separator } from "@/registry/werewolf/ui/separator"
import { Sheet, SheetContent, SheetTitle } from "@/registry/werewolf/ui/sheet"
import { Tooltip, TooltipGroup } from "@/registry/werewolf/ui/tooltip"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/sidebar.spec.json. App shell navigation: a column of sections and items beside
// the page, from the start edge by default. Below the md breakpoint the same content opens in a Sheet.
// Only the edge that faces the content draws the border; the side classes on the element add it.
// The column changes width over duration-medium when it collapses or opens, and clips what doesn't fit yet. While it
// is not a rail, its header, content and footer keep their open width, so the labels are revealed or covered by the
// moving edge instead of wrapping and truncating anew on every frame.
const sidebarClassName = [
  "hidden h-full w-64 shrink-0 flex-col overflow-hidden border-border bg-background-surface",
  "motion-safe:transition-[width] duration-medium ease-standard md:flex",
].join(" ")

// The open width minus the border, for the header, content and footer while the column is not a rail.
const sidebarOpenChildrenClassName = "[&>*]:min-w-[calc(--spacing(64)-var(--border-width))]"

// The icon rail: one square md item plus spacing-sm on each side and the border, so it follows the touch size too
// (49px with the border on mouse, 53px on touch).
const sidebarRailClassName = "w-[calc(var(--size-element-md)+2*var(--spacing-sm)+var(--border-width))]"

// On the rail the header, content and footer pad with spacing-sm, so a square item fits the rail exactly.
const sidebarRailPaddingClassName = "p-sm"

const sidebarHeaderClassName = "flex flex-col gap-sm p-md"

const sidebarContentClassName = "flex min-h-0 flex-1 flex-col gap-lg overflow-y-auto p-md"

const sidebarFooterClassName = "mt-auto flex flex-col gap-md p-md"

const sidebarSectionClassName = "flex flex-col gap-xs"

// The items of a section are a list; the list keeps the section's gap between items.
const sidebarSectionListClassName = "flex flex-col gap-xs"

const sidebarSectionLabelClassName = "px-sm py-xs font-sans text-xs font-medium text-text-secondary"

const sidebarItemClassName = [
  "flex min-h-(--size-element-md) items-center gap-sm rounded-element px-sm",
  "font-sans text-md font-medium text-text-secondary",
  "[&_svg]:shrink-0 [&_svg]:text-icon-secondary",
  // transition-control, not transition-colors: it fades the hover and pressed overlays, never the focus ring.
  "transition-control duration-fast ease-standard",
  "outline-hidden hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "disabled:pointer-events-none disabled:text-text-disabled disabled:[&_svg]:text-icon-disabled",
].join(" ")

// The current page: the muted accent fill DESIGN.md 5.1 lists for the active nav item, its strong text, and the accent
// icon (no icon-on-muted token exists; icon-accent is solved to 4.5:1 on accent-muted). The icon also switches to its
// fill weight.
const sidebarItemActiveClassName = "bg-accent-muted text-text-on-muted [&_svg]:text-icon-accent"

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
}

const SidebarContext = React.createContext<SidebarContextValue | null>(null)

function useSidebar(): SidebarContextValue {
  const context = React.useContext(SidebarContext)
  if (!context) throw new Error("Sidebar parts must sit inside a SidebarProvider")
  return context
}

type SidebarProviderProps = {
  children: React.ReactNode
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
}: SidebarProviderProps) {
  const [uncontrolledCollapsed, setUncontrolledCollapsed] = React.useState(defaultCollapsed)
  const collapsed = collapsedProp ?? uncontrolledCollapsed
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const mobileTriggerRef = React.useRef<HTMLButtonElement>(null)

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
    }),
    [collapsed, collapsible, side, setCollapsed, mobileOpen]
  )

  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>
}

type SidebarProps = React.ComponentProps<"aside">

// The sidebar itself: the desktop column, hidden below md, plus a Sheet that opens on the same edge on small screens.
// Both render the same children.
function Sidebar({ className, children, ...props }: SidebarProps) {
  const context = useSidebar()
  const { collapsed, collapsible, side, rail, mobileOpen, setMobileOpen, mobileTriggerRef } = context
  const hidden = collapsible === "offcanvas" && collapsed

  return (
    <>
      <aside
        data-slot="sidebar"
        data-collapsible={collapsible}
        data-collapsed={collapsed || undefined}
        className={cn(
          sidebarClassName,
          side === "left" ? "border-e" : "border-s",
          rail ? sidebarRailClassName : sidebarOpenChildrenClassName,
          hidden && "w-0 border-transparent",
          className
        )}
        {...props}
        inert={hidden || undefined}
        aria-hidden={hidden || undefined}
      >
        {/* On the rail, once one item's name has shown, the next one shows at once. */}
        <TooltipGroup>{children}</TooltipGroup>
      </aside>
      {/* Below md the sidebar is a Sheet from the same edge, with the same content. The title names the dialog. */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side={side}
          size="sm"
          className="w-72 gap-0 p-0"
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            mobileTriggerRef.current?.focus()
          }}
        >
          <SheetTitle className="sr-only">Sidebar</SheetTitle>
          <SidebarContext.Provider value={{ ...context, rail: false }}>
            {children}
          </SidebarContext.Provider>
        </SheetContent>
      </Sheet>
    </>
  )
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
      className={cn(sidebarHeaderClassName, rail && sidebarRailPaddingClassName, className)}
      {...props}
    />
  )
}

type SidebarContentProps = React.ComponentProps<"nav"> & {
  /** Names the navigation landmark the content is. Pass another name when the page has more than one navigation. */
  label?: string
}

// The scrolling content is the sidebar's one navigation landmark; its sections are named groups inside it.
function SidebarContent({ label = "Main", className, ...props }: SidebarContentProps) {
  const rail = useRail()
  return (
    <nav
      data-slot="sidebar-content"
      aria-label={label}
      className={cn(sidebarContentClassName, rail && sidebarRailPaddingClassName, className)}
      {...props}
    />
  )
}

function SidebarFooter({ className, children, ...props }: React.ComponentProps<"div">) {
  const rail = useRail()
  return (
    <footer
      data-slot="sidebar-footer"
      className={cn(sidebarFooterClassName, rail && sidebarRailPaddingClassName, className)}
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
        <div id={labelId} data-slot="sidebar-section-label" className={sidebarSectionLabelClassName}>
          {label}
        </div>
      )}
      <ul data-slot="sidebar-section-list" className={sidebarSectionListClassName}>
        {React.Children.map(children, (child) => (child === null || child === undefined || typeof child === "boolean" ? null : <li>{child}</li>))}
      </ul>
    </div>
  )
}

type SidebarItemProps = Omit<React.ComponentProps<"a">, "children" | "type"> & {
  children: React.ReactNode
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
  active = false,
  asChild = false,
  href,
  count,
  leadingIcon,
  leadingIconOn,
  disabled = false,
  className,
  children,
  onClick,
  onClickCapture,
  ...props
}: SidebarItemProps) {
  const { rail, side, mobileOpen, setMobileOpen } = useSidebar()
  const Comp = (asChild ? Slot : href !== undefined ? "a" : "button") as React.ElementType
  const child = asChild ? React.Children.only(children) as React.ReactElement<React.ComponentProps<"a">> : null
  const label = child ? child.props.children : children

  // Only the current page gets the filled variant; DESIGN.md 9.1. Tabler fills via *Filled icons, not a prop.
  const icon = active && leadingIconOn ? leadingIconOn : leadingIcon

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
          <span data-slot="sidebar-item-label" className="truncate">
            {label}
          </span>
          {count !== undefined && (
            <Badge data-slot="sidebar-item-count" className="ms-auto">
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
    if (mobileOpen) setMobileOpen(false)
  }

  const item = (
    <Comp
      data-slot="sidebar-item"
      data-active={active || undefined}
      aria-current={active ? "page" : undefined}
      href={disabled ? undefined : href}
      // A button item never submits a form by accident.
      type={!asChild && href === undefined ? "button" : undefined}
      disabled={href === undefined && !asChild ? (disabled || undefined) : undefined}
      className={cn(
        sidebarItemClassName,
        active && sidebarItemActiveClassName,
        rail && sidebarItemRailClassName,
        rail && icon && sidebarItemRailIconClassName,
        disabled && "pointer-events-none text-text-disabled [&_svg]:text-icon-disabled",
        className
      )}
      {...props}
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

// Without matchMedia (tests, old runtimes) the desktop behavior wins. The server renders the small-screen state.
function useDesktop(): boolean {
  return React.useSyncExternalStore(
    subscribeDesktop,
    () => (window.matchMedia ? window.matchMedia(DESKTOP_QUERY).matches : true),
    () => false
  )
}

// Toggles the sidebar: collapse on md and up, the Sheet below it. One button, so the caller's id, ref and other
// props land on one element. On a fixed sidebar (collapsible none) it only shows below md.
function SidebarTrigger({ label = "Toggle sidebar", className, onClick, ...props }: SidebarTriggerProps) {
  const { collapsed, collapsible, setCollapsed, mobileOpen, setMobileOpen, mobileTriggerRef } = useSidebar()
  const desktop = useDesktop()

  return (
    <Tooltip content={label}>
      <Button
        variant="ghost"
        iconOnly
        aria-label={label}
        aria-expanded={desktop ? !collapsed : mobileOpen}
        onClick={(event) => {
          onClick?.(event)
          if (event.defaultPrevented) return
          // Read the width at press time, so a resize between renders never toggles the wrong thing.
          const wide = window.matchMedia ? window.matchMedia(DESKTOP_QUERY).matches : true
          if (wide) {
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
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarItem,
  SidebarProvider,
  SidebarSection,
  SidebarTrigger,
  sidebarClassName,
  sidebarContentClassName,
  sidebarFooterClassName,
  sidebarHeaderClassName,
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
