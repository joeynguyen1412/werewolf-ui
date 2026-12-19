<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import Label from "./Label.vue"
import {
  choiceLabelColorClassName,
  labelDescriptionClassName,
  labelRowClassName,
  labelRowControlClassName,
  labelRowSizeClassName,
  labelRowTextClassName,
  type LabelRowProps,
} from "."

// A checkbox, radio or switch with its label after it and an optional description under it. The description sits
// outside the <label>, so it describes the control instead of joining its name.
const { id, label, description, descriptionId, required, requiredText, disabled, size = "md", class: className } = defineProps<LabelRowProps>()
const slots = defineSlots<{ default(): unknown; label?(): unknown; description?(): unknown }>()
</script>

<template>
  <div data-slot="label-row" :class="cn(labelRowClassName, labelRowSizeClassName[size], className)">
    <span :class="labelRowControlClassName"><slot /></span>
    <div :class="labelRowTextClassName">
      <Label :for="id" :required="required" :required-text="requiredText" :disabled="disabled" :class="cn(choiceLabelColorClassName, labelRowSizeClassName[size] || undefined)">
        <slot name="label">{{ label }}</slot>
      </Label>
      <p v-if="slots.description || description" :id="descriptionId" data-slot="label-description" :class="cn(labelDescriptionClassName, labelRowSizeClassName[size])">
        <slot name="description">{{ description }}</slot>
      </p>
    </div>
  </div>
</template>
