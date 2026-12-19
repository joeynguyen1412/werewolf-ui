<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { tableEmptyClassName, type TableEmptyProps } from "."

// Goes in TableBody in place of the rows: "No members match your search."
const { colspan, class: className } = defineProps<TableEmptyProps>()
</script>

<template>
  <tr data-slot="table-empty">
    <td :colspan="colspan" :class="cn(tableEmptyClassName, className)"><slot /></td>
  </tr>
</template>
