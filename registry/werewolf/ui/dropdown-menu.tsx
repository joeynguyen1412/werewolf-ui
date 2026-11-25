"use client"

import * as React from "react"
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu"
import { IconCheck, IconChevronRight } from "@tabler/icons-react"

import { Kbd, kbdVariants } from "@/registry/werewolf/ui/kbd"

import { cn } from "@/registry/werewolf/lib/utils"
import { usePopup } from "@/registry/werewolf/lib/behaviors-popup"

// Token bindings mirror components/dropdown-menu.spec.json. A list of actions on the same raised surface as Select's
// list, with items of the same height, corners and highlight, so menus and selects read as one family. A long menu
// scrolls inside the screen minus spacing-sm at the top and bottom, the margin it keeps from the edges.
const dropdownMenuContentClassName = [
  "z-popover min-w-48 max-h-[calc(100dvh-2*var(--spacing-sm))] overflow-y-auto",
  "rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xs font-sans text-text-primary shadow-med",
  "outline-hidden",
  // Fades and scales in on open, only when the user allows motion; otherwise it fades in. It leaves the same way,
  // faster (duration-fast, ease-exit). It grows from the edge that faces the trigger.
  "transition-[scale,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:scale-95",
  "data-[state=closed]:animate-exit-scale",
  "data-[side=bottom]:origin-top data-[side=top]:origin-bottom data-[side=left]:origin-right data-[side=right]:origin-left",
].join(" ")

// One row per action: the md control height (32px on mouse, 36px on touch), item corners (concentric with the menu), the neutral hover overlay on the item
// under the pointer or the arrow keys. Icons are 16px in the primary icon color, before the label.
const dropdownMenuItemClassName = [
  "relative flex h-element-md w-full cursor-default items-center gap-sm select-none",
  "rounded-item px-sm text-sm text-text-primary",
  "outline-hidden data-highlighted:overlay-hover",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-primary",
  "data-disabled:pointer-events-none data-disabled:text-text-disabled data-disabled:[&_svg]:text-icon-disabled",
].join(" ")

// A destructive action: danger text and icon on the same neutral highlight (the row is not a solid).
const dropdownMenuItemDestructiveClassName = "text-text-danger [&_svg]:text-text-danger"

// Lines the text up with items that have a leading icon or a check: 16px icon plus gap-sm, after px-sm.
const dropdownMenuInsetClassName = "ps-2xl"

// The check or dot of a checkbox or radio item, in the 16px slot before the label.
const dropdownMenuIndicatorClassName = "pointer-events-none absolute start-sm flex size-icon-md items-center justify-center text-icon-primary"

// A 6px dot in the indicator's color, like RadioGroup's.
const dropdownMenuRadioDotClassName = "size-1.5 rounded-full bg-current"

// The heading of a group: one step smaller than an item, secondary text, not focusable.
const dropdownMenuLabelClassName = "flex h-element-sm items-center px-sm text-xs font-medium text-text-secondary"

// A line between groups, across the full menu: -mx-xs cancels the menu padding.
const dropdownMenuSeparatorClassName = "-mx-xs my-xs border-t border-border"

// Compact key hint at the end; the wrapper keeps the public span attributes and spacing.
const dropdownMenuShortcutClassName = kbdVariants({ size: "sm" })

// An item that opens a submenu: an item that stays highlighted while its submenu is open, with a chevron at the end in
// the secondary icon color. The chevron points the other way in right-to-left text, where submenus open to the left.
const dropdownMenuSubTriggerClassName = [
  "data-[state=open]:overlay-hover",
  "*:data-[slot=dropdown-menu-sub-icon]:text-icon-secondary",
].join(" ")

// spacing-xs (4px) between the trigger and the menu, spacing-sm (8px) from the edge of the screen.
const DROPDOWN_MENU_SIDE_OFFSET = 4
const DROPDOWN_MENU_COLLISION_PADDING = 8

// A submenu opens spacing-xs (4px) beside its item, moved up by the menu's padding and border (4px + 1px) so its first
// item lines up with the item that opened it.
const DROPDOWN_MENU_SUB_SIDE_OFFSET = 4
const DROPDOWN_MENU_SUB_ALIGN_OFFSET = -5

// Safe triangle. On the way from an item to its open submenu the pointer usually cuts diagonally across the items
// below. While it is inside the triangle from the point where it left the item to the submenu's near top and bottom
// corners, the items it crosses ignore it, so the submenu stays open. When the pointer rests for this long, the menu
// acts on the item under it as usual.
const SUBMENU_REST_DELAY = 150
// The triangle's tip starts this many px back over the item, so a pointer that leaves along the edge starts inside it.
const SAFE_TRIANGLE_BLEED = 4

type Point = { x: number; y: number }

type SafeTriangle = {
  /** Starts a triangle from the point where the pointer left an item to its open submenu. */
  start: (exit: Point, submenu: HTMLElement) => void
  /** True while the pointer is inside the triangle on its way to the submenu. */
  covers: (x: number, y: number) => boolean
}

const SafeTriangleContext = React.createContext<SafeTriangle | null>(null)

// Point in triangle by the sign of the cross product on each edge (any winding).
function isPointInTriangle(p: Point, [a, b, c]: readonly [Point, Point, Point]) {
  const cross = (u: Point, v: Point) => (v.x - u.x) * (p.y - u.y) - (v.y - u.y) * (p.x - u.x)
  const d1 = cross(a, b)
  const d2 = cross(b, c)
  const d3 = cross(c, a)
  const negative = d1 < 0 || d2 < 0 || d3 < 0
  const positive = d1 > 0 || d2 > 0 || d3 > 0
  return !(negative && positive)
}

// Sends the item under a resting pointer the move it ignored, so the menu highlights it (and opens its submenu).
function replayPointerMove({ x, y }: Point) {
  const target = document.elementFromPoint?.(x, y)
  if (!target?.closest('[role="menu"]')) return
  const init = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, pointerType: "mouse" }
  const event = typeof PointerEvent === "function" ? new PointerEvent("pointermove", init) : new MouseEvent("pointermove", init)
  if (!("pointerType" in event) || event.pointerType !== "mouse") Object.defineProperty(event, "pointerType", { value: "mouse" })
  target.dispatchEvent(event)
}

function useSafeTriangle(): SafeTriangle {
  const areaRef = React.useRef<{ points: readonly [Point, Point, Point]; submenu: HTMLElement; last: Point } | null>(null)
  const restTimerRef = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const stopListeningRef = React.useRef<(() => void) | null>(null)

  const clear = React.useCallback(() => {
    areaRef.current = null
    clearTimeout(restTimerRef.current)
    stopListeningRef.current?.()
    stopListeningRef.current = null
  }, [])

  const covers = React.useCallback((x: number, y: number) => {
    const area = areaRef.current
    if (!area) return false
    if (area.submenu.isConnected && isPointInTriangle({ x, y }, area.points)) return true
    clear()
    return false
  }, [clear])

  const start = React.useCallback((exit: Point, submenu: HTMLElement) => {
    clear()
    const rect = submenu.getBoundingClientRect()
    const opensRight = rect.left >= exit.x
    const nearX = opensRight ? rect.left : rect.right
    const tip = { x: exit.x + (opensRight ? -SAFE_TRIANGLE_BLEED : SAFE_TRIANGLE_BLEED), y: exit.y }
    areaRef.current = { points: [tip, { x: nearX, y: rect.top }, { x: nearX, y: rect.bottom }], submenu, last: exit }

    const waitForRest = () => {
      clearTimeout(restTimerRef.current)
      restTimerRef.current = setTimeout(() => {
        const last = areaRef.current?.last
        clear()
        if (last) replayPointerMove(last)
      }, SUBMENU_REST_DELAY)
    }
    // Every move restarts the rest timer, also over the menu's padding and separators where no item hears it.
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !covers(event.clientX, event.clientY)) return
      areaRef.current!.last = { x: event.clientX, y: event.clientY }
      waitForRest()
    }
    document.addEventListener("pointermove", onPointerMove, true)
    stopListeningRef.current = () => document.removeEventListener("pointermove", onPointerMove, true)
    waitForRest()
  }, [clear, covers])

  React.useEffect(() => clear, [clear])

  return React.useMemo(() => ({ start, covers }), [start, covers])
}

// Pointer handlers for every item: while the safe triangle covers the pointer, the item neither highlights on a move
// nor clears the highlight on leave.
function useSafeTriangleHandlers<E extends HTMLElement>({
  onPointerMove,
  onPointerLeave,
}: {
  onPointerMove?: React.PointerEventHandler<E>
  onPointerLeave?: React.PointerEventHandler<E>
}) {
  const triangle = React.useContext(SafeTriangleContext)
  const guard = (event: React.PointerEvent<E>) => {
    if (!event.defaultPrevented && event.pointerType === "mouse" && triangle?.covers(event.clientX, event.clientY)) event.preventDefault()
  }
  return {
    onPointerMove: (event: React.PointerEvent<E>) => {
      onPointerMove?.(event)
      guard(event)
    },
    onPointerLeave: (event: React.PointerEvent<E>) => {
      onPointerLeave?.(event)
      guard(event)
    },
  }
}

// The open state goes through usePopup, so the menu is controlled or not in the same way as every other layer in the
// registry, and onOpenChange runs once per change. The primitive keeps the trigger's ARIA, Escape, outside presses
// and focus return, so usePopup's own dismiss and focus return stay off here.
const DROPDOWN_MENU_POPUP = { role: "menu", dismiss: { escape: false, outside: false }, restoreFocus: false } as const

function DropdownMenu({ open, defaultOpen, onOpenChange, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Root>) {
  const popup = usePopup({ open, defaultOpen, onOpenChange, ...DROPDOWN_MENU_POPUP })
  return <DropdownMenuPrimitive.Root data-slot="dropdown-menu" open={popup.open} onOpenChange={popup.setOpen} {...props} />
}

function DropdownMenuTrigger({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Trigger>) {
  return <DropdownMenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />
}

function DropdownMenuPortal({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Portal>) {
  return <DropdownMenuPrimitive.Portal data-slot="dropdown-menu-portal" {...props} />
}

function DropdownMenuContent({
  className,
  side = "bottom",
  align = "start",
  sideOffset = DROPDOWN_MENU_SIDE_OFFSET,
  collisionPadding = DROPDOWN_MENU_COLLISION_PADDING,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Content>) {
  const safeTriangle = useSafeTriangle()
  return (
    <DropdownMenuPrimitive.Portal>
      <SafeTriangleContext.Provider value={safeTriangle}>
        <DropdownMenuPrimitive.Content
          data-slot="dropdown-menu-content"
          side={side}
          align={align}
          sideOffset={sideOffset}
          collisionPadding={collisionPadding}
          className={cn(dropdownMenuContentClassName, className)}
          {...props}
        />
      </SafeTriangleContext.Provider>
    </DropdownMenuPrimitive.Portal>
  )
}

function DropdownMenuGroup({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Group>) {
  return <DropdownMenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />
}

function DropdownMenuShortcut({ className, children, ...props }: React.ComponentProps<"span">) {
  return (
    <span data-slot="dropdown-menu-shortcut" className={cn("ms-auto ps-lg", className)} {...props}>
      <Kbd size="sm">{children}</Kbd>
    </span>
  )
}

type DropdownMenuItemProps = React.ComponentProps<typeof DropdownMenuPrimitive.Item> & {
  /** Danger text: an action that deletes or can't be undone. Confirm it with an AlertDialog. */
  destructive?: boolean
  /** Lines the label up with items that have an icon or a check. */
  inset?: boolean
  /** A decorative 16px icon before the label: <IconTrash size={16} />. */
  leadingIcon?: React.ReactNode
  /** The keyboard shortcut at the end: "⌘C". The shortcut itself is the app's to handle. */
  shortcut?: string
}

function DropdownMenuItem({
  className,
  destructive = false,
  inset = false,
  leadingIcon,
  shortcut,
  asChild,
  children,
  onPointerMove,
  onPointerLeave,
  ...props
}: DropdownMenuItemProps) {
  const pointerHandlers = useSafeTriangleHandlers({ onPointerMove, onPointerLeave })
  const classes = cn(
    dropdownMenuItemClassName,
    destructive && dropdownMenuItemDestructiveClassName,
    inset && dropdownMenuInsetClassName,
    className
  )
  // With asChild the child (a link) is the item, so the icon and shortcut can't be added around it.
  if (asChild) {
    return (
      <DropdownMenuPrimitive.Item data-slot="dropdown-menu-item" data-destructive={destructive || undefined} asChild className={classes} {...props} {...pointerHandlers}>
        {children}
      </DropdownMenuPrimitive.Item>
    )
  }
  return (
    <DropdownMenuPrimitive.Item data-slot="dropdown-menu-item" data-destructive={destructive || undefined} className={classes} {...props} {...pointerHandlers}>
      {leadingIcon}
      {children}
      {shortcut && <DropdownMenuShortcut>{shortcut}</DropdownMenuShortcut>}
    </DropdownMenuPrimitive.Item>
  )
}

function DropdownMenuCheckboxItem({
  className,
  children,
  onPointerMove,
  onPointerLeave,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.CheckboxItem>) {
  const pointerHandlers = useSafeTriangleHandlers({ onPointerMove, onPointerLeave })
  return (
    <DropdownMenuPrimitive.CheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      className={cn(dropdownMenuItemClassName, dropdownMenuInsetClassName, className)}
      {...props}
      {...pointerHandlers}
    >
      <span className={dropdownMenuIndicatorClassName}>
        <DropdownMenuPrimitive.ItemIndicator>
          <IconCheck size={16} />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownMenuPrimitive.CheckboxItem>
  )
}

function DropdownMenuRadioGroup({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.RadioGroup>) {
  return <DropdownMenuPrimitive.RadioGroup data-slot="dropdown-menu-radio-group" {...props} />
}

function DropdownMenuRadioItem({
  className,
  children,
  onPointerMove,
  onPointerLeave,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.RadioItem>) {
  const pointerHandlers = useSafeTriangleHandlers({ onPointerMove, onPointerLeave })
  return (
    <DropdownMenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      className={cn(dropdownMenuItemClassName, dropdownMenuInsetClassName, className)}
      {...props}
      {...pointerHandlers}
    >
      <span className={dropdownMenuIndicatorClassName}>
        <DropdownMenuPrimitive.ItemIndicator>
          <span className={dropdownMenuRadioDotClassName} />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownMenuPrimitive.RadioItem>
  )
}

function DropdownMenuLabel({ className, inset = false, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Label> & { inset?: boolean }) {
  return (
    <DropdownMenuPrimitive.Label
      data-slot="dropdown-menu-label"
      className={cn(dropdownMenuLabelClassName, inset && dropdownMenuInsetClassName, className)}
      {...props}
    />
  )
}

function DropdownMenuSeparator({ className, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Separator>) {
  return (
    <DropdownMenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn(dropdownMenuSeparatorClassName, className)}
      {...props}
    />
  )
}

function DropdownMenuSub({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Sub>) {
  return <DropdownMenuPrimitive.Sub data-slot="dropdown-menu-sub" {...props} />
}

type DropdownMenuSubTriggerProps = React.ComponentProps<typeof DropdownMenuPrimitive.SubTrigger> & {
  /** Lines the label up with items that have an icon or a check. */
  inset?: boolean
  /** A decorative 16px icon before the label: <IconFolder size={16} />. */
  leadingIcon?: React.ReactNode
}

function DropdownMenuSubTrigger({
  className,
  inset = false,
  leadingIcon,
  children,
  onPointerMove,
  onPointerLeave,
  ...props
}: DropdownMenuSubTriggerProps) {
  const triangle = React.useContext(SafeTriangleContext)
  const pointerHandlers = useSafeTriangleHandlers({ onPointerMove, onPointerLeave })
  return (
    <DropdownMenuPrimitive.SubTrigger
      data-slot="dropdown-menu-sub-trigger"
      className={cn(dropdownMenuItemClassName, dropdownMenuSubTriggerClassName, inset && dropdownMenuInsetClassName, className)}
      {...props}
      onPointerMove={pointerHandlers.onPointerMove}
      onPointerLeave={(event) => {
        // Leaving toward the open submenu starts the safe triangle. It takes the place of the primitive's own grace
        // area, which ends after a fixed time even while the pointer is still on its way.
        const item = event.currentTarget
        const submenuId = item.getAttribute("aria-controls")
        const submenu = submenuId ? document.getElementById(submenuId) : null
        if (event.pointerType === "mouse" && triangle && submenu && item.getAttribute("data-state") === "open") {
          onPointerLeave?.(event)
          if (event.defaultPrevented) return
          triangle.start({ x: event.clientX, y: event.clientY }, submenu)
          event.preventDefault()
          return
        }
        pointerHandlers.onPointerLeave(event)
      }}
    >
      {leadingIcon}
      {children}
      <IconChevronRight data-slot="dropdown-menu-sub-icon" size={16} className="ms-auto rtl:rotate-180" aria-hidden="true" />
    </DropdownMenuPrimitive.SubTrigger>
  )
}

function DropdownMenuSubContent({
  className,
  sideOffset = DROPDOWN_MENU_SUB_SIDE_OFFSET,
  alignOffset = DROPDOWN_MENU_SUB_ALIGN_OFFSET,
  collisionPadding = DROPDOWN_MENU_COLLISION_PADDING,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.SubContent>) {
  const safeTriangle = useSafeTriangle()
  return (
    <DropdownMenuPrimitive.Portal>
      <SafeTriangleContext.Provider value={safeTriangle}>
        <DropdownMenuPrimitive.SubContent
          data-slot="dropdown-menu-sub-content"
          sideOffset={sideOffset}
          alignOffset={alignOffset}
          collisionPadding={collisionPadding}
          className={cn(dropdownMenuContentClassName, className)}
          {...props}
        />
      </SafeTriangleContext.Provider>
    </DropdownMenuPrimitive.Portal>
  )
}

export {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  SUBMENU_REST_DELAY,
  dropdownMenuContentClassName,
  dropdownMenuIndicatorClassName,
  dropdownMenuInsetClassName,
  dropdownMenuItemClassName,
  dropdownMenuItemDestructiveClassName,
  dropdownMenuLabelClassName,
  dropdownMenuRadioDotClassName,
  dropdownMenuSeparatorClassName,
  dropdownMenuShortcutClassName,
  dropdownMenuSubTriggerClassName,
  type DropdownMenuItemProps,
  type DropdownMenuSubTriggerProps,
}
