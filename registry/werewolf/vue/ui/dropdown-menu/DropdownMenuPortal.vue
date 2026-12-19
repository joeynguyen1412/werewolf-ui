<script setup lang="ts">
import { DropdownMenuPortal } from "reka-ui"

const { to, disabled } = defineProps<{ to?: string | HTMLElement; disabled?: boolean }>()
</script>

<template>
  <DropdownMenuPortal :to="to" :disabled="disabled"><slot /></DropdownMenuPortal>
</template>
