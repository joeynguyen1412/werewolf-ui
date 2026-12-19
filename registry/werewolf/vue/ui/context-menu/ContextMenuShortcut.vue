<script setup lang="ts">
import { DropdownMenuShortcut, type DropdownMenuClassProps } from "@/registry/werewolf/vue/ui/dropdown-menu"
const props = defineProps<DropdownMenuClassProps>()
</script>

<template>
  <DropdownMenuShortcut v-bind="props" data-slot="context-menu-shortcut">
    <template v-for="(_, name) in $slots" #[name]="scope"><slot :name="name" v-bind="scope ?? {}" /></template>
  </DropdownMenuShortcut>
</template>
