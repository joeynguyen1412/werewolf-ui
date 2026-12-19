<script setup lang="ts">
import { DropdownMenuRadioGroup } from "@/registry/werewolf/vue/ui/dropdown-menu"
</script>

<template>
  <DropdownMenuRadioGroup data-slot="context-menu-radio-group">
    <template v-for="(_, name) in $slots" #[name]="scope"><slot :name="name" v-bind="scope ?? {}" /></template>
  </DropdownMenuRadioGroup>
</template>
