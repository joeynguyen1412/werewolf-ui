<script setup lang="ts">
import { DropdownMenuLabel, type DropdownMenuLabelProps } from "@/registry/werewolf/vue/ui/dropdown-menu"
const props = defineProps<DropdownMenuLabelProps>()
</script>

<template>
  <DropdownMenuLabel v-bind="props" data-slot="context-menu-label">
    <template v-for="(_, name) in $slots" #[name]="scope"><slot :name="name" v-bind="scope ?? {}" /></template>
  </DropdownMenuLabel>
</template>
