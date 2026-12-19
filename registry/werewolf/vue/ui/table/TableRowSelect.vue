<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from "vue"

import { Checkbox } from "@/registry/werewolf/vue/ui/checkbox"
import type { TableRowSelectProps } from "."
import { useTableSelection } from "./use-selection"

// The row's checkbox. Its row takes the muted accent through :has() on TableRow, so TableRow needs no prop.
const { value: rowValue, label, disabled, class: className } = defineProps<TableRowSelectProps>()
const { value, setValue, register } = useTableSelection("TableRowSelect")
let unregister: (() => void) | undefined
onMounted(() => {
  unregister = register(rowValue, label)
})
watch([() => rowValue, () => label], ([nextValue, nextLabel]) => {
  unregister?.()
  unregister = register(nextValue, nextLabel)
})
onBeforeUnmount(() => unregister?.())
const checked = computed(() => value.value.includes(rowValue))
</script>

<template>
  <Checkbox
    data-slot="table-row-select"
    :aria-label="`Select ${label}`"
    :checked="checked"
    :disabled="disabled"
    :class="className"
    @update:checked="(next) => setValue(next === true ? [...value, rowValue] : value.filter((v) => v !== rowValue))"
  />
</template>
