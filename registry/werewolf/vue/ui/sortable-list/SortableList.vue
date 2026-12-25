<script setup lang="ts">
import { Comment, Fragment, Text, cloneVNode, computed, nextTick, onBeforeUnmount, onBeforeUpdate, onUpdated, provide, ref, shallowRef, useId, watch, type VNode } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { useAgentControl, type AgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import SortableListItem from "./SortableListItem.vue"
import {
  defaultSortableListLabels,
  fillSortableListLabel,
  moveValue,
  putBack,
  resolveOrder,
  sortableListKey,
  sortableListListClassName,
  sortableListRootClassName,
  sortableReorderOffset,
  sortableReorderTarget,
  type SortableDrag,
  type SortableListProps,
} from "."

const { label, value, defaultValue, size = "md", disabled = false, labels, class: className } = defineProps<SortableListProps>()
const emit = defineEmits<{ "update:value": [value: string[]] }>()
const slots = defineSlots<{ default?: () => VNode[] }>()
// Slots are not reactive: new slot content only re-renders this component. The version lets what reads the slot outside
// that render (a computed, a child) follow it.
const slotVersion = shallowRef(0)
onBeforeUpdate(() => {
  slotVersion.value++
})
const instructionsId = useId()

function flatten(nodes: VNode[]): VNode[] {
  return nodes.flatMap((node) =>
    node.type === Fragment
      ? flatten(node.children as VNode[])
      : node.type === Comment || (node.type === Text && !String(node.children).trim())
        ? []
        : [node],
  )
}
const itemNodes = () => {
  void slotVersion.value
  return flatten(slots.default?.() ?? []).filter((node) => node.type === SortableListItem && typeof node.props?.value === "string")
}
// Avoid invoking slots.default during setup; resolveOrder appends any present items not in inner.
const inner = ref<readonly string[]>(defaultValue ?? [])
const words = computed(() => ({ ...defaultSortableListLabels, ...labels }))
const announcement = ref("")
// asked: whether a move was asked of the app since the pick up, which Escape then has to take back.
const grab = ref<{ value: string; label: string; origin: string[]; asked: boolean } | null>(null)
const drag = ref<SortableDrag | null>(null)
let shift = 0
// The running pointer drag: its row, the order it was measured in, and how to stop following the pointer.
let pointerDrag: { value: string; label: string; order: string; stop: () => void } | null = null
const elements = new Map<string, HTMLLIElement>()
let moving = false
// Where the dropped row was on screen when the pointer lifted, so it can glide into its slot instead of jumping.
let settle: { value: string; top: number } | null = null

const present = () => itemNodes().map((node) => node.props!.value as string)
const order = () => resolveOrder(value ?? inner.value, present())

// handle: the one the person moved with a key. Its focus comes back here, which may scroll to follow the row, ahead of the
// restore that never scrolls.
function commit(next: string[], handle?: EventTarget | null) {
  if (value === undefined) inner.value = next
  emit("update:value", next)
  if (!handle) return
  void nextTick(() => {
    ;(handle as HTMLElement).focus()
    // Focus alone does not scroll to a handle that kept it while other rows moved.
    ;(handle as HTMLElement).scrollIntoView?.({ block: "nearest" })
  })
}
const position = (list: readonly string[], itemValue: string) => ({ position: list.indexOf(itemValue) + 1, total: list.length })
const say = (template: string, itemLabel: string, list: readonly string[], itemValue: string) => {
  announcement.value = fillSortableListLabel(template, { label: itemLabel, ...position(list, itemValue) })
}

function endPointerDrag() {
  pointerDrag?.stop()
  pointerDrag = null
  drag.value = null
}
onBeforeUnmount(endPointerDrag)

onUpdated(() => {
  // The dropped row eases from where the finger left it to its new slot. The other rows are already in place: their
  // slide offsets equal the reorder, so only the dragged row moves.
  const drop = settle
  if (!drop) return
  settle = null
  const element = elements.get(drop.value)
  if (!element) return
  const distance = drop.top - element.getBoundingClientRect().top
  if (Math.abs(distance) < 0.5) return
  // Start where the finger left the row, then let data-settling's translate transition carry it to its slot. Under
  // reduced motion the class adds no transition and the row is simply there.
  element.style.translate = `0 ${distance}px`
  element.getBoundingClientRect()
  element.dataset.settling = ""
  element.style.translate = ""
  const done = (event: Event) => {
    // Only the glide ends it: the lift's fill and shadow fade on their own timing.
    if (event.type === "transitionend" && (event as TransitionEvent).propertyName !== "translate") return
    delete element.dataset.settling
    element.removeEventListener("transitionend", done)
    element.removeEventListener("transitioncancel", done)
  }
  element.addEventListener("transitionend", done)
  element.addEventListener("transitioncancel", done)
})

function onHandleKeydown(itemValue: string, itemLabel: string, event: KeyboardEvent) {
  // One move at a time: keys wait while a pointer drags.
  if (drag.value) return
  const list = order()
  const index = list.indexOf(itemValue)
  if (!grab.value || grab.value.value !== itemValue) {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault()
      grab.value = { value: itemValue, label: itemLabel, origin: list, asked: false }
      say(words.value.pickedUp, itemLabel, list, itemValue)
    }
    return
  }
  const to =
    event.key === "ArrowDown" || event.key === "ArrowRight"
      ? Math.min(index + 1, list.length - 1)
      : event.key === "ArrowUp" || event.key === "ArrowLeft"
        ? Math.max(index - 1, 0)
        : event.key === "Home"
          ? 0
          : event.key === "End"
            ? list.length - 1
            : null
  if (to !== null) {
    event.preventDefault()
    if (to === index) return
    const next = moveValue(list, index, to)
    grab.value.asked = true
    commit(next, event.target)
    say(words.value.moved, itemLabel, next, itemValue)
    return
  }
  if (event.key === " " || event.key === "Enter") {
    event.preventDefault()
    grab.value = null
    say(words.value.dropped, itemLabel, list, itemValue)
  } else if (event.key === "Escape") {
    event.preventDefault()
    const { origin, asked } = grab.value
    const next = asked ? putBack(list, origin, itemValue) : list
    grab.value = null
    if (asked) commit(next, event.target)
    say(words.value.canceled, itemLabel, next, itemValue)
  }
}

// Focus leaving a picked-up handle drops it where it is.
function onHandleBlur(itemValue: string, itemLabel: string) {
  if (grab.value?.value !== itemValue || moving) return
  grab.value = null
  // A removed row's handle blurs too, and it has no position to announce.
  if (order().includes(itemValue)) say(words.value.dropped, itemLabel, order(), itemValue)
}

// Pointer reordering: the rows are measured when a drag starts, the pointer is followed, and the order changes when it lifts.
function onHandlePointerdown(itemValue: string, itemLabel: string, event: PointerEvent) {
  // A disabled button still gets pointer events. A second finger must not start a drag over the one that is running.
  if (event.button !== 0 || (event.currentTarget as HTMLButtonElement).disabled || grab.value || drag.value) return
  const list = order()
  const from = list.indexOf(itemValue)
  const boxes: DOMRect[] = []
  for (const entry of list) {
    const box = elements.get(entry)?.getBoundingClientRect()
    if (!box) return
    boxes.push(box)
  }
  const centers = boxes.map((box) => box.top + box.height / 2)
  const gap = boxes.length > 1 ? Math.max(boxes[1].top - (boxes[0].top + boxes[0].height), 0) : 0
  shift = boxes[from].height + gap
  const targetFor = (delta: number) => sortableReorderTarget(centers, from, centers[from] + delta)
  const handle = event.currentTarget as HTMLElement
  const startY = event.clientY
  const { pointerId } = event
  try {
    handle.setPointerCapture?.(pointerId)
  } catch {
    // Synthetic pointer events in headless tests may have no active pointer id to capture.
  }
  const move = (pointer: PointerEvent) => {
    if (pointer.pointerId !== pointerId) return
    const delta = pointer.clientY - startY
    drag.value = { from, to: targetFor(delta), delta }
  }
  const finish = (canceled: boolean, to = from) => {
    const dropped = elements.get(itemValue)
    if (dropped) settle = { value: itemValue, top: dropped.getBoundingClientRect().top }
    endPointerDrag()
    const next = to === from ? list : moveValue(list, from, to)
    if (to !== from) commit(next)
    say(canceled ? words.value.canceled : words.value.dropped, itemLabel, next, itemValue)
  }
  const up = (pointer: PointerEvent) => {
    if (pointer.pointerId === pointerId) finish(false, targetFor(pointer.clientY - startY))
  }
  const cancel = (pointer: PointerEvent) => {
    if (pointer.pointerId === pointerId) finish(true)
  }
  // On the window and before anything else: focus may be anywhere, and a dialog around the list must not close.
  const escape = (keyboard: KeyboardEvent) => {
    if (keyboard.key !== "Escape") return
    keyboard.preventDefault()
    keyboard.stopPropagation()
    finish(true)
  }
  handle.addEventListener("pointermove", move)
  handle.addEventListener("pointerup", up)
  handle.addEventListener("pointercancel", cancel)
  window.addEventListener("keydown", escape, true)
  const stop = () => {
    handle.removeEventListener("pointermove", move)
    handle.removeEventListener("pointerup", up)
    handle.removeEventListener("pointercancel", cancel)
    window.removeEventListener("keydown", escape, true)
  }
  pointerDrag = { value: itemValue, label: itemLabel, order: String(list), stop }
  // A row still gliding from the last drop stops gliding, so it follows the pointer with no lag.
  for (const element of elements.values()) delete element.dataset.settling
  drag.value = { from, to: from, delta: 0 }
  say(words.value.pickedUp, itemLabel, list, itemValue)
}

const context = computed(() => ({
    order: order(),
    size,
    disabled,
    grabbed: grab.value?.value ?? null,
    offsetFor: (index: number) => sortableReorderOffset(drag.value, index, shift),
    dragFrom: drag.value?.from ?? null,
    labels: words.value,
    instructionsId,
    register: (itemValue: string, element: HTMLLIElement | null) => {
      if (element) elements.set(itemValue, element)
      else elements.delete(itemValue)
    },
    onHandleKeydown,
    onHandleBlur,
    onHandlePointerdown,
}))
provide(sortableListKey, context)

// What a move was measured or started on can change under it: the app sets an order, adds or removes a row, or turns
// one off. A pointer drag then ends with nothing asked, and a picked-up row that cannot move is put down.
// This reads the context, which holds the order the rows are drawn in, so the slot is not read a second time.
const handleOff = (itemValue: string) => elements.get(itemValue)?.querySelector("button")?.disabled
watch(
  context,
  ({ order: rows }) => {
    if (pointerDrag && (String(rows) !== pointerDrag.order || handleOff(pointerDrag.value))) {
      const { value: dragged, label: draggedLabel } = pointerDrag
      endPointerDrag()
      if (rows.includes(dragged)) say(words.value.canceled, draggedLabel, rows, dragged)
    }
    const held = grab.value
    if (held && (!rows.includes(held.value) || handleOff(held.value))) {
      grab.value = null
      if (rows.includes(held.value)) say(words.value.dropped, held.label, rows, held.value)
    }
  },
  { flush: "post" },
)

const list = ref<HTMLUListElement | null>(null)
const itemProps = () => new Map(itemNodes().map((node) => [node.props!.value as string, node.props!]))
useAgentControl((): AgentControl => {
  const current = order()
  const byValue = itemProps()
  const labelOf = (itemValue: string) => (byValue.get(itemValue)?.label as string | undefined) ?? itemValue
  const isItemDisabled = (itemValue: string) => {
    const raw = byValue.get(itemValue)?.disabled
    return disabled || (raw !== undefined && raw !== false)
  }
  // A person moves only items whose handle is enabled, so disabled items can be passed but keep their order.
  const keepsDisabledOrder = (next: readonly string[]) => {
    const before = current.filter(isItemDisabled)
    const after = next.filter(isItemDisabled)
    return before.every((itemValue, index) => after[index] === itemValue)
  }
  const step = (name: unknown, by: -1 | 1) => {
    const key = String(name)
    const itemValue = current.includes(key) ? key : current.find((entry) => labelOf(entry) === key)
    if (itemValue === undefined) throw new Error(`No item ${key}.`)
    if (isItemDisabled(itemValue)) throw new Error(`${key} is disabled.`)
    const from = current.indexOf(itemValue)
    const to = from + by
    if (to < 0 || to >= current.length) throw new Error(`${key} is already ${by < 0 ? "first" : "last"}.`)
    commit(moveValue(current, from, to))
  }
  return {
    kind: "sortablelist",
    element: () => list.value,
    state: () => ({
      value: [...current],
      items: current.map((itemValue) => ({ value: itemValue, label: labelOf(itemValue), disabled: isItemDisabled(itemValue) })),
    }),
    actions: disabled
      ? {}
      : {
          moveUp: ({ value: name }) => step(name, -1),
          moveDown: ({ value: name }) => step(name, 1),
          setValue: ({ value: next }) => {
            if (!Array.isArray(next)) throw new Error("Give the order as a list of values.")
            const wanted = next.map(String)
            const complete = wanted.length === current.length && new Set(wanted).size === wanted.length && wanted.every((entry) => current.includes(entry))
            if (!complete) throw new Error(`Give each of the ${current.length} values once.`)
            if (!keepsDisabledOrder(wanted)) throw new Error("Disabled items keep their order.")
            commit(wanted)
          },
        },
  }
})

// Moving a row in the DOM can take focus from it, whether the move was the person's or the app's. Rows renders just
// before the rows move, and focus goes back once they are on screen. No list element means the server.
function keepFocus() {
  if (!list.value?.contains(document.activeElement)) return
  const focused = document.activeElement as HTMLElement
  moving = true
  void nextTick(() => {
    moving = false
    focused.focus({ preventScroll: true })
  })
}

// The rows in the current order, keyed by itemValue so reordering moves DOM nodes instead of patching props in place.
const Rows = () => {
  keepFocus()
  const byValue = new Map(itemNodes().map((node) => [node.props!.value as string, node]))
  return order().map((itemValue) => {
    const node = byValue.get(itemValue)
    // Never the node's own key: the compiler gives v-if branches the same ones in every turn of a v-for.
    return node ? cloneVNode(node, { key: itemValue }) : undefined
  })
}
</script>

<template>
  <div data-slot="sortable-list" :data-size="size" :class="cn(sortableListRootClassName, className)">
    <ul ref="list" :aria-label="label" data-slot="sortable-list-list" :data-disabled="disabled || undefined" :data-sorting="drag ? true : undefined" :class="sortableListListClassName">
      <Rows />
    </ul>
    <span :id="instructionsId" hidden>{{ words.instructions }}</span>
    <span role="status" aria-live="assertive" aria-atomic="true" class="sr-only">{{ announcement }}</span>
  </div>
</template>
