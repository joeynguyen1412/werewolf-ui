<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { dialogHeaderClassName } from "@/registry/werewolf/vue/ui/dialog"
import type { SheetPartProps } from "."

const { class: className } = defineProps<SheetPartProps>()
</script>

<template>
  <div data-slot="sheet-header" :class="cn('shrink-0', dialogHeaderClassName, className)"><slot /></div>
</template>
