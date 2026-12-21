<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, provide, ref, watch } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import ToastClose from "./ToastClose.vue"
import ToastDescription from "./ToastDescription.vue"
import ToastTitle from "./ToastTitle.vue"
import {
  SWIPE_DIRECTIONS,
  STATUS_ICONS,
  SWIPE_THRESHOLD,
  TOAST_DURATION,
  toastBaseClassName,
  toastCloseKey,
  toastGroupKey,
  toastIconVariants,
  toastMotionClassNames,
  toastPositionKey,
  toastTextClassName,
  type ToastProps,
} from "."

// Attributes go on the toast, not on the live region beside it.
defineOptions({ inheritAttrs: false })
// Polite: a toast never interrupts what a screen reader is reading. Errors that block work belong in the page.
const { variant = "default", title, description, dismissible = true, duration: durationProp, defaultOpen = true, class: className } = defineProps<ToastProps>()
const slots = defineSlots<{ default?(): unknown; title?(): unknown; description?(): unknown; action?(): unknown }>()
// exit: the toast has left, after its exit animation.
const emit = defineEmits<{ exit: [] }>()
// Controlled with v-model:open, or open on its own until it closes.
const openProp = defineModel<boolean | undefined>("open", { default: undefined })
const ownOpen = ref(defaultOpen)
const open = computed(() => openProp.value ?? ownOpen.value)

const position = inject(toastPositionKey, ref("bottom-right" as const))
const group = inject(toastGroupKey, null)
const direction = computed(() => SWIPE_DIRECTIONS[position.value])
const vertical = computed(() => position.value.endsWith("center"))
const Icon = computed(() => (variant === "default" ? undefined : STATUS_ICONS[variant]))
const root = ref<HTMLLIElement | null>(null)
// Read-only for an agent: the feedback a person reads after an action. Its action Button is listed on its own.
const slotText = (selector: string) => (root.value?.querySelector(selector)?.textContent ?? "").replace(/\s+/g, " ").trim()
useAgentControl(() => ({
  kind: "toast",
  name: () => slotText('[data-slot="toast-title"]'),
  element: () => (root.value?.getAttribute("data-state") === "closed" ? null : root.value),
  state: () => {
    const text = slotText('[data-slot="toast-description"]')
    return { variant, title: slotText('[data-slot="toast-title"]'), ...(text ? { description: text } : {}) }
  },
  actions: {},
}))

// Stays in the list with data-state closed until its exit animation has played.
const present = ref(open.value)

function setOpen(next: boolean) {
  ownOpen.value = next
  openProp.value = next
}

function close() {
  // Focus would be lost with the toast: it goes to the list of toasts instead.
  if (root.value?.contains(document.activeElement)) group?.viewport.value?.focus()
  setOpen(false)
}
provide(toastCloseKey, close)

watch(open, (next) => {
  if (next) {
    present.value = true
    return
  }
  const element = root.value
  const animation = element ? getComputedStyle(element).animationName : "none"
  if (!element || !animation || animation === "none") {
    present.value = false
    emit("exit")
  }
})

function onAnimationEnd(event: AnimationEvent) {
  if (open.value || event.target !== event.currentTarget) return
  present.value = false
  emit("exit")
}

// The timer: it waits while the pointer is over the toasts or focus is in them, then runs on from where it stopped.
const duration = computed(() => durationProp ?? group?.duration ?? TOAST_DURATION)
let timer: ReturnType<typeof setTimeout> | undefined
let startedAt = 0
let remaining = 0
function startTimer(ms: number) {
  clearTimeout(timer)
  if (!open.value || !Number.isFinite(ms)) return
  remaining = ms
  if (group?.paused.value) return
  startedAt = Date.now()
  timer = setTimeout(close, ms)
}
watch(
  () => [open.value, duration.value] as const,
  ([isOpen, ms]) => (isOpen ? startTimer(ms) : clearTimeout(timer)),
)
watch(
  () => group?.paused.value,
  (paused) => {
    if (!open.value || !Number.isFinite(duration.value)) return
    if (paused) {
      clearTimeout(timer)
      remaining -= Date.now() - startedAt
    } else startTimer(Math.max(0, remaining))
  },
)

// What screen readers hear when it arrives: the region's name and the toast's text, an action by its altText. Read
// from a live region for a second, then removed.
const clientMounted = ref(false)
const announcement = ref("")
let announceTimer: ReturnType<typeof setTimeout> | undefined
function announce() {
  const element = root.value
  if (!element) return
  const parts: string[] = []
  const walk = (node: Node) => {
    if (node instanceof HTMLElement) {
      if (node.dataset.toastAnnounceAlt !== undefined) return void parts.push(node.dataset.toastAnnounceAlt)
      if (node.dataset.toastAnnounceExclude !== undefined || node.getAttribute("aria-hidden") === "true") return
      node.childNodes.forEach(walk)
    } else if (node.nodeType === Node.TEXT_NODE && node.textContent) parts.push(node.textContent)
  }
  walk(element)
  announcement.value = `${group?.region.value ?? ""} ${parts.join("")}`.trim()
  clearTimeout(announceTimer)
  announceTimer = setTimeout(() => (announcement.value = ""), 1000)
}

onMounted(() => {
  clientMounted.value = true
  if (open.value) {
    startTimer(duration.value)
    requestAnimationFrame(announce)
  }
})
watch(open, (next, previous) => {
  if (next && !previous) nextTick(() => requestAnimationFrame(announce))
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  clearTimeout(announceTimer)
})

// Swipe to dismiss, along the edge it hangs on. The toast follows the finger and closes past the threshold; let go
// early, it springs back. In a stack it keeps its place in the stack while it moves.
let swipeStart: { x: number; y: number } | null = null
let swipeDelta = { x: 0, y: 0 }
let swiping = false
function stackY() {
  return Number(root.value?.dataset.stackY ?? 0)
}
function onPointerDown(event: PointerEvent) {
  if (event.button !== 0) return
  swipeStart = { x: event.clientX, y: event.clientY }
  swipeDelta = { x: 0, y: 0 }
  swiping = false
}
function onPointerMove(event: PointerEvent) {
  const element = root.value
  if (!swipeStart || !element) return
  const x = event.clientX - swipeStart.x
  const y = event.clientY - swipeStart.y
  const horizontal = direction.value === "left" || direction.value === "right"
  const clamp = direction.value === "left" || direction.value === "up" ? Math.min : Math.max
  const along = { x: horizontal ? clamp(0, x) : 0, y: horizontal ? 0 : clamp(0, y) }
  const buffer = event.pointerType === "touch" ? 10 : 2
  if (swiping || Math.abs(horizontal ? along.x : along.y) > buffer) {
    if (!swiping) {
      swiping = true
      try {
        element.setPointerCapture?.(event.pointerId)
      } catch {
        // Synthetic pointer events may have no active pointer id to capture.
      }
    }
    swipeDelta = along
    element.dataset.swipe = "move"
    element.style.translate = vertical.value ? `0 ${stackY() + along.y}px` : `${along.x}px ${stackY()}px`
  } else if (Math.abs(horizontal ? y : x) > buffer) swipeStart = null
}
function onPointerCancel(event: PointerEvent) {
  const element = root.value
  const wasSwiping = swiping
  swipeStart = null
  swiping = false
  if (!element || !wasSwiping) return
  try {
    element.releasePointerCapture?.(event.pointerId)
  } catch {
    // Capture may already have been released.
  }
  element.dataset.swipe = "cancel"
  const y = element.dataset.stackY
  element.style.translate = y ? `0 ${y}px` : ""
}
function onPointerUp(event: PointerEvent) {
  const element = root.value
  const wasSwiping = swiping
  swipeStart = null
  swiping = false
  if (!element || !wasSwiping) return
  try {
    element.releasePointerCapture?.(event.pointerId)
  } catch {
    // Capture may already have been released.
  }
  const distance = Math.abs(swipeDelta.x) + Math.abs(swipeDelta.y)
  if (distance >= (group?.swipeThreshold ?? SWIPE_THRESHOLD)) {
    element.dataset.swipe = "end"
    close()
  } else {
    element.dataset.swipe = "cancel"
    const y = element.dataset.stackY
    element.style.translate = y ? `0 ${y}px` : ""
  }
  // The click synthesized right after pointerup does not press a button inside; expire immediately if no click follows.
  const suppressClick = (click: MouseEvent) => click.preventDefault()
  element.addEventListener("click", suppressClick, { once: true })
  setTimeout(() => element.removeEventListener("click", suppressClick), 0)
}

function onKeyDown(event: KeyboardEvent) {
  if (event.key !== "Escape") return
  event.preventDefault()
  close()
}
</script>

<template>
  <li
    v-if="present"
    ref="root"
    v-bind="$attrs"
    tabindex="0"
    data-slot="toast"
    :data-variant="variant"
    :data-state="open ? 'open' : 'closed'"
    :data-swipe-direction="direction"
    :class="cn(toastBaseClassName, toastMotionClassNames[position], className)"
    style="user-select: none; touch-action: none"
    @keydown="onKeyDown"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerCancel"
    @animationend="onAnimationEnd"
  >
    <span v-if="Icon" data-slot="toast-icon" aria-hidden="true" :class="toastIconVariants({ variant })">
      <component :is="Icon" :size="16" />
    </span>
    <div :class="toastTextClassName">
      <ToastTitle><slot name="title">{{ title }}</slot></ToastTitle>
      <ToastDescription v-if="description || slots.description"><slot name="description">{{ description }}</slot></ToastDescription>
      <slot />
    </div>
    <slot name="action" />
    <ToastClose v-if="dismissible" />
  </li>
  <Teleport v-if="clientMounted" to="body">
    <span role="status" aria-live="polite" class="sr-only">{{ announcement }}</span>
  </Teleport>
</template>
