<script setup lang="ts">
import { DropdownMenuPortal } from "@/registry/werewolf/vue/ui/dropdown-menu"

const props = defineProps<{ to?: string | HTMLElement; disabled?: boolean; forceMount?: boolean }>()
</script>

<template>
  <DropdownMenuPortal v-bind="props"><slot /></DropdownMenuPortal>
</template>
