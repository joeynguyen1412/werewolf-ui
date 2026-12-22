<script lang="ts">
  import { getContext, onDestroy } from "svelte"
  import { createAttachmentKey } from "svelte/attachments"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { contextMenuKey, contextMenuTriggerClassName, type ContextMenuContext, type ContextMenuTriggerProps } from "."

  let { disabled = false, class: className, style, tabindex, child, children, ...rest }: ContextMenuTriggerProps = $props()
  const context = getContext<ContextMenuContext>(contextMenuKey)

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

  // A table row may not carry aria-haspopup (ARIA allows it on a row only as aria-expanded), so a row trigger drops it
  // once it is in the DOM and keeps aria-expanded.
  let onRow = $state(false)

  let timer: ReturnType<typeof setTimeout> | undefined
  let start: { x: number; y: number } | undefined
  let suppressContextMenuUntil = 0

  function clearLongPress() {
    clearTimeout(timer)
    timer = undefined
    start = undefined
  }
  onDestroy(clearLongPress)

  function oncontextmenu(event: MouseEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    rest.oncontextmenu?.(event)
    if (event.defaultPrevented || disabled) return
    if (Date.now() < suppressContextMenuUntil) {
      event.preventDefault()
      suppressContextMenuUntil = 0
      return
    }
    if (isInteractiveTarget(event.target)) return
    event.preventDefault()
    context.openAt(event.clientX, event.clientY)
  }

  function onkeydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    rest.onkeydown?.(event)
    if (event.defaultPrevented || disabled || isInteractiveTarget(event.target)) return
    if ((event.key === "F10" && event.shiftKey) || event.key === "ContextMenu") {
      event.preventDefault()
      const rect = event.currentTarget.getBoundingClientRect()
      context.openAt(rect.left, rect.bottom)
    }
  }

  function onpointerdown(event: PointerEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    rest.onpointerdown?.(event)
    clearLongPress()
    if (event.defaultPrevented || disabled || event.pointerType !== "touch" || isInteractiveTarget(event.target)) return
    const x = event.clientX
    const y = event.clientY
    start = { x, y }
    timer = setTimeout(() => {
      timer = undefined
      start = undefined
      suppressContextMenuUntil = Date.now() + 1200
      context.openAt(x, y)
    }, Math.max(0, context.longPressDelay))
  }

  function onpointermove(event: PointerEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    rest.onpointermove?.(event)
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > LONG_PRESS_MOVE_TOLERANCE) clearLongPress()
  }

  function onpointerup(event: PointerEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    rest.onpointerup?.(event)
    clearLongPress()
  }

  function onpointercancel(event: PointerEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    rest.onpointercancel?.(event)
    clearLongPress()
  }

  const triggerProps = $derived({
    ...rest,
    "data-slot": "context-menu-trigger",
    "data-disabled": disabled || undefined,
    "aria-disabled": disabled || undefined,
    "aria-haspopup": disabled || onRow ? undefined : ("menu" as const),
    "aria-expanded": disabled ? undefined : context.open,
    tabindex: disabled ? tabindex : (tabindex ?? 0),
    class: cn(contextMenuTriggerClassName, className),
    style: [`-webkit-touch-callout: none`, `user-select: none`, style].filter(Boolean).join("; "),
    oncontextmenu,
    onkeydown,
    onpointerdown,
    onpointermove,
    onpointerup,
    onpointercancel,
    [createAttachmentKey()]: (element: HTMLElement) => {
      context.trigger = element
      onRow = element.tagName === "TR"
      return () => {
        if (context.trigger === element) context.trigger = undefined
      }
    },
  })
</script>

{#if child}{@render child({ props: triggerProps })}{:else}<div {...triggerProps}>{@render children?.()}</div>{/if}
