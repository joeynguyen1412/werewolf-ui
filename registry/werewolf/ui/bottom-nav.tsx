"use client"

import * as React from "react"
import { Slot } from "@radix-ui/react-slot"

import { Badge } from "@/registry/werewolf/ui/badge"
import { cn } from "@/registry/werewolf/lib/utils"

const bottomNavClassName = "fixed inset-x-0 bottom-0 z-sticky pointer-events-none pl-[calc(var(--spacing-md)+var(--spacing-safe-left))] pr-[calc(var(--spacing-md)+var(--spacing-safe-right))] pb-safe-bottom md:hidden"

const bottomNavItemClassName = [
  "relative flex min-h-(--size-element-xl) w-full flex-col items-center justify-center gap-2xs rounded-full px-xs py-xs",
  "font-sans text-xs font-medium text-text-secondary outline-hidden transition-control duration-fast ease-standard",
  "hover:overlay-hover active:overlay-pressed motion-safe:active:scale-pressed focus-visible:focus-ring",
  "in-data-active:bg-accent-muted",
  "in-data-indicator:bg-transparent",
].join(" ")

const bottomNavIconClassName = "relative inline-flex [&_svg]:shrink-0 [&_svg]:text-icon-secondary data-active:[&_svg]:text-icon-accent"
const bottomNavLabelClassName = "max-w-full truncate font-sans text-xs font-medium text-text-secondary in-data-active:text-text-on-muted"
const bottomNavListClassName = "relative isolate pointer-events-auto mx-auto mb-sm flex w-full max-w-panel-sm items-stretch gap-xs rounded-full material-thin p-xs shadow-med"
const bottomNavIndicatorClassName = "pointer-events-none absolute start-xs top-xs bottom-xs rounded-full bg-accent-muted [--bottom-nav-direction:1] rtl:[--bottom-nav-direction:-1] transition-none motion-safe:transition-[translate,width] duration-medium ease-standard"
const bottomNavBadgeClassName = "absolute -end-xs -top-xs h-4 min-w-4 rounded-full bg-danger px-xs text-text-on-danger leading-none"

type Selection = { index: number; count: number }

function useNavSelection(listRef: React.RefObject<HTMLUListElement | null>) {
  const [selection, setSelection] = React.useState<Selection | null>(null)
  React.useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    const update = () => {
      const links = [...list.querySelectorAll('[data-slot="bottom-nav-item"]')]
      const index = links.findIndex((link) => link.getAttribute("aria-current") === "page")
      const next = index < 0 ? null : { index, count: links.length }
      setSelection((previous) => previous?.index === next?.index && previous?.count === next?.count ? previous : next)
    }
    update()
    const observer = new MutationObserver(update)
    observer.observe(list, { subtree: true, childList: true, attributes: true })
    return () => observer.disconnect()
  }, [listRef])
  return selection
}

type BottomNavContextValue = {
  value?: string
  showLabels: boolean
  countLabel: (label: string, count: number) => string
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
}

function BottomNav({
  children,
  className,
  label = "Main",
  value,
  showLabels = true,
  countLabel = (itemLabel, count) => `${itemLabel}, ${count} new`,
  ...props
}: BottomNavProps) {
  const listRef = React.useRef<HTMLUListElement | null>(null)
  const selection = useNavSelection(listRef)
  const context = React.useMemo(() => ({ value, showLabels, countLabel }), [value, showLabels, countLabel])
  return (
    <BottomNavContext.Provider value={context}>
      <nav
        {...props}
        data-slot="bottom-nav"
        aria-label={label}
        className={cn(bottomNavClassName, className)}
      >
        <ul ref={listRef} data-slot="bottom-nav-list" data-indicator={selection ? "" : undefined} className={bottomNavListClassName}>
          {selection && (
            <li
              data-slot="bottom-nav-indicator"
              aria-hidden="true"
              className={bottomNavIndicatorClassName}
              style={{
                width: `calc((100% - var(--spacing-xs) * ${selection.count + 1}) / ${selection.count})`,
                translate: `calc(${selection.index} * var(--bottom-nav-direction) * (100% + var(--spacing-xs)))`,
              }}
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
  asChild?: boolean
}

function BottomNavItem({
  href,
  icon,
  activeIcon,
  label,
  active = false,
  count,
  asChild = false,
  className,
  children,
  ...props
}: BottomNavItemProps) {
  const context = useBottomNav()
  const selected = context.value === undefined ? active : context.value === href
  const accessibleLabel = count !== undefined && count > 0 ? context.countLabel(label, count) : undefined
  const content = (
    <>
      <span className={bottomNavIconClassName} data-active={selected ? "true" : undefined} aria-hidden="true">
        {selected && activeIcon ? activeIcon : icon}
        {count !== undefined && count > 0 && (
          <Badge
            aria-hidden="true"
            variant="destructive"
            className={bottomNavBadgeClassName}
          >
            {count}
          </Badge>
        )}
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
}
export type { BottomNavItemProps, BottomNavProps }
