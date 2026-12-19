<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { tableBodyClassName, type TablePartProps } from "."

const { class: className } = defineProps<TablePartProps>()
</script>

<template>
  <tbody data-slot="table-body" :class="cn(tableBodyClassName, className)"><slot /></tbody>
</template>
