<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { tableActionsClassName, type TablePartProps } from "."

const { class: className } = defineProps<TablePartProps>()
</script>

<template>
  <div data-slot="table-actions" :class="cn(tableActionsClassName, className)"><slot /></div>
</template>
