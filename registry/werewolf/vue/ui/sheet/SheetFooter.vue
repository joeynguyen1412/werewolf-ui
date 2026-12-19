<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { sheetFooterClassName, type SheetPartProps } from "."

const { class: className } = defineProps<SheetPartProps>()
</script>

<template>
  <div data-slot="sheet-footer" :class="cn('shrink-0', sheetFooterClassName, className)"><slot /></div>
</template>
