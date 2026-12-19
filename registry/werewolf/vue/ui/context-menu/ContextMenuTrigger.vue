<script setup lang="ts">
import { inject, onBeforeUnmount, onMounted, ref } from "vue"
import { Primitive } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { contextMenuKey, contextMenuTriggerClassName, type ContextMenuTriggerProps } from "."

const { asChild = false, disabled = false, class: className } = defineProps<ContextMenuTriggerProps>()
const context = inject(contextMenuKey)!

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
const primitive = ref<{ $el: HTMLElement }>()
const onRow = ref(false)
onMounted(() => {
  const element = primitive.value?.$el
  if (!(element instanceof HTMLElement)) return
  context.trigger.value = element
  onRow.value = element.tagName === "TR"
})

let timer: ReturnType<typeof setTimeout> | undefined
let start: { x: number; y: number } | undefined
let suppressContextMenuUntil = 0

function clearLongPress() {
  clearTimeout(timer)
  timer = undefined
  start = undefined
}
onBeforeUnmount(clearLongPress)

function onContextMenu(event: MouseEvent) {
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

function onKeyDown(event: KeyboardEvent) {
  if (event.defaultPrevented || disabled || isInteractiveTarget(event.target)) return
  if ((event.key === "F10" && event.shiftKey) || event.key === "ContextMenu") {
    event.preventDefault()
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
    context.openAt(rect.left, rect.bottom)
  }
}

function onPointerDown(event: PointerEvent) {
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
  }, Math.max(0, context.longPressDelay()))
}

function onPointerMove(event: PointerEvent) {
  if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > LONG_PRESS_MOVE_TOLERANCE) clearLongPress()
}
</script>

<template>
  <Primitive
    ref="primitive"
    as="div"
    :as-child="asChild"
    data-slot="context-menu-trigger"
    :data-disabled="disabled || undefined"
    :aria-disabled="disabled || undefined"
    :aria-haspopup="disabled || onRow ? undefined : 'menu'"
    :aria-expanded="disabled ? undefined : context.open.value"
    :tabindex="disabled ? undefined : 0"
    :class="cn(contextMenuTriggerClassName, className)"
    :style="{ WebkitTouchCallout: 'none', userSelect: 'none' }"
    @contextmenu="onContextMenu"
    @keydown="onKeyDown"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="clearLongPress"
    @pointercancel="clearLongPress"
  >
    <slot />
  </Primitive>
</template>
