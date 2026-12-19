<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { tableRowClassName, type TableRowProps } from "."

const { selected = false, class: className } = defineProps<TableRowProps>()
</script>

<template>
  <tr data-slot="table-row" :data-selected="selected ? '' : undefined" :class="cn(tableRowClassName, className)"><slot /></tr>
</template>
