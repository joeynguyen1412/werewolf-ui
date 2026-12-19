<script setup lang="ts">
import { SelectRoot } from "reka-ui"

import type { SelectProps } from "."

const { defaultValue, defaultOpen = false, required, disabled, name, dir } = defineProps<SelectProps>()
const value = defineModel<string | undefined>("value", { default: undefined })
const open = defineModel<boolean | undefined>("open", { default: undefined })
</script>

<template>
  <SelectRoot
    v-model="value"
    v-model:open="open"
    :default-value="defaultValue"
    :default-open="defaultOpen"
    :required="required"
    :disabled="disabled"
    :name="name"
    :dir="dir"
  >
    <slot />
  </SelectRoot>
</template>
