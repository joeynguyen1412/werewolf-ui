<script setup lang="ts">
import { DropdownMenuRadioGroup } from "reka-ui"

// The chosen item, with v-model:value.
const value = defineModel<string>("value")
</script>

<template>
  <DropdownMenuRadioGroup v-model="value" data-slot="dropdown-menu-radio-group"><slot /></DropdownMenuRadioGroup>
</template>
