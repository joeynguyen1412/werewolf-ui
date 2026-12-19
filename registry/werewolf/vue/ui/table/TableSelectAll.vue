<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch, type ComponentPublicInstance } from "vue"

import { Checkbox } from "@/registry/werewolf/vue/ui/checkbox"
import type { TableSelectCheckboxProps } from "."
import { useTableSelection } from "./use-selection"

const { disabled, class: className } = defineProps<TableSelectCheckboxProps>()
const { value, setValue, rows, selectAll } = useTableSelection("TableSelectAll")
const box = ref<ComponentPublicInstance | null>(null)
// The box renders a fragment (the button and its hidden form input), so $el can be the text node before the button.
function element(instance: ComponentPublicInstance | null) {
  let node: Node | null = (instance?.$el as Node | undefined) ?? null
  while (node && !(node instanceof HTMLElement)) node = node.nextSibling
  return node
}
watch(box, (instance) => (selectAll.value = element(instance)))
onBeforeUnmount(() => (selectAll.value = null))

// Every row on screen picked: on. Some: partly on. A press on partly on picks the rest, a press on on clears them.
const checked = computed(() => {
  const onScreen = [...rows.value.keys()]
  const picked = onScreen.filter((v) => value.value.includes(v)).length
  return onScreen.length > 0 && picked === onScreen.length ? true : picked > 0 ? ("indeterminate" as const) : false
})
function toggle() {
  const onScreen = [...rows.value.keys()]
  setValue(checked.value === true ? value.value.filter((v) => !rows.value.has(v)) : [...value.value, ...onScreen.filter((v) => !value.value.includes(v))])
}
</script>

<template>
  <Checkbox
    ref="box"
    data-slot="table-select-all"
    aria-label="Select all rows"
    :checked="checked"
    :disabled="disabled || rows.size === 0"
    :class="className"
    @update:checked="toggle"
  />
</template>
