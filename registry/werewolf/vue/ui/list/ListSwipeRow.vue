<script setup lang="ts">
import { ref } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { LIST_SWIPE_ACTION_WIDTH, listSwipeActionClassName, listSwipeActionsClassName, listSwipeActionToneClassNames, listSwipeEndActionsClassName, listSwipeStartActionsClassName, type ListSwipeAction } from "."

const { leadingActions = [], trailingActions = [], disabled = false } = defineProps<{
  leadingActions?: ListSwipeAction[]
  trailingActions?: ListSwipeAction[]
  disabled?: boolean
}>()

const lead = ref<HTMLElement | null>(null)
const trail = ref<HTMLElement | null>(null)
const offset = ref(0)
const dragging = ref(false)
let suppressClick = false
let drag: { id: number; startX: number; startY: number; origin: number; locked: "h" | "v" | null } | null = null

const measureLead = () => (leadingActions.length > 0 ? lead.value?.offsetWidth || leadingActions.length * LIST_SWIPE_ACTION_WIDTH : 0)
const measureTrail = () => (trailingActions.length > 0 ? trail.value?.offsetWidth || trailingActions.length * LIST_SWIPE_ACTION_WIDTH : 0)

function onPointerDown(event: PointerEvent) {
  // A touch swipe ends with no click, so a new press starts clean instead of losing its own.
  suppressClick = false
  if (disabled || event.button !== 0 || !event.isPrimary) return
  drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, origin: offset.value, locked: null }
}

function onPointerMove(event: PointerEvent) {
  const state = drag
  if (!state || state.id !== event.pointerId) return
  const dx = event.clientX - state.startX
  const dy = event.clientY - state.startY
  if (!state.locked) {
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
    const canMoveHorizontal =
      Math.abs(dx) > Math.abs(dy) &&
      ((dx > 0 && (leadingActions.length > 0 || state.origin < 0)) || (dx < 0 && (trailingActions.length > 0 || state.origin > 0)))
    if (!canMoveHorizontal) {
      drag = null
      return
    }
    state.locked = "h"
    suppressClick = true
    ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
    dragging.value = true
  }
  offset.value = Math.max(-measureTrail(), Math.min(measureLead(), state.origin + dx))
}

function finish(event: PointerEvent) {
  const state = drag
  if (!state || state.id !== event.pointerId) return
  drag = null
  if (state.locked !== "h") return
  dragging.value = false
  if (event.type === "pointercancel") {
    offset.value = 0
    return
  }
  // Past 45% of the actions' width the row opens all the way; short of it, it closes.
  const maxLead = measureLead()
  const maxTrail = measureTrail()
  if (offset.value > maxLead * 0.45 && maxLead > 0) offset.value = maxLead
  else if (offset.value < -maxTrail * 0.45 && maxTrail > 0) offset.value = -maxTrail
  else offset.value = 0
}

// The click that ends a drag, or a press on an open row, closes the row instead of pressing it.
function onClickCapture(event: MouseEvent) {
  if (suppressClick) {
    suppressClick = false
    event.preventDefault()
    event.stopPropagation()
    return
  }
  if (offset.value !== 0) {
    event.preventDefault()
    event.stopPropagation()
    offset.value = 0
  }
}

function onActionBlur(event: FocusEvent) {
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) offset.value = 0
}

function press(action: ListSwipeAction) {
  offset.value = 0
  action.onPress()
}
</script>

<template>
  <div data-slot="list-swipe-container" :data-swipe-exposed="offset > 0 ? 'left' : offset < 0 ? 'right' : undefined" class="relative overflow-hidden rounded-[inherit]">
    <div
      v-if="leadingActions.length > 0"
      ref="lead"
      data-slot="list-leading-actions"
      :class="cn(listSwipeActionsClassName, listSwipeStartActionsClassName)"
      @focusin="offset = measureLead()"
      @focusout="onActionBlur"
    >
      <button
        v-for="action in leadingActions"
        :key="action.label"
        type="button"
        data-slot="list-swipe-action"
        :data-tone="action.tone ?? 'default'"
        :class="cn(listSwipeActionClassName, listSwipeActionToneClassNames[action.tone ?? 'default'])"
        @click="press(action)"
      >
        <component :is="action.icon" v-if="action.icon" /><span>{{ action.label }}</span>
      </button>
    </div>
    <div
      v-if="trailingActions.length > 0"
      ref="trail"
      data-slot="list-trailing-actions"
      :class="cn(listSwipeActionsClassName, listSwipeEndActionsClassName)"
      @focusin="offset = -measureTrail()"
      @focusout="onActionBlur"
    >
      <button
        v-for="action in trailingActions"
        :key="action.label"
        type="button"
        data-slot="list-swipe-action"
        :data-tone="action.tone ?? 'default'"
        :class="cn(listSwipeActionClassName, listSwipeActionToneClassNames[action.tone ?? 'default'])"
        @click="press(action)"
      >
        <component :is="action.icon" v-if="action.icon" /><span>{{ action.label }}</span>
      </button>
    </div>
    <div
      data-slot="list-swipe-foreground"
      :style="offset !== 0 ? { transform: `translate3d(${offset}px, 0, 0)` } : undefined"
      :class="cn('relative rounded-[inherit] bg-background-surface touch-pan-y', !dragging && 'transition-transform duration-fast ease-standard motion-reduce:transition-none')"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="finish"
      @pointercancel="finish"
      @click.capture="onClickCapture"
    >
      <slot />
    </div>
  </div>
</template>
