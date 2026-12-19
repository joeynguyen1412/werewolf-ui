<script setup lang="ts">
import { SelectItem, SelectItemIndicator, SelectItemText } from "reka-ui"
import { IconCheck } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { selectIndicatorClassName, selectItemClassName, type SelectItemProps } from "."

const { value, disabled, textValue, class: className } = defineProps<SelectItemProps>()
</script>

<template>
  <SelectItem data-slot="select-item" :value="value" :disabled="disabled" :text-value="textValue" :class="cn(selectItemClassName, className)">
    <SelectItemText><slot /></SelectItemText>
    <SelectItemIndicator data-slot="select-indicator" :class="selectIndicatorClassName"><IconCheck :size="16" /></SelectItemIndicator>
  </SelectItem>
</template>
