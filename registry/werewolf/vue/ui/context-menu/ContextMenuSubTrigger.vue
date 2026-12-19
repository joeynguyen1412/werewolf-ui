<script setup lang="ts">
import { DropdownMenuSubTrigger, type DropdownMenuSubTriggerProps } from "@/registry/werewolf/vue/ui/dropdown-menu"
const props = defineProps<DropdownMenuSubTriggerProps>()
</script>

<template>
  <DropdownMenuSubTrigger v-bind="props" data-slot="context-menu-sub-trigger">
    <template v-for="(_, name) in $slots" #[name]="scope"><slot :name="name" v-bind="scope ?? {}" /></template>
  </DropdownMenuSubTrigger>
</template>
