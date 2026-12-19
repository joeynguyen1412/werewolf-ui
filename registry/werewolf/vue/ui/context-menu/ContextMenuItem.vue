<script setup lang="ts">
import { DropdownMenuItem, type DropdownMenuItemProps } from "@/registry/werewolf/vue/ui/dropdown-menu"
const props = defineProps<DropdownMenuItemProps>()
</script>

<template>
  <DropdownMenuItem v-bind="props" data-slot="context-menu-item">
    <template v-for="(_, name) in $slots" #[name]="scope"><slot :name="name" v-bind="scope ?? {}" /></template>
  </DropdownMenuItem>
</template>
