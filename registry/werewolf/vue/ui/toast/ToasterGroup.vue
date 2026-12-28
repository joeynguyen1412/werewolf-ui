<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, ref, toRef, watch } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import Toast from "./Toast.vue"
import {
  SWIPE_THRESHOLD,
  TOAST_DURATION,
  closeToasts,
  forgetToast,
  layoutToastStack,
  toastGroupKey,
  toastPositionKey,
  toastStackClassName,
  toastStackTopClassName,
  toastViewportBaseClassName,
  toastViewportPositionClassNames,
  type ToastPosition,
  type ToastRecord,
  type ToasterLabels,
} from "."

// The toasts of one position: its own list and stack, since a list sits in one place on the screen.
defineOptions({ inheritAttrs: false })
const {
  position,
  stack = true,
  maxVisible = 3,
  words,
  shown,
  label,
  class: className,
} = defineProps<{
  position: ToastPosition
  stack?: boolean
  maxVisible?: number
  words: Required<ToasterLabels>
  shown: ToastRecord[]
  label?: string
  class?: unknown
}>()

const viewport = ref<HTMLOListElement | null>(null)
const hovered = ref(false)
const focused = ref(false)
const keyboard = ref(false)
const expanded = computed(() => stack && (hovered.value || focused.value))
const edge = computed(() => (position.startsWith("top") ? "top" : "bottom"))
// Every timer waits while the pointer is over the toasts, keyboard focus is in them or the page is in the background.
// The focus a press leaves behind only spreads the stack.
const background = ref(false)
const paused = computed(() => hovered.value || keyboard.value || background.value)

provide(toastPositionKey, toRef(() => position))
provide(toastGroupKey, { viewport, paused, region: toRef(() => words.region), duration: TOAST_DURATION, swipeThreshold: SWIPE_THRESHOLD })

function focusIn(event: FocusEvent) {
  focused.value = true
  keyboard.value = (event.target as Element).matches(":focus-visible")
}
function focusOut(event: FocusEvent) {
  if (viewport.value?.contains(event.relatedTarget as Node | null)) return
  focused.value = false
  keyboard.value = false
}
// F8 moves focus to the toasts.
function hotkey(event: KeyboardEvent) {
  if (event.key === "F8" && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) viewport.value?.focus()
}
let blurred = false
const check = () => (background.value = document.hidden || blurred)
// A frame that loses focus to the page around it is still in sight, so only a top page counts a lost focus.
function blur() {
  blurred = window.parent === window
  check()
}
function focus() {
  blurred = false
  check()
}
onMounted(() => {
  document.addEventListener("keydown", hotkey)
  window.addEventListener("blur", blur)
  window.addEventListener("focus", focus)
  document.addEventListener("visibilitychange", check)
  check()
})
onBeforeUnmount(() => {
  document.removeEventListener("keydown", hotkey)
  window.removeEventListener("blur", blur)
  window.removeEventListener("focus", focus)
  document.removeEventListener("visibilitychange", check)
})

watch(
  () => [viewport.value, stack, expanded.value, Math.max(1, maxVisible), edge.value] as const,
  ([list, enabled, open, visible, side], _, onCleanup) => {
    if (list) onCleanup(layoutToastStack(list, enabled, open, visible, side))
  },
  { flush: "post", immediate: true },
)

const regionLabel = computed(() => (label ?? `${words.region} ({hotkey})`).replace("{hotkey}", "F8"))
</script>

<template>
  <div role="region" :aria-label="regionLabel" tabindex="-1">
    <ol
      ref="viewport"
      tabindex="-1"
      data-slot="toast-viewport"
      :data-position="position"
      :data-stack="stack || undefined"
      :data-expanded="expanded || undefined"
      :class="
        cn(
          toastViewportBaseClassName,
          toastViewportPositionClassNames[position],
          stack ? (edge === 'top' ? toastStackTopClassName : toastStackClassName) : edge === 'top' && 'flex-col-reverse',
          className as string,
        )
      "
      @pointerenter="hovered = true"
      @pointerleave="hovered = false"
      @keydown="keyboard = true"
      @focusin="focusIn"
      @focusout="focusOut"
      v-bind="$attrs"
    >
      <Toast
        v-for="{ id: _id, key, open, position: _position, action, ...options } in shown"
        :key="key"
        v-bind="options"
        :open="open"
        @update:open="(next?: boolean) => (next ? undefined : closeToasts([key]))"
        @exit="forgetToast(key)"
      >
        <template v-if="action" #action><component :is="action" /></template>
      </Toast>
      <slot />
    </ol>
  </div>
</template>
