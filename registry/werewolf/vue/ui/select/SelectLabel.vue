<script setup lang="ts">
import { SelectLabel } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { selectLabelClassName, type SelectPartProps } from "."

const { class: className } = defineProps<SelectPartProps>()
</script>

<template>
  <SelectLabel data-slot="select-label" :class="cn(selectLabelClassName, className)"><slot /></SelectLabel>
</template>
