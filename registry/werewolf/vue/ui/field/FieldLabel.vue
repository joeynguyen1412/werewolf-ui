<script setup lang="ts">
import { inject } from "vue"

import { Label } from "@/registry/werewolf/vue/ui/label"
import { fieldKey, type FieldLabelProps } from "."

const { optional = false, ...rest } = defineProps<FieldLabelProps>()
const field = inject(fieldKey)
if (!field) throw new Error("FieldLabel must be inside a Field")
</script>

<template>
  <Label
    data-slot="field-label"
    v-bind="rest"
    :for="field.id"
    :disabled="field.disabled"
    :required="field.required"
    :optional="field.required ? false : optional"
  >
    <template v-if="$slots['leading-icon']" #leading-icon><slot name="leading-icon" /></template>
    <template v-if="$slots.tooltip" #tooltip><slot name="tooltip" /></template>
    <slot />
  </Label>
</template>
