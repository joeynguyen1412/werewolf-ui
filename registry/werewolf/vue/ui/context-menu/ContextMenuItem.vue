<script setup lang="ts">
import { DropdownMenuItem, type DropdownMenuItemProps } from "@/registry/werewolf/vue/ui/dropdown-menu"
const props = defineProps<DropdownMenuItemProps>()
const emit = defineEmits<{ select: [event: Event] }>()
</script>

<template>
  <DropdownMenuItem v-bind="props" data-slot="context-menu-item" @select="emit('select', $event)">
    <template v-for="(_, name) in $slots" #[name]="scope"><slot :name="name" v-bind="scope ?? {}" /></template>
  </DropdownMenuItem>
</template>
