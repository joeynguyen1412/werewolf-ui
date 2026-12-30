"use client"

import * as React from "react"
import { Slot } from "@radix-ui/react-slot"

import { Badge } from "@/registry/werewolf/ui/badge"
import { indicatorStyle, useIndicatorBox, type IndicatorBox } from "@/registry/werewolf/lib/indicator"
import { enableMaterialRefraction, refractMaterial } from "@/registry/werewolf/lib/material"
import { cn } from "@/registry/werewolf/lib/utils"

const bottomNavClassName = "fixed inset-x-0 bottom-0 z-sticky pointer-events-none pl-[calc(var(--spacing-md)+var(--spacing-safe-left))] pr-[calc(var(--spacing-md)+var(--spacing-safe-right))] pb-safe-bottom md:hidden"

const bottomNavItemClassName = [
  "group/navitem relative flex min-h-(--size-element-xl) w-full flex-col items-center justify-center gap-2xs rounded-full px-xs py-xs",
  "font-sans text-xs font-medium tracking-body text-text-secondary outline-hidden transition-control duration-fast ease-standard",
  "motion-safe:active:scale-pressed focus-visible:focus-ring",
  "in-data-active:overlay-pressed",
  "in-data-indicator:bg-transparent in-data-indicator:bg-none in-data-indicator:shadow-none",
].join(" ")

// Hover recolors the label and icon of an item that is not selected, on a fine pointer only. No overlay: one under the
// sliding indicator flashed on every tap (Joey, 2026-11-30).
const bottomNavIconClassName = "relative inline-flex [&_svg]:shrink-0 [&_svg]:text-icon-secondary [&_svg]:transition-[color] [&_svg]:duration-fast [&_svg]:ease-standard pointer-fine:not-in-data-active:group-hover/navitem:[&_svg]:text-icon-primary data-active:[&_svg]:text-icon-primary"
const bottomNavIconsClassName = "grid *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard"
const bottomNavLabelClassName = "max-w-full truncate font-sans text-xs font-medium text-text-secondary transition-[color] duration-fast ease-standard pointer-fine:not-in-data-active:group-hover/navitem:text-text-primary in-data-active:text-text-primary"
const bottomNavListClassName = "relative isolate pointer-events-auto mx-auto mb-sm flex w-full max-w-panel-lg items-stretch gap-xs rounded-full px-md py-xs"
// chrome keeps text contrast only over the system's own surfaces. thin is solved for 4.5:1 over any backdrop, so it is
// the one to use over photos, video or a feed of user content.
const bottomNavMaterialClassNames = {
  chrome: "material-chrome",
  thin: "material-thin shadow-med",
} as const
type BottomNavMaterial = keyof typeof bottomNavMaterialClassNames
const bottomNavIndicatorClassName = "pointer-events-none absolute left-0 top-xs bottom-xs rounded-full overlay-pressed transition-none motion-safe:transition-[translate,width] duration-seat ease-seat"

function pillBox(box: IndicatorBox, container: HTMLElement | null): IndicatorBox {
  if (!container || container.clientWidth <= 0) return box
  const style = getComputedStyle(container)
  const inset = parseFloat(style.paddingTop) || 0
  const overhang = Math.max(0, (parseFloat(style.paddingLeft) || 0) - inset)
  if (overhang <= 0) return box
  const minX = inset
  const maxRight = container.clientWidth - inset
  const left = Math.max(minX, box.x - overhang)
  const right = Math.min(maxRight, box.x + box.width + overhang)
  if (right <= left) return box
  return { ...box, x: left, width: right - left }
}
const bottomNavBadgeClassName = "absolute start-md -top-sm h-inline-xs min-h-inline-xs min-w-inline-xs rounded-full bg-danger px-xs text-text-on-danger leading-none"
const bottomNavDotClassName = "absolute -end-2xs -top-2xs"

type BottomNavContextValue = {
  value?: string
  showLabels: boolean
  countLabel: (label: string, count: number) => string
  dotLabel: (label: string) => string
}

const BottomNavContext = React.createContext<BottomNavContextValue | null>(null)

function useBottomNav() {
  const context = React.useContext(BottomNavContext)
  if (!context) throw new Error("BottomNavItem must be used inside BottomNav")
  return context
}

type BottomNavProps = React.ComponentProps<"nav"> & {
  label?: string
  value?: string
  showLabels?: boolean
  countLabel?: (label: string, count: number) => string
  dotLabel?: (label: string) => string
  material?: BottomNavMaterial
}

function BottomNav({
  children,
  className,
  label = "Main",
  value,
  showLabels = true,
  countLabel = (itemLabel, count) => `${itemLabel}, ${count} new`,
  dotLabel = (itemLabel) => `${itemLabel}, new`,
  material = "chrome",
  ...props
}: BottomNavProps) {
  const listRef = React.useRef<HTMLUListElement | null>(null)
  // Measured from the current link, so the pill follows it in either direction and through any width.
  const { box, slide } = useIndicatorBox(listRef, {
    selected: '[data-slot="bottom-nav-item"][aria-current="page"]',
    items: '[data-slot="bottom-nav-item"]',
  })
  React.useEffect(() => {
    const el = listRef.current
    if (!el || material !== "chrome") return
    enableMaterialRefraction()
    return refractMaterial(el)
  }, [material])
  const context = React.useMemo(() => ({ value, showLabels, countLabel, dotLabel }), [value, showLabels, countLabel, dotLabel])
  return (
    <BottomNavContext.Provider value={context}>
      <nav
        {...props}
        data-slot="bottom-nav"
        aria-label={label}
        className={cn(bottomNavClassName, className)}
      >
        <ul
          ref={listRef}
          data-slot="bottom-nav-list"
          data-material={material}
          data-indicator={box ? "" : undefined}
          className={cn(bottomNavListClassName, bottomNavMaterialClassNames[material])}
        >
          {box && (
            <li
              data-slot="bottom-nav-indicator"
              aria-hidden="true"
              className={bottomNavIndicatorClassName}
              style={indicatorStyle(pillBox(box, listRef.current), slide, "x")}
            />
          )}
          {children}
        </ul>
      </nav>
    </BottomNavContext.Provider>
  )
}

type BottomNavItemProps = Omit<React.ComponentProps<"a">, "href"> & {
  href: string
  icon: React.ReactNode
  activeIcon: React.ReactNode
  label: string
  active?: boolean
  count?: number
  /** Something is new, without a number. A count above zero wins over the dot. */
  dot?: boolean
  asChild?: boolean
}

function BottomNavItem({
  href,
  icon,
  activeIcon,
  label,
  active = false,
  count,
  dot = false,
  asChild = false,
  className,
  children,
  ...props
}: BottomNavItemProps) {
  const context = useBottomNav()
  const selected = context.value === undefined ? active : context.value === href
  const shown = count !== undefined && count > 0 ? count : 0
  const counted = shown > 0
  const dotted = dot && !counted
  const accessibleLabel = counted ? context.countLabel(label, shown) : dotted ? context.dotLabel(label) : undefined
  const content = (
    <>
      <span className={bottomNavIconClassName} data-active={selected ? "true" : undefined} aria-hidden="true">
        {activeIcon ? (
          // Both icons stay mounted in one cell and cross-fade, so the outline leaves as the fill arrives instead of
          // swapping in one frame (DESIGN.md 11, text and marks change in place).
          <span data-slot="bottom-nav-icons" className={bottomNavIconsClassName}>
            <span className={cn("inline-flex", selected && "opacity-0")}>{icon}</span>
            <span className={cn("inline-flex", !selected && "opacity-0")}>{activeIcon}</span>
          </span>
        ) : (
          icon
        )}
        {counted && (
          <Badge
            aria-hidden="true"
            variant="destructive"
            className={bottomNavBadgeClassName}
          >
            {count}
          </Badge>
        )}
        {dotted && <Badge dot variant="destructive" data-slot="bottom-nav-dot" className={bottomNavDotClassName} />}
      </span>
      <span data-slot="bottom-nav-label" className={cn(bottomNavLabelClassName, !context.showLabels && "sr-only")}>{label}</span>
    </>
  )

  const itemClassName = cn(bottomNavItemClassName, className)

  let link: React.ReactNode
  if (asChild) {
    const child = React.Children.only(children)
    if (!React.isValidElement(child)) throw new Error("BottomNavItem asChild requires one link element")
    const slotProps = {
      ...props,
      href,
      "aria-current": selected ? ("page" as const) : undefined,
      "aria-label": accessibleLabel,
      className: itemClassName,
      "data-slot": "bottom-nav-item",
    }
    link = (
      <Slot {...slotProps}>
        {React.cloneElement(child, {}, content)}
      </Slot>
    )
  } else {
    link = (
      <a
        {...props}
        href={href}
        aria-current={selected ? "page" : undefined}
        aria-label={accessibleLabel}
        className={itemClassName}
        data-slot="bottom-nav-item"
      >
        {content}
      </a>
    )
  }

  return <li data-active={selected ? "true" : undefined} className="min-w-0 flex-1">{link}</li>
}

export {
  BottomNav,
  BottomNavItem,
  bottomNavClassName,
  bottomNavIconClassName,
  bottomNavItemClassName,
  bottomNavLabelClassName,
  bottomNavListClassName,
  bottomNavIndicatorClassName,
  bottomNavBadgeClassName,
  bottomNavDotClassName,
}
export type { BottomNavItemProps, BottomNavProps }
