<script setup lang="ts">
import { DropdownMenuCheckboxItem } from "@/registry/werewolf/vue/ui/dropdown-menu"
</script>

<template>
  <DropdownMenuCheckboxItem data-slot="context-menu-checkbox-item">
    <template v-for="(_, name) in $slots" #[name]="scope"><slot :name="name" v-bind="scope ?? {}" /></template>
  </DropdownMenuCheckboxItem>
</template>
