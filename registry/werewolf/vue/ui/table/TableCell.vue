<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { tableCellVariants, type CellProps } from "."

const { align, numeric, fit, class: className } = defineProps<CellProps>()
</script>

<template>
  <td data-slot="table-cell" :class="cn(tableCellVariants({ align, numeric, fit }), className)"><slot /></td>
</template>
