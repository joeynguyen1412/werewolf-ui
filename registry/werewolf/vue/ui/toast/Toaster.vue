<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide } from "vue"

import ToasterGroup from "./ToasterGroup.vue"
import { DEFAULT_LABELS, TOAST_POSITIONS, mountedToasters, toastLabelsKey, toastRecords, type ToasterProps } from "."

// Mount one Toaster at the root of the app. F8 moves focus to the toasts. Toasts shown with state go in its slot.
defineOptions({ inheritAttrs: false })
const { position = "bottom-right", stack = true, maxVisible = 3, labels, label, class: className } = defineProps<ToasterProps>()
defineSlots<{ default?(): unknown }>()

const words = computed(() => ({ region: labels?.region ?? DEFAULT_LABELS.region, dismiss: labels?.dismiss ?? DEFAULT_LABELS.dismiss }))
provide(toastLabelsKey, words)

// Only the first mounted Toaster shows the toast() toasts.
const self = {}
onMounted(() => (mountedToasters.value = [...mountedToasters.value, self]))
onBeforeUnmount(() => (mountedToasters.value = mountedToasters.value.filter((t) => t !== self)))
const shown = computed(() => (mountedToasters.value[0] === self ? toastRecords.value : []))

// The Toaster's own position always has a list, for its slot and the F8 hotkey. A toast() call that picks another
// position adds a list there for as long as it has toasts.
const positions = computed(() => {
  const used = new Set(shown.value.map((record) => record.position ?? position))
  return TOAST_POSITIONS.filter((p) => p === position || used.has(p))
})
</script>

<template>
  <ToasterGroup
    v-for="p in positions"
    :key="p"
    v-bind="$attrs"
    :position="p"
    :stack="stack"
    :max-visible="maxVisible"
    :words="words"
    :label="label"
    :class="className"
    :shown="shown.filter((record) => (record.position ?? position) === p)"
  >
    <slot v-if="p === position" />
  </ToasterGroup>
</template>
