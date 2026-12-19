<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { tableToolbarClassName, type TablePartProps } from "."

const { class: className } = defineProps<TablePartProps>()
</script>

<template>
  <div data-slot="table-toolbar" :class="cn(tableToolbarClassName, className)"><slot /></div>
</template>
