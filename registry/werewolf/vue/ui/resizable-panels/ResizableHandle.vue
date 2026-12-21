<script setup lang="ts">
import { computed, inject, onBeforeUnmount, ref } from "vue"
import { IconGripHorizontal, IconGripVertical } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  resizableGripClassName,
  resizableGripSizeClassNames,
  resizableGroupKey,
  resizableHandleClassName,
  resizableHandleOrientationClassNames,
  resizableKeyTarget,
  type ResizableHandleProps,
} from "."

// A handle sits after the panel it resizes, between that panel and the next.
const { label, withHandle = false, index = 0, class: className } = defineProps<ResizableHandleProps>()
const injected = inject(resizableGroupKey, null)
if (!injected) throw new Error("ResizablePanel and ResizableHandle must be used inside ResizablePanelGroup")
const group = injected
if (!group.value.panels[index] || !group.value.panels[index + 1]) throw new Error("ResizableHandle must sit between two ResizablePanels")

const horizontal = computed(() => group.value.orientation === "horizontal")
const panel = computed(() => group.value.panels[index])
const size = computed(() => group.value.sizes[index] ?? 50)
const nextSize = computed(() => group.value.sizes[index + 1] ?? 50)
const min = computed(() => Math.max(panel.value.minSize, size.value + nextSize.value - (group.value.panels[index + 1]?.maxSize ?? 100)))
const max = computed(() => Math.min(panel.value.maxSize, size.value + nextSize.value - (group.value.panels[index + 1]?.minSize ?? 0)))
const dragging = ref(false)
const rtl = (element: Element) => typeof getComputedStyle !== "undefined" && getComputedStyle(element).direction === "rtl"

function onKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented) return
  const target = resizableKeyTarget(size.value, event.key, {
    min: min.value,
    max: max.value,
    step: group.value.keyboardStep,
    orientation: group.value.orientation,
    dir: horizontal.value && rtl(event.currentTarget as Element) ? "rtl" : "ltr",
  })
  if (target === null) return
  event.preventDefault()
  group.value.resize(index, target)
  group.value.commit()
}

let stopDrag: (() => void) | null = null
onBeforeUnmount(() => stopDrag?.())

// The line takes the focus color from data-dragging while it moves, not a focus ring.
function onPointerdown(event: PointerEvent) {
  if (event.defaultPrevented || event.button !== 0) return
  const box = group.value.group()?.getBoundingClientRect()
  if (!box) return
  stopDrag?.()
  const perPixel = 100 / ((horizontal.value ? box.width : box.height) || 1)
  // No text selection while the handle moves.
  event.preventDefault()
  const handle = event.currentTarget as HTMLElement
  const pointerId = event.pointerId
  const sign = horizontal.value && rtl(handle) ? -1 : 1
  const start = size.value
  const startX = event.clientX
  const startY = event.clientY
  const clamp = (next: number) => Math.min(Math.max(next, min.value), max.value)
  dragging.value = true
  try {
    handle.setPointerCapture?.(pointerId)
  } catch {
    // Synthetic pointer events in headless tests may have no active pointer id to capture.
  }
  const move = (pointer: PointerEvent) => {
    if (pointer.pointerId !== pointerId) return
    group.value.resize(index, clamp(start + (horizontal.value ? pointer.clientX - startX : pointer.clientY - startY) * sign * perPixel))
  }
  const end = (pointer?: PointerEvent) => {
    if (pointer && pointer.pointerId !== pointerId) return
    window.removeEventListener("pointermove", move)
    window.removeEventListener("pointerup", end)
    window.removeEventListener("pointercancel", end)
    handle.removeEventListener("lostpointercapture", onLostCapture)
    try {
      handle.releasePointerCapture?.(pointerId)
    } catch {
      // Already released when capture was lost or synthetic.
    }
    stopDrag = null
    if (dragging.value) {
      dragging.value = false
      group.value.commit()
    }
  }
  const onLostCapture = () => end()
  window.addEventListener("pointermove", move)
  window.addEventListener("pointerup", end)
  window.addEventListener("pointercancel", end)
  handle.addEventListener("lostpointercapture", onLostCapture)
  stopDrag = () => {
    window.removeEventListener("pointermove", move)
    window.removeEventListener("pointerup", end)
    window.removeEventListener("pointercancel", end)
    handle.removeEventListener("lostpointercapture", onLostCapture)
    stopDrag = null
  }
}
</script>

<template>
  <div
    role="separator"
    tabindex="0"
    :aria-label="label"
    :aria-controls="panel.id"
    :aria-orientation="horizontal ? 'vertical' : 'horizontal'"
    :aria-valuenow="Math.round(size)"
    :aria-valuemin="Math.round(min)"
    :aria-valuemax="Math.round(max)"
    data-slot="resizable-handle"
    :data-dragging="dragging || undefined"
    :class="cn(resizableHandleClassName, resizableHandleOrientationClassNames[group.orientation], 'touch-none', className)"
    @keydown="onKeydown"
    @pointerdown="onPointerdown"
  >
    <span v-if="withHandle" data-slot="resizable-grip" aria-hidden="true" :class="cn(resizableGripClassName, resizableGripSizeClassNames[group.orientation])">
      <IconGripVertical v-if="horizontal" :size="16" /><IconGripHorizontal v-else :size="16" />
    </span>
  </div>
</template>
