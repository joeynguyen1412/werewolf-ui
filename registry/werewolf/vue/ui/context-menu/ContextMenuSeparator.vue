<script setup lang="ts">
import { DropdownMenuSeparator, type DropdownMenuClassProps } from "@/registry/werewolf/vue/ui/dropdown-menu"
const props = defineProps<DropdownMenuClassProps>()
</script>

<template>
  <DropdownMenuSeparator v-bind="props" data-slot="context-menu-separator">
    <template v-for="(_, name) in $slots" #[name]="scope"><slot :name="name" v-bind="scope ?? {}" /></template>
  </DropdownMenuSeparator>
</template>
