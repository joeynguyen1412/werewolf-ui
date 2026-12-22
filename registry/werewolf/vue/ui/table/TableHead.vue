<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { MarkSwap } from "@/registry/werewolf/vue/lib/mark-swap"
import { SORT_ICONS, tableHeadVariants, tableSortButtonClassName, type TableHeadProps } from "."

// Column headers default to scope="col", so screen readers read them with each cell. aria-sort only on the column
// the table is sorted by.
const { align, numeric, fit, scope = "col", sortDirection, sortable = false, class: className } = defineProps<TableHeadProps>()
const emit = defineEmits<{ sort: [] }>()
</script>

<template>
  <th
    data-slot="table-head"
    :scope="scope"
    :aria-sort="sortDirection && sortDirection !== 'none' ? sortDirection : undefined"
    :class="cn(tableHeadVariants({ align, numeric, fit }), className)"
  >
    <button v-if="sortable" type="button" data-slot="table-sort" :class="tableSortButtonClassName" @click="emit('sort')">
      <slot />
      <MarkSwap :mark="sortDirection ?? 'none'"><component :is="SORT_ICONS[sortDirection ?? 'none']" :size="16" aria-hidden="true" /></MarkSwap>
    </button>
    <slot v-else />
  </th>
</template>
