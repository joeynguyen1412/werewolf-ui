<script setup lang="ts">
import { DropdownMenuRadioItem, type DropdownMenuRadioItemProps } from "@/registry/werewolf/vue/ui/dropdown-menu"
const props = defineProps<DropdownMenuRadioItemProps>()
</script>

<template>
  <DropdownMenuRadioItem v-bind="props" data-slot="context-menu-radio-item">
    <template v-for="(_, name) in $slots" #[name]="scope"><slot :name="name" v-bind="scope ?? {}" /></template>
  </DropdownMenuRadioItem>
</template>
