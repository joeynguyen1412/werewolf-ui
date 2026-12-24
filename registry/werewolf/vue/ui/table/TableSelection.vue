<script setup lang="ts">
import { computed, provide, ref, shallowRef, watch } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { tableSelectionClassName, tableSelectionCountText, tableSelectionKey, type TableSelectionProps } from "."

const { defaultValue = [], class: className } = defineProps<TableSelectionProps>()
const inner = ref<string[]>([...defaultValue])
/** Values of the picked rows, with v-model:value. */
const model = defineModel<string[] | undefined>("value", { default: undefined })
// Once the app holds the value, the own copy lets go of it, so setting it back to undefined clears the control.
watch(
  model,
  (next) => {
    if (next !== undefined) inner.value = []
  },
  { flush: "sync" },
)
const value = computed(() => model.value ?? inner.value)

const rows = shallowRef(new Map<string, string>())
function register(rowValue: string, label: string) {
  rows.value = new Map(rows.value).set(rowValue, label)
  return () => {
    const next = new Map(rows.value)
    next.delete(rowValue)
    rows.value = next
  }
}
const selectAll = ref<HTMLElement | null>(null)

provide(tableSelectionKey, {
  value,
  setValue: (next) => {
    if (model.value === undefined) inner.value = next
    model.value = next
  },
  rows,
  register,
  selectAll,
})
</script>

<template>
  <div data-slot="table-selection" :class="cn(tableSelectionClassName, className)">
    <slot />
    <!-- Persistent, so a count that changes is read out; a region that mounts with its text often is not. -->
    <p role="status" class="sr-only">{{ value.length > 0 && rows.size > 0 ? tableSelectionCountText(value.length, rows.size) : "" }}</p>
  </div>
</template>
