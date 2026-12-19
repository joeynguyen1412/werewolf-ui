<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { tableFooterClassName, type TablePartProps } from "."

const { class: className } = defineProps<TablePartProps>()
</script>

<template>
  <tfoot data-slot="table-footer" :class="cn(tableFooterClassName, className)"><slot /></tfoot>
</template>
