"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { Slot } from "@radix-ui/react-slot"
import { IconCheck, IconChevronRight } from "@tabler/icons-react"

import { Kbd, kbdVariants } from "@/registry/werewolf/ui/kbd"

import { cn } from "@/registry/werewolf/lib/utils"
import { usePresence } from "@/registry/werewolf/lib/presence"
import { moveIndex, matchTypeahead } from "@/registry/werewolf/lib/behaviors"
import { useDismiss, useHideOthers, usePopup, useScrollLock } from "@/registry/werewolf/lib/behaviors-popup"
import { readDirection } from "@/registry/werewolf/lib/behaviors-state"
import { AgentMenuOwnerContext, menuControl, useAgentControl } from "@/registry/werewolf/lib/agent-control"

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

// What a Dialog, a Sheet and an AlertDialog put on the page.
const DIALOG = '[role="dialog"], [role="alertdialog"]'

// The modal menus that stop the page under them from taking the pointer, and what <body> held before the first one.
let pointerBlocks = 0
let pointerEventsBefore = ""
let pointerWatcher: MutationObserver | undefined

function blockPointer() {
  const body = document.body
  pointerWatcher?.disconnect()
  if (!pointerBlocks++) pointerEventsBefore = body.style.pointerEvents
  body.style.pointerEvents = "none"
  return () => {
    // A "none" from before is a Dialog's, which takes it back itself. Writing it here would outlast that Dialog.
    if (--pointerBlocks || pointerEventsBefore === "none") return
    body.style.pointerEvents = pointerEventsBefore
    // A Dialog that opened over the menu took the menu's "none" for the page's own, and writes it back when it closes:
    // once it is gone, or right away when it leaves in the same commit as the menu.
    const clear = () => {
      if (pointerBlocks || document.querySelector(DIALOG)) return
      if (body.style.pointerEvents === "none") body.style.pointerEvents = ""
      observer.disconnect()
    }
    const observer = (pointerWatcher = new MutationObserver(clear))
    // The Dialog writes the style as it starts to close, and is still on the page until its exit animation ends.
    observer.observe(body, { attributeFilter: ["style"] })
    observer.observe(document.documentElement, { childList: true, subtree: true })
    queueMicrotask(clear)
  }
}

// A finger's click comes after it lifts and lands on what is on top by then. So a modal menu closes at that click, with
// the page still blocked. A swipe or a long press may bring no click: then it closes once the browser cancels the
// pointer, or a moment after the finger lifts.
function closeAfterTouch(close: () => void) {
  const types = ["click", "pointerup", "pointercancel", "pointerdown", "keydown"]
  let timer: ReturnType<typeof setTimeout> | undefined
  const done = (event?: Event) => {
    if (event?.type === "pointerup") return void (timer = setTimeout(done, 400))
    clearTimeout(timer)
    for (const type of types) window.removeEventListener(type, done, true)
    // Another press or a key first: it finds the menu as it was.
    if (event?.type !== "pointerdown" && event?.type !== "keydown") close()
  }
  for (const type of types) window.addEventListener(type, done, true)
}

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


type Side = "top" | "right" | "bottom" | "left"
type Align = "start" | "center" | "end"
type Direction = "ltr" | "rtl"

type PlacementOptions = {
  side: Side
  align: Align
  sideOffset: number
  alignOffset: number
  collisionPadding: number
  avoidCollisions: boolean
}

type Placement = { x: number; y: number; side: Side; align: Align }

const OPPOSITE_SIDE: Record<Side, Side> = { top: "bottom", bottom: "top", left: "right", right: "left" }

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max))
}

// Puts the menu on its side of the anchor. When it doesn't fit there and the other side has more room, it flips; then
// it shifts along both axes to stay collisionPadding inside the viewport.
function placeMenu(anchor: DOMRect, width: number, height: number, options: PlacementOptions): Placement {
  const { align, sideOffset, alignOffset, collisionPadding: padding, avoidCollisions } = options
  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight
  const room: Record<Side, number> = {
    top: anchor.top - sideOffset - padding,
    bottom: viewportHeight - anchor.bottom - sideOffset - padding,
    left: anchor.left - sideOffset - padding,
    right: viewportWidth - anchor.right - sideOffset - padding,
  }
  const vertical = options.side === "top" || options.side === "bottom"
  const needed = vertical ? height : width
  let side = options.side
  if (avoidCollisions && room[side] < needed && room[OPPOSITE_SIDE[side]] > room[side]) side = OPPOSITE_SIDE[side]

  let x: number
  let y: number
  if (vertical) {
    y = side === "bottom" ? anchor.bottom + sideOffset : anchor.top - sideOffset - height
    if (align === "start") x = anchor.left + alignOffset
    else if (align === "end") x = anchor.right - width - alignOffset
    else x = anchor.left + (anchor.width - width) / 2
  } else {
    x = side === "right" ? anchor.right + sideOffset : anchor.left - sideOffset - width
    if (align === "start") y = anchor.top + alignOffset
    else if (align === "end") y = anchor.bottom - height - alignOffset
    else y = anchor.top + (anchor.height - height) / 2
  }
  if (avoidCollisions) {
    x = clamp(x, padding, viewportWidth - padding - width)
    y = clamp(y, padding, viewportHeight - padding - height)
  }
  return { x, y, side, align }
}

// Places the menu before paint, and again when the page scrolls, the window resizes or the menu changes size.
function usePlacement(
  menuRef: React.RefObject<HTMLElement | null>,
  anchorRef: React.RefObject<HTMLElement | null>,
  options: PlacementOptions,
  active: boolean
) {
  const [placement, setPlacement] = React.useState<Placement | null>(null)
  const latest = React.useRef(options)
  latest.current = options

  React.useLayoutEffect(() => {
    if (!active) return
    const update = () => {
      const menu = menuRef.current
      const anchor = anchorRef.current
      if (!menu || !anchor) return
      const next = placeMenu(anchor.getBoundingClientRect(), menu.offsetWidth, menu.offsetHeight, latest.current)
      setPlacement((current) =>
        current && current.x === next.x && current.y === next.y && current.side === next.side && current.align === next.align ? current : next
      )
    }
    update()
    let frame = 0
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }
    window.addEventListener("resize", schedule)
    window.addEventListener("scroll", schedule, true)
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(schedule) : null
    if (menuRef.current) observer?.observe(menuRef.current)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("resize", schedule)
      window.removeEventListener("scroll", schedule, true)
      observer?.disconnect()
    }
  }, [active, menuRef, anchorRef])

  return placement ?? { x: 0, y: 0, side: options.side, align: options.align }
}

// Portals render only after hydration: the server renders the trigger alone.
function useIsClient() {
  const [client, setClient] = React.useState(false)
  React.useLayoutEffect(() => setClient(true), [])
  return client
}

function mergeRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node)
      else if (ref) (ref as React.RefObject<T | null>).current = node
    }
  }
}

type FocusTarget = "first" | "last" | "menu" | null

type RootContextValue = {
  open: boolean
  setOpen: (open: boolean) => void
  close: () => void
  modal: boolean
  dir: Direction | undefined
  triggerId: string
  contentId: string
  triggerRef: React.RefObject<HTMLElement | null>
  triggerProps: ReturnType<ReturnType<typeof usePopup>["getTriggerProps"]>
  layerRef: React.RefObject<HTMLDivElement | null>
  layer: HTMLDivElement | null
  setLayer: (layer: HTMLDivElement | null) => void
  // Where focus goes when the menu opens: the first or last item after a key, the menu itself after a press.
  focusOnOpen: React.RefObject<FocusTarget>
  closeAutoFocus: React.RefObject<((event: Event) => void) | undefined>
  interactedOutside: React.RefObject<boolean>
}

const RootContext = React.createContext<RootContextValue | null>(null)

function useRootContext(part: string) {
  const context = React.useContext(RootContext)
  if (!context) throw new Error(`${part} must be used within DropdownMenu`)
  return context
}

type OpenSubmenu = { trigger: React.RefObject<HTMLElement | null>; close: () => void }

// One per menu surface. Moving focus to another item of the same menu closes the submenus that item doesn't own.
type MenuLevel = { submenus: Set<OpenSubmenu> }

const MenuLevelContext = React.createContext<MenuLevel | null>(null)

type SubContextValue = {
  open: boolean
  setOpen: (open: boolean) => void
  triggerId: string
  contentId: string
  triggerRef: React.RefObject<HTMLElement | null>
  triggerProps: ReturnType<ReturnType<typeof usePopup>["getTriggerProps"]>
  focusOnOpen: React.RefObject<FocusTarget>
}

const SubContext = React.createContext<SubContextValue | null>(null)

type MenuDivProps = Omit<React.ComponentProps<"div">, "dir">

type DropdownMenuProps = {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** While open, the rest of the page is hidden from assistive tech and cannot scroll, presses outside only close the menu, and Tab stays inside. Default true. */
  modal?: boolean
  dir?: Direction
  children?: React.ReactNode
}

// The open state goes through usePopup, so the menu is controlled or not in the same way as every other layer in the
// registry, and onOpenChange runs once per change. The menu handles Escape, outside presses and focus return itself
// (it has a layer of submenus and the outside and focus callbacks), so usePopup's own dismiss and focus return stay off.
const DROPDOWN_MENU_POPUP = { role: "menu", dismiss: { escape: false, outside: false }, restoreFocus: false } as const

function DropdownMenu({ open: openProp, defaultOpen, onOpenChange, modal = true, dir, children }: DropdownMenuProps) {
  const triggerId = React.useId()
  const contentId = `${triggerId}menu`
  const popup = usePopup({ open: openProp, defaultOpen, onOpenChange, id: contentId, ...DROPDOWN_MENU_POPUP })
  const triggerRef = React.useRef<HTMLElement | null>(null)
  const layerRef = React.useRef<HTMLDivElement | null>(null)
  const [layer, setLayerState] = React.useState<HTMLDivElement | null>(null)
  const focusOnOpen = React.useRef<FocusTarget>(null)
  const closeAutoFocus = React.useRef<((event: Event) => void) | undefined>(undefined)
  const interactedOutside = React.useRef(false)
  const { open, setOpen } = popup

  const setLayer = React.useCallback((node: HTMLDivElement | null) => {
    layerRef.current = node
    setLayerState(node)
  }, [])

  // Focus goes back to the trigger when the menu closes, unless onCloseAutoFocus prevents it or a non-modal menu
  // closed because the user went on to something else outside it.
  const wasOpen = React.useRef(open)
  React.useEffect(() => {
    if (wasOpen.current === open) return
    wasOpen.current = open
    if (open) {
      interactedOutside.current = false
      return
    }
    const event = new Event("dropdownmenuclosefocus", { cancelable: true })
    closeAutoFocus.current?.(event)
    if (!event.defaultPrevented && !interactedOutside.current) triggerRef.current?.focus()
    interactedOutside.current = false
  }, [open])

  // A modal menu takes the pointer: the page under it ignores presses, which land on the root and close the menu.
  // Scroll lock and hiding the rest of the page from assistive tech live in useScrollLock and useHideOthers (the
  // latter runs in the content, once the portal is in the tree).
  React.useEffect(() => {
    if (open && modal) return blockPointer()
  }, [open, modal])

  useScrollLock(open && modal)

  const { onClick: _toggle, ...triggerProps } = popup.getTriggerProps()

  const value: RootContextValue = {
    open,
    setOpen,
    close: () => setOpen(false),
    modal,
    dir,
    triggerId,
    contentId,
    triggerRef,
    triggerProps: triggerProps as RootContextValue["triggerProps"],
    layerRef,
    layer,
    setLayer,
    focusOnOpen,
    closeAutoFocus,
    interactedOutside,
  }
  return <RootContext.Provider value={value}>{children}</RootContext.Provider>
}

type DropdownMenuTriggerProps = React.ComponentProps<"button"> & { asChild?: boolean }

// Opens on press (not on click, so the menu is already there when the button is released), on Enter or Space, and on
// ArrowDown or ArrowUp, which also move focus to the first or last item.
function DropdownMenuTrigger({ asChild = false, disabled, onPointerDown, onKeyDown, ref, ...props }: DropdownMenuTriggerProps) {
  const root = useRootContext("DropdownMenuTrigger")
  const { ref: popupRef, onClick: _toggle, ...popupProps } = root.triggerProps
  const Comp = asChild ? Slot : "button"
  useAgentMenu(root)

  const openWith = (focus: FocusTarget) => {
    root.focusOnOpen.current = focus
    root.setOpen(true)
  }

  return (
    <Comp
      type={asChild ? undefined : "button"}
      id={root.triggerId}
      {...popupProps}
      aria-controls={root.open ? root.contentId : undefined}
      data-slot="dropdown-menu-trigger"
      data-disabled={disabled ? "" : undefined}
      disabled={asChild ? undefined : disabled}
      {...props}
      ref={mergeRefs(root.triggerRef, popupRef, ref)}
      onPointerDown={(event: React.PointerEvent<HTMLButtonElement>) => {
        onPointerDown?.(event)
        if (event.defaultPrevented || disabled || event.button !== 0 || event.ctrlKey) return
        if (root.open) {
          root.close()
          return
        }
        openWith("menu")
        // Keeps focus off the trigger, so the menu takes it.
        event.preventDefault()
      }}
      onKeyDown={(event: React.KeyboardEvent<HTMLButtonElement>) => {
        onKeyDown?.(event)
        if (event.defaultPrevented || disabled) return
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          if (root.open) root.close()
          else openWith("first")
        } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault()
          openWith(event.key === "ArrowDown" ? "first" : "last")
        }
      }}
    />
  )
}

// The menu registers by its trigger while closed and by its open surface while open; a menu owner (ContextMenu)
// supplies the kind, the name, the closed element and the way to open.
function useAgentMenu(root: RootContextValue) {
  const owner = React.useContext(AgentMenuOwnerContext)
  useAgentControl(
    menuControl({
      open: root.open,
      surface: () => (root.open ? document.getElementById(root.contentId) : null),
      trigger: () => root.triggerRef.current,
      owner,
    })
  )
}

function DropdownMenuPortal({ children, container }: { children?: React.ReactNode; container?: Element | null; forceMount?: true }) {
  const client = useIsClient()
  if (!client) return null
  return createPortal(children, container ?? document.body)
}

const MENU_ITEM_ROLES = ["menuitem", "menuitemcheckbox", "menuitemradio"]

// The enabled items of one menu, in order, without the items of its submenus.
function itemsOf(menu: HTMLElement) {
  return Array.from(menu.querySelectorAll<HTMLElement>("[role]")).filter(
    (element) =>
      MENU_ITEM_ROLES.includes(element.getAttribute("role") ?? "") &&
      !element.hasAttribute("data-disabled") &&
      element.closest('[role="menu"]') === menu
  )
}

function labelOf(item: HTMLElement) {
  return (item.getAttribute("data-text-value") ?? item.textContent ?? "").trim()
}

type MenuSurfaceProps = MenuDivProps & {
  menuRef: React.RefObject<HTMLDivElement | null>
  anchorRef: React.RefObject<HTMLElement | null>
  open: boolean
  /** Still mounted after closing, while the exit animation plays. */
  present: boolean
  placement: PlacementOptions
  loop: boolean
  focusOnOpen: React.RefObject<FocusTarget>
  /** Where focus goes on open when no key opened the menu: the root menu takes it, a hovered submenu leaves it. */
  defaultFocus: FocusTarget
  onOpenAutoFocus?: (event: Event) => void
  /** For a submenu's ArrowLeft, or ArrowRight in right-to-left text. */
  onCloseKey?: () => void
  closeKey?: string
  layer: HTMLDivElement
}

// A menu surface, the root menu or a submenu: positioned, with arrow keys, Home and End, typeahead, and focus on open.
function MenuSurface({
  menuRef,
  anchorRef,
  open,
  present,
  placement: placementOptions,
  loop,
  focusOnOpen,
  defaultFocus,
  onOpenAutoFocus,
  onCloseKey,
  closeKey,
  layer,
  className,
  style,
  onKeyDown,
  onFocus,
  ref,
  children,
  ...props
}: MenuSurfaceProps) {
  const root = useRootContext("DropdownMenuContent")
  const placement = usePlacement(menuRef, anchorRef, placementOptions, open)
  const triangle = useSafeTriangle()
  const level = React.useRef<MenuLevel>({ submenus: new Set() }).current
  const typeahead = React.useRef({ buffer: "", at: 0 })

  React.useEffect(() => {
    if (!open || !present) return
    const menu = menuRef.current
    if (!menu) return
    const target = focusOnOpen.current ?? defaultFocus
    focusOnOpen.current = null
    const event = new Event("dropdownmenuopenfocus", { cancelable: true })
    onOpenAutoFocus?.(event)
    if (event.defaultPrevented) return
    const items = itemsOf(menu)
    if (target === "first") (items[0] ?? menu).focus()
    else if (target === "last") (items.at(-1) ?? menu).focus()
    else if (target === "menu") menu.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, present])

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    const menu = event.currentTarget
    const target = event.target as HTMLElement
    if (target.closest('[role="menu"]') !== menu) return
    if (event.key === "Tab") {
      if (root.modal) {
        event.preventDefault()
      } else {
        // The menu is at the end of the page. From a trigger in a Dialog, Tab goes on from that trigger.
        const trigger = root.triggerRef.current
        if (trigger?.closest(DIALOG)) trigger.focus()
        root.interactedOutside.current = true
        root.close()
      }
      return
    }
    if (closeKey && event.key === closeKey) {
      event.preventDefault()
      onCloseKey?.()
      return
    }
    const items = itemsOf(menu)
    const current = items.findIndex((item) => item === target || item.contains(target))
    const key = event.key === "PageUp" ? "Home" : event.key === "PageDown" ? "End" : event.key
    const next = moveIndex(current, items.length, key, { orientation: "vertical", loop })
    if (next !== null) {
      event.preventDefault()
      items[next]?.focus()
      return
    }
    if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return
    const now = Date.now()
    if (now - typeahead.current.at > 500) typeahead.current.buffer = ""
    if (event.key === " " && typeahead.current.buffer === "") return
    typeahead.current = { buffer: typeahead.current.buffer + event.key, at: now }
    const match = matchTypeahead(typeahead.current.buffer, current, items.length, (index) => labelOf(items[index]))
    if (match === null) return
    event.preventDefault()
    items[match]?.focus()
  }

  return createPortal(
    <MenuLevelContext.Provider value={level}>
      <SafeTriangleContext.Provider value={triangle}>
        <div
          role="menu"
          tabIndex={-1}
          aria-orientation="vertical"
          data-state={open ? "open" : "closed"}
          data-side={placement.side}
          data-align={placement.align}
          dir={root.dir}
          hidden={!open && !present ? true : undefined}
          className={className}
          {...props}
          ref={mergeRefs(menuRef, ref)}
          style={{ position: "fixed", left: placement.x, top: placement.y, ...style }}
          onKeyDown={handleKeyDown}
          onFocus={(event) => {
            onFocus?.(event)
            if ((event.target as HTMLElement).closest('[role="menu"]') !== event.currentTarget) return
            for (const submenu of level.submenus) if (submenu.trigger.current !== event.target) submenu.close()
          }}
        >
          {children}
        </div>
      </SafeTriangleContext.Provider>
    </MenuLevelContext.Provider>,
    layer
  )
}

type OutsideEvent = CustomEvent<{ originalEvent: Event }>

type DropdownMenuContentProps = MenuDivProps & {
  side?: Side
  align?: Align
  sideOffset?: number
  alignOffset?: number
  collisionPadding?: number
  avoidCollisions?: boolean
  /** Arrow keys wrap from the last item to the first. Default false. */
  loop?: boolean
  forceMount?: true
  onOpenAutoFocus?: (event: Event) => void
  onCloseAutoFocus?: (event: Event) => void
  onEscapeKeyDown?: (event: KeyboardEvent) => void
  onPointerDownOutside?: (event: OutsideEvent) => void
  onFocusOutside?: (event: OutsideEvent) => void
  onInteractOutside?: (event: OutsideEvent) => void
}

function outsideEvent(originalEvent: Event): OutsideEvent {
  return new CustomEvent("dropdownmenuoutside", { cancelable: true, detail: { originalEvent } })
}

// The portal root and the hide effect share this node, so the ref is set before the layout effect hides siblings.
function HideOutside({
  enabled,
  onLayer,
}: {
  enabled: boolean
  onLayer: (node: HTMLDivElement | null) => void
}) {
  const ref = React.useRef<HTMLDivElement | null>(null)
  useHideOthers({ enabled, inside: [ref] })
  return (
    <div
      ref={(node) => {
        ref.current = node
        onLayer(node)
      }}
      data-slot="dropdown-menu-layer"
      className="contents pointer-events-auto"
    />
  )
}

function DropdownMenuContent({
  className,
  side = "bottom",
  align = "start",
  sideOffset = DROPDOWN_MENU_SIDE_OFFSET,
  alignOffset = 0,
  collisionPadding = DROPDOWN_MENU_COLLISION_PADDING,
  avoidCollisions = true,
  loop = false,
  forceMount,
  onOpenAutoFocus,
  onCloseAutoFocus,
  onEscapeKeyDown,
  onPointerDownOutside,
  onFocusOutside,
  onInteractOutside,
  ...props
}: DropdownMenuContentProps) {
  const root = useRootContext("DropdownMenuContent")
  const client = useIsClient()
  const { open, close, interactedOutside, triggerRef, layerRef } = root
  const menuRef = React.useRef<HTMLDivElement | null>(null)
  const present = usePresence(open, menuRef)

  React.useEffect(() => {
    root.closeAutoFocus.current = onCloseAutoFocus
  })

  const closeOnEscape = () => {
    const escape = new KeyboardEvent("keydown", { key: "Escape", cancelable: true })
    onEscapeKeyDown?.(escape)
    if (!escape.defaultPrevented) close()
  }

  const closeOnPress = (event: Event) => {
    const outside = outsideEvent(event)
    onPointerDownOutside?.(outside)
    onInteractOutside?.(outside)
    if (outside.defaultPrevented) return
    const pointer = event as PointerEvent
    const rightClick = pointer.button === 2 || (pointer.button === 0 && pointer.ctrlKey)
    if (!root.modal || rightClick) interactedOutside.current = true
    if (root.modal && pointer.pointerType === "touch") return closeAfterTouch(close)
    // No mousedown follows, which would move focus off the trigger the menu gives it back to.
    if (root.modal) event.preventDefault()
    close()
  }

  useDismiss({
    enabled: open,
    inside: [triggerRef, layerRef],
    onDismiss: (reason, event) => (reason === "escape" ? closeOnEscape() : closeOnPress(event)),
  })

  // A modal menu makes a Dialog under it inert, so a press on that Dialog lands on the page and the Dialog closes too.
  // While one is open, the menu takes a press outside itself before the Dialog hears it. A Dialog that opened after the
  // menu keeps its presses.
  React.useEffect(() => {
    if (!open || !root.modal) return
    const take = (event: PointerEvent) => {
      const layer = layerRef.current
      const target = event.target as Element
      if (!layer || layer.contains(target) || triggerRef.current?.contains(target) || !document.querySelector(DIALOG)) return
      const around = target.closest?.(DIALOG)
      if (around && !(around.compareDocumentPosition(layer) & Node.DOCUMENT_POSITION_FOLLOWING)) return
      event.stopPropagation()
      // As in closeOnPress, and for a finger too, or one the app keeps the menu open against.
      event.preventDefault()
      closeOnPress(event)
    }
    window.addEventListener("pointerdown", take, true)
    return () => window.removeEventListener("pointerdown", take, true)
  })

  // A Dialog keeps focus inside itself, and a non-modal menu is drawn outside it. So focus going into the menu, or
  // moving in it, stops before the Dialog's listeners on the document. A layout effect, so that it listens before the
  // menu takes focus.
  React.useLayoutEffect(() => {
    const layer = root.layer
    if (!open || root.modal || !layer || !document.querySelector(DIALOG)) return
    const keep = (event: FocusEvent) => {
      if (layer.contains(event.target as Node) || layer.contains(event.relatedTarget as Node)) event.stopPropagation()
    }
    document.body.addEventListener("focusin", keep)
    document.body.addEventListener("focusout", keep)
    return () => {
      document.body.removeEventListener("focusin", keep)
      document.body.removeEventListener("focusout", keep)
    }
  }, [open, root.modal, root.layer])

  // A Dialog around the menu hears Escape on the document before useDismiss does, and closes unless the key is already
  // taken. So while a Dialog is open, the menu takes Escape one step earlier. It leaves the key to a Dialog that opened
  // after the menu, which holds the focus and comes later in the page, and to an open Tooltip, which can sit on an item.
  React.useEffect(() => {
    if (!open) return
    const take = (event: KeyboardEvent) => {
      const layer = layerRef.current
      if (event.key !== "Escape" || event.defaultPrevented || !layer) return
      if (!document.querySelector(DIALOG) || document.querySelector('[role="tooltip"]')) return
      const around = (event.target as Element).closest?.(DIALOG)
      if (around && !(around.compareDocumentPosition(layer) & Node.DOCUMENT_POSITION_FOLLOWING)) return
      event.preventDefault()
      closeOnEscape()
    }
    window.addEventListener("keydown", take, true)
    return () => window.removeEventListener("keydown", take, true)
  })

  // A non-modal menu closes when focus moves on to something outside it.
  React.useEffect(() => {
    if (!open || root.modal) return
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target
      if (!(target instanceof Node)) return
      if (layerRef.current?.contains(target) || triggerRef.current?.contains(target)) return
      const outside = outsideEvent(event)
      onFocusOutside?.(outside)
      onInteractOutside?.(outside)
      if (outside.defaultPrevented) return
      interactedOutside.current = true
      close()
    }
    document.addEventListener("focusin", onFocusIn)
    return () => document.removeEventListener("focusin", onFocusIn)
  })

  if (!client || !(present || forceMount)) return null
  return (
    <>
      {createPortal(<HideOutside enabled={open && root.modal} onLayer={root.setLayer} />, document.body)}
      {root.layer && (
        <MenuSurface
          data-slot="dropdown-menu-content"
          id={root.contentId}
          aria-labelledby={root.triggerId}
          {...props}
          className={cn(dropdownMenuContentClassName, className)}
          menuRef={menuRef}
          anchorRef={triggerRef}
          open={open}
          present={present}
          placement={{ side, align, sideOffset, alignOffset, collisionPadding, avoidCollisions }}
          loop={loop}
          focusOnOpen={root.focusOnOpen}
          defaultFocus="menu"
          onOpenAutoFocus={onOpenAutoFocus}
          layer={root.layer}
        />
      )}
    </>
  )
}

function DropdownMenuGroup(props: React.ComponentProps<"div">) {
  return <div role="group" data-slot="dropdown-menu-group" {...props} />
}

function DropdownMenuShortcut({ className, children, ...props }: React.ComponentProps<"span">) {
  return (
    <span data-slot="dropdown-menu-shortcut" className={cn("ms-auto ps-lg", className)} {...props}>
      <Kbd size="sm">{children}</Kbd>
    </span>
  )
}

type ItemPointerOptions = {
  disabled: boolean
  onPointerMove?: React.PointerEventHandler<HTMLDivElement>
  onPointerLeave?: React.PointerEventHandler<HTMLDivElement>
  onFocus?: React.FocusEventHandler<HTMLDivElement>
  onBlur?: React.FocusEventHandler<HTMLDivElement>
}

// Highlight for every item: it follows focus, the pointer moves focus onto the item under it and back to the menu when
// it leaves. While the safe triangle covers the pointer, the item neither highlights on a move nor clears the
// highlight on leave.
function useItemPointer({ disabled, onPointerMove, onPointerLeave, onFocus, onBlur }: ItemPointerOptions) {
  const triangle = React.useContext(SafeTriangleContext)
  const [highlighted, setHighlighted] = React.useState(false)
  const guard = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!event.defaultPrevented && event.pointerType === "mouse" && triangle?.covers(event.clientX, event.clientY)) event.preventDefault()
  }
  return {
    highlighted,
    onFocus: (event: React.FocusEvent<HTMLDivElement>) => {
      onFocus?.(event)
      if (event.target === event.currentTarget) setHighlighted(true)
    },
    onBlur: (event: React.FocusEvent<HTMLDivElement>) => {
      onBlur?.(event)
      if (event.target === event.currentTarget) setHighlighted(false)
    },
    onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => {
      onPointerMove?.(event)
      guard(event)
      if (event.defaultPrevented || disabled || event.pointerType !== "mouse") return
      if (document.activeElement !== event.currentTarget) event.currentTarget.focus()
    },
    onPointerLeave: (event: React.PointerEvent<HTMLDivElement>) => {
      onPointerLeave?.(event)
      guard(event)
      if (event.defaultPrevented || event.pointerType !== "mouse") return
      if (document.activeElement === event.currentTarget) event.currentTarget.closest<HTMLElement>('[role="menu"]')?.focus()
    },
  }
}

type MenuItemBaseProps = Omit<React.ComponentProps<"div">, "onSelect"> & {
  asChild?: boolean
  disabled?: boolean
  /** The text typeahead matches, when the item's text content is not it. */
  textValue?: string
  /** event.preventDefault() keeps the menu open. */
  onSelect?: (event: Event) => void
}

function MenuItemBase({
  role = "menuitem",
  asChild = false,
  disabled = false,
  textValue,
  onSelect,
  onChoose,
  onClick,
  onKeyDown,
  onPointerMove,
  onPointerLeave,
  onFocus,
  onBlur,
  ...props
}: MenuItemBaseProps & { onChoose?: () => void }) {
  const root = useRootContext("DropdownMenuItem")
  const pointer = useItemPointer({ disabled, onPointerMove, onPointerLeave, onFocus, onBlur })
  const Comp = asChild ? Slot : "div"
  return (
    <Comp
      role={role}
      tabIndex={-1}
      aria-disabled={disabled || undefined}
      data-disabled={disabled ? "" : undefined}
      data-highlighted={pointer.highlighted ? "" : undefined}
      data-text-value={textValue}
      {...props}
      onFocus={pointer.onFocus}
      onBlur={pointer.onBlur}
      onPointerMove={pointer.onPointerMove}
      onPointerLeave={pointer.onPointerLeave}
      onClick={(event: React.MouseEvent<HTMLDivElement>) => {
        onClick?.(event)
        if (disabled) {
          event.preventDefault()
          return
        }
        if (event.defaultPrevented) return
        const select = new CustomEvent("dropdownmenuselect", { bubbles: true, cancelable: true })
        onSelect?.(select)
        onChoose?.()
        if (!select.defaultPrevented) root.close()
      }}
      onKeyDown={(event: React.KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(event)
        if (event.defaultPrevented || disabled) return
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          event.currentTarget.click()
        }
      }}
    />
  )
}

type DropdownMenuItemProps = MenuItemBaseProps & {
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
  ...props
}: DropdownMenuItemProps) {
  const classes = cn(
    dropdownMenuItemClassName,
    destructive && dropdownMenuItemDestructiveClassName,
    inset && dropdownMenuInsetClassName,
    className
  )
  // With asChild the child (a link) is the item, so the icon and shortcut can't be added around it.
  if (asChild) {
    return (
      <MenuItemBase data-slot="dropdown-menu-item" data-destructive={destructive || undefined} asChild className={classes} {...props}>
        {children}
      </MenuItemBase>
    )
  }
  return (
    <MenuItemBase data-slot="dropdown-menu-item" data-destructive={destructive || undefined} className={classes} {...props}>
      {leadingIcon}
      {children}
      {shortcut && <DropdownMenuShortcut>{shortcut}</DropdownMenuShortcut>}
    </MenuItemBase>
  )
}

type CheckedState = boolean | "indeterminate"

function checkedStateOf(checked: CheckedState) {
  if (checked === "indeterminate") return "indeterminate"
  return checked ? "checked" : "unchecked"
}

type DropdownMenuCheckboxItemProps = Omit<MenuItemBaseProps, "asChild"> & {
  checked?: CheckedState
  onCheckedChange?: (checked: boolean) => void
}

function DropdownMenuCheckboxItem({
  className,
  children,
  checked = false,
  onCheckedChange,
  ...props
}: DropdownMenuCheckboxItemProps) {
  return (
    <MenuItemBase
      role="menuitemcheckbox"
      aria-checked={checked === "indeterminate" ? "mixed" : checked}
      data-state={checkedStateOf(checked)}
      data-slot="dropdown-menu-checkbox-item"
      className={cn(dropdownMenuItemClassName, dropdownMenuInsetClassName, className)}
      {...props}
      onChoose={() => onCheckedChange?.(checked === "indeterminate" ? true : !checked)}
    >
      <span className={dropdownMenuIndicatorClassName}>{checked !== false && <IconCheck size={16} />}</span>
      {children}
    </MenuItemBase>
  )
}

type RadioGroupContextValue = { value: string | undefined; onValueChange?: (value: string) => void }

const RadioGroupContext = React.createContext<RadioGroupContextValue>({ value: undefined })

type DropdownMenuRadioGroupProps = React.ComponentProps<"div"> & {
  value?: string
  onValueChange?: (value: string) => void
}

function DropdownMenuRadioGroup({ value, onValueChange, ...props }: DropdownMenuRadioGroupProps) {
  return (
    <RadioGroupContext.Provider value={{ value, onValueChange }}>
      <div role="group" data-slot="dropdown-menu-radio-group" {...props} />
    </RadioGroupContext.Provider>
  )
}

type DropdownMenuRadioItemProps = Omit<MenuItemBaseProps, "asChild"> & { value: string }

function DropdownMenuRadioItem({ className, children, value, ...props }: DropdownMenuRadioItemProps) {
  const group = React.useContext(RadioGroupContext)
  const checked = group.value === value
  return (
    <MenuItemBase
      role="menuitemradio"
      aria-checked={checked}
      data-state={checkedStateOf(checked)}
      data-slot="dropdown-menu-radio-item"
      className={cn(dropdownMenuItemClassName, dropdownMenuInsetClassName, className)}
      {...props}
      onChoose={() => group.onValueChange?.(value)}
    >
      <span className={dropdownMenuIndicatorClassName}>{checked && <span className={dropdownMenuRadioDotClassName} />}</span>
      {children}
    </MenuItemBase>
  )
}

function DropdownMenuLabel({
  className,
  inset = false,
  asChild = false,
  ...props
}: React.ComponentProps<"div"> & { inset?: boolean; asChild?: boolean }) {
  const Comp = asChild ? Slot : "div"
  return (
    <Comp
      data-slot="dropdown-menu-label"
      className={cn(dropdownMenuLabelClassName, inset && dropdownMenuInsetClassName, className)}
      {...props}
    />
  )
}

function DropdownMenuSeparator({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      role="separator"
      aria-orientation="horizontal"
      data-slot="dropdown-menu-separator"
      className={cn(dropdownMenuSeparatorClassName, className)}
      {...props}
    />
  )
}

type DropdownMenuSubProps = {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  children?: React.ReactNode
}

function DropdownMenuSub({ open: openProp, defaultOpen, onOpenChange, children }: DropdownMenuSubProps) {
  const triggerId = React.useId()
  const contentId = `${triggerId}menu`
  const popup = usePopup({ open: openProp, defaultOpen, onOpenChange, id: contentId, ...DROPDOWN_MENU_POPUP })
  const level = React.useContext(MenuLevelContext)
  const triggerRef = React.useRef<HTMLElement | null>(null)
  const focusOnOpen = React.useRef<FocusTarget>(null)
  const { open, setOpen } = popup

  React.useEffect(() => {
    if (!open || !level) return
    const entry: OpenSubmenu = { trigger: triggerRef, close: () => setOpen(false) }
    level.submenus.add(entry)
    return () => {
      level.submenus.delete(entry)
    }
  }, [open, level, setOpen])

  const { onClick: _toggle, ...triggerProps } = popup.getTriggerProps()
  const value: SubContextValue = {
    open,
    setOpen,
    triggerId,
    contentId,
    triggerRef,
    triggerProps: triggerProps as SubContextValue["triggerProps"],
    focusOnOpen,
  }
  return <SubContext.Provider value={value}>{children}</SubContext.Provider>
}

function useSubContext(part: string) {
  const context = React.useContext(SubContext)
  if (!context) throw new Error(`${part} must be used within DropdownMenuSub`)
  return context
}

function directionOf(root: RootContextValue) {
  return root.dir ?? readDirection(root.triggerRef.current)
}

type DropdownMenuSubTriggerProps = Omit<React.ComponentProps<"div">, "onSelect"> & {
  disabled?: boolean
  textValue?: string
  /** Lines the label up with items that have an icon or a check. */
  inset?: boolean
  /** A decorative 16px icon before the label: <IconFolder size={16} />. */
  leadingIcon?: React.ReactNode
}

function DropdownMenuSubTrigger({
  className,
  inset = false,
  leadingIcon,
  disabled = false,
  textValue,
  children,
  onClick,
  onKeyDown,
  onPointerMove,
  onPointerLeave,
  onFocus,
  onBlur,
  ref,
  ...props
}: DropdownMenuSubTriggerProps) {
  const root = useRootContext("DropdownMenuSubTrigger")
  const sub = useSubContext("DropdownMenuSubTrigger")
  const triangle = React.useContext(SafeTriangleContext)
  const pointer = useItemPointer({ disabled, onPointerMove, onPointerLeave, onFocus, onBlur })
  const { ref: popupRef, onClick: _toggle, ...popupProps } = sub.triggerProps

  const openWith = (focus: FocusTarget) => {
    sub.focusOnOpen.current = focus
    if (!sub.open) sub.setOpen(true)
  }

  return (
    <div
      role="menuitem"
      tabIndex={-1}
      id={sub.triggerId}
      {...popupProps}
      aria-controls={sub.open ? sub.contentId : undefined}
      aria-disabled={disabled || undefined}
      data-disabled={disabled ? "" : undefined}
      data-highlighted={pointer.highlighted ? "" : undefined}
      data-text-value={textValue}
      data-slot="dropdown-menu-sub-trigger"
      className={cn(dropdownMenuItemClassName, dropdownMenuSubTriggerClassName, inset && dropdownMenuInsetClassName, className)}
      {...props}
      ref={mergeRefs(sub.triggerRef, popupRef, ref)}
      onFocus={pointer.onFocus}
      onBlur={pointer.onBlur}
      onClick={(event) => {
        onClick?.(event)
        if (disabled || event.defaultPrevented) return
        event.currentTarget.focus()
        openWith(null)
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (disabled || event.defaultPrevented) return
        const openKey = directionOf(root) === "rtl" ? "ArrowLeft" : "ArrowRight"
        if (event.key === "Enter" || event.key === " " || event.key === openKey) {
          event.preventDefault()
          if (sub.open) {
            const submenu = document.getElementById(sub.contentId)
            if (submenu) (itemsOf(submenu)[0] ?? submenu).focus()
          } else {
            openWith("first")
          }
        }
      }}
      onPointerMove={(event) => {
        pointer.onPointerMove(event)
        if (event.defaultPrevented || disabled || event.pointerType !== "mouse") return
        openWith(null)
      }}
      onPointerLeave={(event) => {
        // Leaving toward the open submenu starts the safe triangle, so the submenu stays open while the pointer
        // crosses the items below on its way there.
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
        pointer.onPointerLeave(event)
      }}
    >
      {leadingIcon}
      {children}
      <IconChevronRight data-slot="dropdown-menu-sub-icon" size={16} className="ms-auto rtl:rotate-180" aria-hidden="true" />
    </div>
  )
}

type DropdownMenuSubContentProps = MenuDivProps & {
  sideOffset?: number
  alignOffset?: number
  collisionPadding?: number
  avoidCollisions?: boolean
  loop?: boolean
  forceMount?: true
}

function DropdownMenuSubContent({
  className,
  sideOffset = DROPDOWN_MENU_SUB_SIDE_OFFSET,
  alignOffset = DROPDOWN_MENU_SUB_ALIGN_OFFSET,
  collisionPadding = DROPDOWN_MENU_COLLISION_PADDING,
  avoidCollisions = true,
  loop = false,
  forceMount,
  ...props
}: DropdownMenuSubContentProps) {
  const root = useRootContext("DropdownMenuSubContent")
  const sub = useSubContext("DropdownMenuSubContent")
  const menuRef = React.useRef<HTMLDivElement | null>(null)
  const present = usePresence(sub.open, menuRef)
  if (!root.layer || !(present || forceMount)) return null
  const rtl = directionOf(root) === "rtl"
  return (
    <MenuSurface
      data-slot="dropdown-menu-sub-content"
      id={sub.contentId}
      aria-labelledby={sub.triggerId}
      {...props}
      className={cn(dropdownMenuContentClassName, className)}
      menuRef={menuRef}
      anchorRef={sub.triggerRef}
      open={sub.open}
      present={present}
      placement={{ side: rtl ? "left" : "right", align: "start", sideOffset, alignOffset, collisionPadding, avoidCollisions }}
      loop={loop}
      focusOnOpen={sub.focusOnOpen}
      defaultFocus={null}
      closeKey={rtl ? "ArrowRight" : "ArrowLeft"}
      onCloseKey={() => {
        sub.setOpen(false)
        sub.triggerRef.current?.focus()
      }}
      layer={root.layer}
    />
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
