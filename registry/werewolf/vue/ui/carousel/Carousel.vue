<script setup lang="ts">
import { Comment, Fragment, Text, computed, onBeforeUnmount, onBeforeUpdate, onMounted, ref, shallowRef, watch, type VNode } from "vue"
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  CAROUSEL_DRAG_SLOP,
  CAROUSEL_EDGE_RESISTANCE,
  CAROUSEL_SWIPE_DISTANCE,
  CAROUSEL_SWIPE_FLICK_DISTANCE,
  CAROUSEL_SWIPE_FLICK_SPEED,
  carouselDotClassName,
  carouselItemClassName,
  carouselKeyTarget,
  carouselPillClassName,
  carouselRootClassName,
  carouselStepClassName,
  carouselTrackClassName,
  carouselViewportClassName,
  clampCarouselIndex,
  type CarouselProps,
} from "."

const { label, defaultIndex = 0, loop = true, showStepButtons = true, labels, class: className } = defineProps<CarouselProps>()
const slots = defineSlots<{ default?: () => VNode[] }>()
// Slots are not reactive: new slot content only re-renders this component. The version lets what reads the slot outside
// that render (a computed, a child) follow it.
const slotVersion = shallowRef(0)
onBeforeUpdate(() => {
  slotVersion.value++
})
const inner = ref(defaultIndex)
/** The slide shown, with v-model:index. */
const index = defineModel<number | undefined>("index", { default: undefined })

function flatten(nodes: VNode[]): VNode[] {
  return nodes.flatMap((node) =>
    node.type === Fragment
      ? flatten(node.children as VNode[])
      : node.type === Comment || (node.type === Text && !String(node.children).trim())
        ? []
        : [node],
  )
}
const EDITABLE = "input, textarea, select, [contenteditable='true'], [contenteditable='']"
const isEditable = (target: EventTarget | null) =>
  target instanceof Element && (Boolean(target.closest(EDITABLE)) || (target as HTMLElement).isContentEditable)
const isRtl = (el: Element) => {
  const attr = el.closest('[dir="ltr"],[dir="rtl"]')?.getAttribute("dir")
  return attr ? attr === "rtl" : getComputedStyle(el).direction === "rtl"
}

const slides = () => flatten(slots.default?.() ?? [])
const count = computed(() => {
  void slotVersion.value
  return slides().length
})
const shown = computed(() => clampCarouselIndex(index.value ?? inner.value, count.value, loop))
const words = computed(() => ({
  previous: labels?.previous ?? "Previous slide",
  next: labels?.next ?? "Next slide",
  indicators: labels?.indicators ?? "Slides",
  slide: labels?.slide ?? ((current: number, total: number) => `${current} of ${total}`),
  indicator: labels?.indicator ?? ((current: number) => `Show slide ${current}`),
}))
const atStart = computed(() => !loop && shown.value <= 0)
const atEnd = computed(() => !loop && shown.value >= count.value - 1)

const root = ref<HTMLElement | null>(null)
const viewport = ref<HTMLElement | null>(null)
const track = ref<HTMLElement | null>(null)
const direction = ref(1)
let focusDot = -1
let observer: MutationObserver | undefined
onMounted(() => {
  const el = root.value
  if (!el) return
  const sync = () => {
    direction.value = isRtl(el) ? -1 : 1
  }
  sync()
  observer = new MutationObserver(sync)
  observer.observe(el.ownerDocument.documentElement, { subtree: true, attributes: true, attributeFilter: ["dir"] })
})
onBeforeUnmount(() => observer?.disconnect())
watch(
  shown,
  (value) => {
    if (focusDot !== value) return
    focusDot = -1
    root.value?.querySelectorAll<HTMLElement>('[data-slot="carousel-indicator"]')[value]?.focus()
  },
  { flush: "post" },
)

function commit(next: number) {
  focusDot = -1
  const value = clampCarouselIndex(next, count.value, loop)
  if (value === shown.value) return
  if (index.value === undefined) inner.value = value
  index.value = value
  return value
}

const baseTransform = computed(() => `translate3d(${shown.value * direction.value * -100}%, 0, 0)`)

// The track follows the finger by writing its transform straight to the element, so a drag never re-renders.
function placeTrack(dx: number) {
  if (!track.value) return
  track.value.style.transform =
    dx === 0 ? baseTransform.value : `translate3d(calc(${shown.value * direction.value * -100}% + ${dx}px), 0, 0)`
}

let drag: { pointerId: number; x: number; y: number; time: number; locked: boolean } | null = null
// The browser still fires a click where a drag ends, and a link or button in the slide must not act on it.
let suppressClick = false

function endDrag(pointerId: number) {
  const el = viewport.value
  if (el?.hasPointerCapture?.(pointerId)) el.releasePointerCapture(pointerId)
  if (el) delete el.dataset.dragging
  drag = null
}

function onPointerdown(event: PointerEvent) {
  suppressClick = false
  if (drag || event.isPrimary === false || event.button !== 0 || count.value < 2) return
  if (isEditable(event.target)) return
  drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp, locked: false }
}

function onPointermove(event: PointerEvent) {
  const state = drag
  if (!state || state.pointerId !== event.pointerId) return
  const dx = event.clientX - state.x
  if (!state.locked) {
    const dy = event.clientY - state.y
    if (Math.abs(dx) < CAROUSEL_DRAG_SLOP && Math.abs(dy) < CAROUSEL_DRAG_SLOP) return
    // A mostly vertical move belongs to the page.
    if (Math.abs(dy) > Math.abs(dx)) {
      drag = null
      return
    }
    state.locked = true
    const el = event.currentTarget as HTMLElement
    el.setPointerCapture?.(event.pointerId)
    el.dataset.dragging = ""
  }
  const forward = direction.value === -1 ? dx > 0 : dx < 0
  // Past the first or the last slide there is nothing to show, so the track gives way slowly.
  const pastEdge = forward ? shown.value >= count.value - 1 : shown.value <= 0
  placeTrack(pastEdge ? dx * CAROUSEL_EDGE_RESISTANCE : dx)
}

function onPointerup(event: PointerEvent) {
  const state = drag
  if (!state || state.pointerId !== event.pointerId) return
  endDrag(event.pointerId)
  if (!state.locked) return
  suppressClick = true
  const dx = event.clientX - state.x
  const elapsed = Math.max(event.timeStamp - state.time, 1)
  const flick = Math.abs(dx) >= CAROUSEL_SWIPE_FLICK_DISTANCE && Math.abs(dx) / elapsed >= CAROUSEL_SWIPE_FLICK_SPEED
  placeTrack(0)
  if (Math.abs(dx) < CAROUSEL_SWIPE_DISTANCE && !flick) return
  const forward = direction.value === -1 ? dx > 0 : dx < 0
  commit(shown.value + (forward ? 1 : -1))
}

function onPointercancel(event: PointerEvent) {
  if (!drag || drag.pointerId !== event.pointerId) return
  endDrag(event.pointerId)
  placeTrack(0)
}

function onClickCapture(event: MouseEvent) {
  if (!suppressClick) return
  suppressClick = false
  event.preventDefault()
  event.stopPropagation()
}

function onKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented) return
  const target = event.target
  if (isEditable(target)) return
  const next = carouselKeyTarget(shown.value, count.value, event.key, loop, isRtl(event.currentTarget as Element))
  if (next === null) return
  event.preventDefault()
  const committed = commit(next)
  if (committed !== undefined && target instanceof Element && target.closest('[data-slot="carousel-indicator"]')) {
    focusDot = committed
  }
}
</script>

<template>
  <section
    ref="root"
    data-slot="carousel"
    role="region"
    aria-roledescription="carousel"
    :aria-label="label"
    :class="cn(carouselRootClassName, className)"
    @keydown="onKeydown"
  >
    <p v-if="count > 0" class="sr-only" aria-live="polite" aria-atomic="true">{{ words.slide(shown + 1, count) }}</p>
    <!-- A mouse drag on a photo would start the browser's own image drag instead of moving the slides. -->
    <div
      ref="viewport"
      data-slot="carousel-viewport"
      :class="carouselViewportClassName"
      @pointerdown="onPointerdown"
      @pointermove="onPointermove"
      @pointerup="onPointerup"
      @pointercancel="onPointercancel"
      @click.capture="onClickCapture"
      @dragstart.prevent
    >
      <div ref="track" data-slot="carousel-track" :class="carouselTrackClassName" :style="{ transform: baseTransform }">
        <div
          v-for="(slide, i) in slides()"
          :key="i"
          data-slot="carousel-item"
          role="group"
          aria-roledescription="slide"
          :aria-label="words.slide(i + 1, count)"
          :aria-hidden="i === shown ? undefined : true"
          :inert="i === shown ? undefined : true"
          :class="carouselItemClassName"
        >
          <component :is="slide" />
        </div>
      </div>
    </div>
    <template v-if="count > 1">
      <template v-if="showStepButtons">
        <button
          type="button"
          data-slot="carousel-previous"
          :class="cn(carouselStepClassName, 'start-sm')"
          :aria-label="words.previous"
          :disabled="atStart"
          @click="commit(shown - 1)"
        >
          <IconChevronLeft :size="16" class="rtl:rotate-180" />
        </button>
        <button
          type="button"
          data-slot="carousel-next"
          :class="cn(carouselStepClassName, 'end-sm')"
          :aria-label="words.next"
          :disabled="atEnd"
          @click="commit(shown + 1)"
        >
          <IconChevronRight :size="16" class="rtl:rotate-180" />
        </button>
      </template>
      <div class="pointer-events-none absolute inset-x-0 bottom-sm flex justify-center">
        <div data-slot="carousel-indicators" :class="carouselPillClassName" role="group" :aria-label="words.indicators">
          <button
            v-for="i in count"
            :key="i"
            type="button"
            data-slot="carousel-indicator"
            :data-current="i - 1 === shown ? '' : undefined"
            :class="carouselDotClassName"
            :aria-label="words.indicator(i)"
            :aria-current="i - 1 === shown ? 'true' : undefined"
            :tabindex="i - 1 === shown ? 0 : -1"
            @click="commit(i - 1)"
          >
            <svg viewBox="0 0 8 8" aria-hidden="true"><circle cx="4" cy="4" r="4" fill="currentColor" /></svg>
          </button>
        </div>
      </div>
    </template>
  </section>
</template>
