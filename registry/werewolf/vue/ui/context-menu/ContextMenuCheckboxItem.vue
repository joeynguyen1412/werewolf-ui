<script setup lang="ts">
import { DropdownMenuCheckboxItem, type DropdownMenuCheckboxItemProps } from "@/registry/werewolf/vue/ui/dropdown-menu"

const { disabled, textValue, class: className } = defineProps<Omit<DropdownMenuCheckboxItemProps, "checked">>()
const checked = defineModel<boolean | "indeterminate" | undefined>("checked", { default: undefined })
const emit = defineEmits<{ select: [event: Event] }>()
</script>

<template>
  <DropdownMenuCheckboxItem
    v-model:checked="checked"
    :disabled="disabled"
    :text-value="textValue"
    :class="className"
    data-slot="context-menu-checkbox-item"
    @select="emit('select', $event)"
  >
    <template v-for="(_, name) in $slots" #[name]="scope"><slot :name="name" v-bind="scope ?? {}" /></template>
  </DropdownMenuCheckboxItem>
</template>
