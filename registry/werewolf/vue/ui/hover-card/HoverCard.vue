<script setup lang="ts">
import { getCurrentInstance, onBeforeUnmount, provide, ref } from "vue"
import { PopoverRoot } from "reka-ui"

import { HOVER_CARD_TOUCH_FOCUS_WINDOW, hoverCardKey, type HoverCardProps } from "."

const { open: openProp = undefined, defaultOpen = false, openDelay = 600, closeDelay = 300 } = defineProps<HoverCardProps>()
const emit = defineEmits<{ "update:open": [open: boolean] }>()
const instance = getCurrentInstance()
const isControlled = () => {
  const raw = instance?.vnode.props
  return raw != null && "open" in raw
}
const uncontrolled = ref(defaultOpen)
const isOpen = () => (isControlled() ? Boolean(openProp) : uncontrolled.value)
let timer: ReturnType<typeof setTimeout> | null = null
let lastTouchAt: number | null = null
let trigger: HTMLElement | null = null

function clearTimer() {
  if (timer === null) return
  clearTimeout(timer)
  timer = null
}
function setOpen(next: boolean) {
  if (next === isOpen()) return
  if (!isControlled()) uncontrolled.value = next
  emit("update:open", next)
}

provide(hoverCardKey, {
  setTrigger: (element) => {
    trigger = element
  },
  focusTrigger: () => trigger?.focus(),
  scheduleOpen: () => {
    clearTimer()
    if (isOpen()) return
    timer = setTimeout(() => setOpen(true), openDelay)
  },
  scheduleClose: () => {
    clearTimer()
    if (!isOpen()) return
    timer = setTimeout(() => setOpen(false), closeDelay)
  },
  clearTimer,
  markTouch: () => {
    lastTouchAt = Date.now()
  },
  wasRecentlyTouched: () => lastTouchAt !== null && Date.now() - lastTouchAt < HOVER_CARD_TOUCH_FOCUS_WINDOW,
  setOpen,
  restoreFocus: { value: false },
})
onBeforeUnmount(clearTimer)
</script>

<template>
  <PopoverRoot :open="isOpen()" :modal="false" @update:open="setOpen"><slot /></PopoverRoot>
</template>
