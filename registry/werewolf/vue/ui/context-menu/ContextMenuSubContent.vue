<script setup lang="ts">
import { DropdownMenuSubContent, type DropdownMenuSubContentProps } from "@/registry/werewolf/vue/ui/dropdown-menu"
const props = defineProps<DropdownMenuSubContentProps>()
</script>

<template>
  <DropdownMenuSubContent v-bind="props" data-slot="context-menu-sub-content">
    <template v-for="(_, name) in $slots" #[name]="scope"><slot :name="name" v-bind="scope ?? {}" /></template>
  </DropdownMenuSubContent>
</template>
