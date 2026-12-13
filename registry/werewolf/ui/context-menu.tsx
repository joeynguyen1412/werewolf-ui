"use client"

import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { createPortal } from "react-dom"

import {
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
  type DropdownMenuItemProps,
  type DropdownMenuSubTriggerProps,
} from "@/registry/werewolf/ui/dropdown-menu"
import { cn } from "@/registry/werewolf/lib/utils"
import { AgentMenuOwnerContext, labelledName, type AgentMenuOwner } from "@/registry/werewolf/lib/agent-control"

const contextMenuContentClassName = [
  "z-popover",
  "rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xs font-sans text-text-primary shadow-med",
  "outline-hidden transition-[scale,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:scale-95",
  "data-[state=closed]:animate-exit-scale",
  "data-[side=bottom]:origin-top data-[side=top]:origin-bottom data-[side=left]:origin-right data-[side=right]:origin-left",
].join(" ")
const contextMenuTriggerClassName = "outline-hidden focus-visible:focus-ring select-none"

type ContextMenuContextValue = {
  openAt: (x: number, y: number) => void
  setOpen: (open: boolean) => void
  open: boolean
  longPressDelay: number
  triggerRef: React.RefObject<HTMLElement | null>
  position: { x: number; y: number }
}

const ContextMenuContext = React.createContext<ContextMenuContextValue | null>(null)

function useContextMenu() {
  const context = React.useContext(ContextMenuContext)
  if (!context) throw new Error("ContextMenu parts must be used inside ContextMenu")
  return context
}

type ContextMenuProps = {
  children: React.ReactNode
  onOpenChange?: (open: boolean) => void
  modal?: boolean
  longPressDelay?: number
}

function ContextMenu({ children, onOpenChange, modal = true, longPressDelay = 500 }: ContextMenuProps) {
  const [open, setOpenState] = React.useState(false)
  const [position, setPosition] = React.useState({ x: 0, y: 0 })
  const triggerRef = React.useRef<HTMLElement>(null)

  const setOpen = React.useCallback((next: boolean) => {
    setOpenState(next)
    onOpenChange?.(next)
  }, [onOpenChange])

  const openAt = React.useCallback((x: number, y: number) => {
    setPosition({ x, y })
    setOpen(true)
  }, [setOpen])

  const context = React.useMemo(() => ({ openAt, setOpen, open, longPressDelay, triggerRef, position }), [openAt, setOpen, open, longPressDelay, position])

  // For an agent the menu stands for ContextMenuTrigger, named by its aria-label, and opens by a right click on it, so
  // the trigger's own handlers decide as they do for a person.
  const agentOwner = React.useMemo<AgentMenuOwner>(
    () => ({
      kind: "contextmenu",
      name: () => (triggerRef.current ? labelledName(triggerRef.current) : "") || "context menu",
      trigger: () => triggerRef.current,
      open: () => {
        const trigger = triggerRef.current
        if (!trigger) return
        const rect = trigger.getBoundingClientRect()
        trigger.dispatchEvent(
          new MouseEvent("contextmenu", {
            bubbles: true,
            cancelable: true,
            button: 2,
            clientX: rect.left + rect.width / 2,
            clientY: rect.top + rect.height / 2,
          })
        )
      },
    }),
    []
  )

  // The point the menu opens from lives in document.body, not beside the trigger, so the trigger can be any element,
  // a table row included: a span next to a <tr> is invalid inside <tbody>. It mounts after hydration, so the server
  // and the first client render agree, and nothing can open the menu before then anyway.
  const [client, setClient] = React.useState(false)
  React.useLayoutEffect(() => setClient(true), [])

  return (
    <ContextMenuContext.Provider value={context}>
      <DropdownMenu modal={modal} open={open} onOpenChange={setOpen}>
        <AgentMenuOwnerContext.Provider value={agentOwner}>
          {client &&
            createPortal(
              <DropdownMenuTrigger asChild data-slot="context-menu-anchor" tabIndex={-1} aria-hidden="true">
                <span
                  aria-hidden="true"
                  style={{
                    position: "fixed",
                    left: position.x,
                    top: position.y,
                    width: 1,
                    height: 1,
                    opacity: 0,
                    pointerEvents: "none",
                  }}
                />
              </DropdownMenuTrigger>,
              document.body
            )}
        </AgentMenuOwnerContext.Provider>
        {children}
      </DropdownMenu>
    </ContextMenuContext.Provider>
  )
}

type ContextMenuTriggerProps = React.ComponentPropsWithoutRef<"div"> & {
  asChild?: boolean
  disabled?: boolean
}

const LONG_PRESS_MOVE_TOLERANCE = 8

function isInteractiveTarget(target: EventTarget | null): boolean {
  let element = target instanceof Element ? target : null
  while (element) {
    const tag = element.tagName.toLowerCase()
    if (tag === "a" || tag === "button" || tag === "input" || tag === "textarea" || tag === "select") return true
    if (element.hasAttribute("contenteditable") && element.getAttribute("contenteditable") !== "false") return true
    element = element.parentElement
  }
  return false
}

const ContextMenuTrigger = React.forwardRef<HTMLElement, ContextMenuTriggerProps>(function ContextMenuTrigger(
  {
    asChild = false,
    disabled = false,
    className,
    style,
    tabIndex,
    onContextMenu,
    onKeyDown,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    children,
    ...props
  },
  forwardedRef
) {
  const context = useContextMenu()
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const startRef = React.useRef<{ x: number; y: number } | null>(null)
  const suppressContextMenuUntil = React.useRef(0)

  // A table row may not carry aria-haspopup (ARIA allows it on a row only as aria-expanded), so a row trigger drops it
  // once it is in the DOM and keeps aria-expanded.
  const [onRow, setOnRow] = React.useState(false)

  const setTriggerRef = React.useCallback((node: HTMLElement | null) => {
    context.triggerRef.current = node
    if (node) setOnRow(node.tagName === "TR")
    if (typeof forwardedRef === "function") forwardedRef(node)
    else if (forwardedRef) forwardedRef.current = node
  }, [context.triggerRef, forwardedRef])

  const clearLongPress = React.useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = null
    startRef.current = null
  }, [])

  React.useEffect(() => clearLongPress, [clearLongPress])

  const Component = asChild ? Slot : "div"

  return (
    <Component
      {...props}
      ref={setTriggerRef}
      data-slot="context-menu-trigger"
      data-disabled={disabled || undefined}
      aria-disabled={disabled || undefined}
      aria-haspopup={disabled || onRow ? undefined : "menu"}
      aria-expanded={disabled ? undefined : context.open}
      tabIndex={disabled ? tabIndex : tabIndex ?? 0}
      className={cn(contextMenuTriggerClassName, className)}
      style={{ WebkitTouchCallout: "none", userSelect: "none", ...style }}
      onContextMenu={(event) => {
        onContextMenu?.(event)
        if (event.defaultPrevented || disabled) return
        if (Date.now() < suppressContextMenuUntil.current) {
          event.preventDefault()
          suppressContextMenuUntil.current = 0
          return
        }
        if (isInteractiveTarget(event.target)) return
        event.preventDefault()
        context.openAt(event.clientX, event.clientY)
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (event.defaultPrevented || disabled || isInteractiveTarget(event.target)) return
        if ((event.key === "F10" && event.shiftKey) || event.key === "ContextMenu") {
          event.preventDefault()
          const rect = event.currentTarget.getBoundingClientRect()
          context.openAt(rect.left, rect.bottom)
        }
      }}
      onPointerDown={(event) => {
        onPointerDown?.(event)
        clearLongPress()
        if (event.defaultPrevented || disabled || event.pointerType !== "touch" || isInteractiveTarget(event.target)) return
        const x = event.clientX
        const y = event.clientY
        startRef.current = { x, y }
        timerRef.current = setTimeout(() => {
          timerRef.current = null
          startRef.current = null
          suppressContextMenuUntil.current = Date.now() + 1200
          context.openAt(x, y)
        }, Math.max(0, context.longPressDelay))
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event)
        const start = startRef.current
        if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > LONG_PRESS_MOVE_TOLERANCE) clearLongPress()
      }}
      onPointerUp={(event) => {
        onPointerUp?.(event)
        clearLongPress()
      }}
      onPointerCancel={(event) => {
        onPointerCancel?.(event)
        clearLongPress()
      }}
    >
      {children}
    </Component>
  )
})

type ContextMenuContentProps = React.ComponentProps<typeof DropdownMenuContent>

function ContextMenuContent({ className, onCloseAutoFocus, ...props }: ContextMenuContentProps) {
  const context = useContextMenu()
  return (
    <DropdownMenuContent
      {...props}
      data-slot="context-menu-content"
      side="bottom"
      align="start"
      sideOffset={0}
      className={cn(contextMenuContentClassName, className)}
      onCloseAutoFocus={(event) => {
        onCloseAutoFocus?.(event)
        if (!event.defaultPrevented) context.triggerRef.current?.focus()
        event.preventDefault()
      }}
    />
  )
}

function ContextMenuItem(props: DropdownMenuItemProps) {
  return <DropdownMenuItem data-slot="context-menu-item" {...props} />
}

function ContextMenuCheckboxItem(props: React.ComponentProps<typeof DropdownMenuCheckboxItem>) {
  return <DropdownMenuCheckboxItem data-slot="context-menu-checkbox-item" {...props} />
}

function ContextMenuRadioItem(props: React.ComponentProps<typeof DropdownMenuRadioItem>) {
  return <DropdownMenuRadioItem data-slot="context-menu-radio-item" {...props} />
}

function ContextMenuRadioGroup(props: React.ComponentProps<typeof DropdownMenuRadioGroup>) {
  return <DropdownMenuRadioGroup data-slot="context-menu-radio-group" {...props} />
}

function ContextMenuGroup(props: React.ComponentProps<typeof DropdownMenuGroup>) {
  return <DropdownMenuGroup data-slot="context-menu-group" {...props} />
}

function ContextMenuLabel(props: React.ComponentProps<typeof DropdownMenuLabel>) {
  return <DropdownMenuLabel data-slot="context-menu-label" {...props} />
}

function ContextMenuSeparator(props: React.ComponentProps<typeof DropdownMenuSeparator>) {
  return <DropdownMenuSeparator data-slot="context-menu-separator" {...props} />
}

function ContextMenuShortcut(props: React.ComponentProps<typeof DropdownMenuShortcut>) {
  return <DropdownMenuShortcut data-slot="context-menu-shortcut" {...props} />
}

function ContextMenuPortal(props: React.ComponentProps<typeof DropdownMenuPortal>) {
  return <DropdownMenuPortal data-slot="context-menu-portal" {...props} />
}

function ContextMenuSub(props: React.ComponentProps<typeof DropdownMenuSub>) {
  return <DropdownMenuSub data-slot="context-menu-sub" {...props} />
}

// The same item, chevron and safe triangle as DropdownMenu's submenus.
function ContextMenuSubTrigger(props: DropdownMenuSubTriggerProps) {
  return <DropdownMenuSubTrigger data-slot="context-menu-sub-trigger" {...props} />
}

function ContextMenuSubContent(props: React.ComponentProps<typeof DropdownMenuSubContent>) {
  return <DropdownMenuSubContent data-slot="context-menu-sub-content" {...props} />
}

export {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuPortal,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
  contextMenuContentClassName,
  contextMenuTriggerClassName,
}
