<script setup lang="ts">
import { DropdownMenuSub, type DropdownMenuSubProps } from "@/registry/werewolf/vue/ui/dropdown-menu"

const { defaultOpen } = defineProps<Omit<DropdownMenuSubProps, "open">>()
const open = defineModel<boolean | undefined>("open", { default: undefined })
</script>

<template>
  <DropdownMenuSub v-model:open="open" :default-open="defaultOpen"><slot /></DropdownMenuSub>
</template>
