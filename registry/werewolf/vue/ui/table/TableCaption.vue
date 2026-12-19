<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { tableCaptionClassName, type TablePartProps } from "."

const { class: className } = defineProps<TablePartProps>()
</script>

<template>
  <caption data-slot="table-caption" :class="cn(tableCaptionClassName, className)"><slot /></caption>
</template>
