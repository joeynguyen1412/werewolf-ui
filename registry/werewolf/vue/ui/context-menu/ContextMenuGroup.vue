<script setup lang="ts">
import { DropdownMenuGroup } from "@/registry/werewolf/vue/ui/dropdown-menu"
</script>

<template>
  <DropdownMenuGroup data-slot="context-menu-group">
    <template v-for="(_, name) in $slots" #[name]="scope"><slot :name="name" v-bind="scope ?? {}" /></template>
  </DropdownMenuGroup>
</template>
