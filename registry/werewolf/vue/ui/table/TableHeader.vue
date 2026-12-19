<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { tableHeaderClassName, type TablePartProps } from "."

const { class: className } = defineProps<TablePartProps>()
</script>

<template>
  <thead data-slot="table-header" :class="cn(tableHeaderClassName, className)"><slot /></thead>
</template>
