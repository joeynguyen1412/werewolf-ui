<script setup lang="ts">
import { computed, nextTick, ref, type ComponentPublicInstance } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Reveal } from "@/registry/werewolf/vue/lib/reveal"
import { Button } from "@/registry/werewolf/vue/ui/button"
import {
  tableSelectionActionsClassName,
  tableSelectionBarClassName,
  tableSelectionCountClassName,
  tableSelectionCountText,
  tableSelectionNamesClassName,
  tableSelectionRevealClassName,
  tableSelectionSummaryClassName,
  type TableSelectionBarProps,
} from "."
import { useTableSelection } from "./use-selection"

// Shows only while a row is picked: the count, the names in the order they were picked, then Select all, the app's
// actions (the default slot) and Clear selection. Focus moves before a button it pressed goes away.
const { max = 3, class: className } = defineProps<TableSelectionBarProps>()
const { value, setValue, rows, selectAll: selectAllBox } = useTableSelection("TableSelectionBar")
const clearButton = ref<ComponentPublicInstance | null>(null)

const names = computed(() => value.value.flatMap((v) => (rows.value.has(v) ? [rows.value.get(v)!] : [])))
const shown = computed(() => names.value.slice(0, max))
const more = computed(() => value.value.length - shown.value.length)
const allPicked = computed(() => [...rows.value.keys()].every((v) => value.value.includes(v)))

async function selectAll() {
  setValue([...value.value, ...[...rows.value.keys()].filter((v) => !value.value.includes(v))])
  await nextTick()
  ;(clearButton.value?.$el as HTMLElement | undefined)?.focus()
}
async function clear() {
  setValue([])
  await nextTick()
  selectAllBox.value?.focus()
}
</script>

<template>
  <!-- Rows register once they mount, so the server and the first render show no bar. -->
  <Reveal v-if="rows.size > 0" :open="value.length > 0" :class="tableSelectionRevealClassName">
    <div data-slot="table-selection-bar" :class="cn(tableSelectionBarClassName, className)">
      <div :class="tableSelectionSummaryClassName">
        <p :class="tableSelectionCountClassName">{{ tableSelectionCountText(value.length, rows.size) }}</p>
        <p data-slot="table-selection-names" :class="tableSelectionNamesClassName">
          <span data-slot="table-selection-list" class="truncate">{{ shown.join(", ") }}</span>
          <span v-if="more > 0" data-slot="table-selection-more" class="shrink-0">+{{ more }}<span class="sr-only"> more</span></span>
        </p>
      </div>
      <div :class="tableSelectionActionsClassName">
        <Button v-if="!allPicked" variant="ghost" size="sm" @click="selectAll">Select all</Button>
        <slot />
        <Button ref="clearButton" variant="ghost" size="sm" @click="clear">Clear selection</Button>
      </div>
    </div>
  </Reveal>
</template>
