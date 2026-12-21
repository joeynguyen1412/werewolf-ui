<script setup lang="ts">
import { DropdownMenuRadioGroup } from "@/registry/werewolf/vue/ui/dropdown-menu"

const value = defineModel<string | undefined>("value", { default: undefined })
</script>

<template>
  <DropdownMenuRadioGroup v-model:value="value" data-slot="context-menu-radio-group">
    <template v-for="(_, name) in $slots" #[name]="scope"><slot :name="name" v-bind="scope ?? {}" /></template>
  </DropdownMenuRadioGroup>
</template>
