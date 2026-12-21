<script setup lang="ts">
import { computed, inject, onBeforeUnmount, ref, watch } from "vue"
import { IconGripVertical } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  fillSortableListLabel,
  sortableListContentClassName,
  sortableListHandleClassName,
  sortableListItemClassName,
  sortableListItemSizeClassNames,
  sortableListKey,
  type SortableListItemProps,
} from "."

const { value, label, disabled: itemDisabled, class: className } = defineProps<SortableListItemProps>()
defineSlots<{ default?(): unknown }>()
const injected = inject(sortableListKey, null)
if (!injected) throw new Error("SortableListItem must be used inside SortableList")
const list = injected
const disabled = computed(() => list.value.disabled || itemDisabled === true)
const index = computed(() => list.value.order.indexOf(value))
const dragging = computed(() => list.value.dragFrom === index.value || list.value.grabbed === value)
const offset = computed(() => list.value.offsetFor(index.value))
const row = ref<HTMLLIElement | null>(null)
watch(
  [row, () => value],
  ([element, currentValue], _prev, onCleanup) => {
    list.value.register(currentValue, element)
    onCleanup(() => list.value.register(currentValue, null))
  },
  { immediate: true },
)
</script>

<template>
  <li
    ref="row"
    data-slot="sortable-list-item"
    :data-dragging="dragging || undefined"
    :data-disabled="disabled || undefined"
    :class="cn(sortableListItemClassName, sortableListItemSizeClassNames[list.size], className)"
    :style="offset ? { translate: `0 ${offset}px` } : undefined"
  >
    <button
      type="button"
      data-slot="sortable-list-handle"
      :data-dragging="dragging || undefined"
      :disabled="disabled"
      :aria-label="fillSortableListLabel(list.labels.handle, { label })"
      :aria-describedby="list.instructionsId"
      :aria-pressed="list.grabbed === value"
      :class="sortableListHandleClassName"
      @keydown="(event) => list.onHandleKeydown(value, label, event)"
      @blur="list.onHandleBlur(value, label)"
      @pointerdown="(event) => list.onHandlePointerdown(value, label, event)"
    >
      <IconGripVertical :size="16" aria-hidden="true" />
    </button>
    <div data-slot="sortable-list-content" :class="sortableListContentClassName"><slot>{{ label }}</slot></div>
  </li>
</template>
