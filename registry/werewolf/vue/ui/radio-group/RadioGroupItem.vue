<script setup lang="ts">
import { computed, inject, useId } from "vue"
import { RadioGroupIndicator, RadioGroupItem } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { LabelRow } from "@/registry/werewolf/vue/ui/label"
import {
  radioGroupCardClassName,
  radioGroupIndicatorClassName,
  radioGroupItemClassName,
  radioGroupKey,
  type RadioGroupItemProps,
} from "."

const { value, label, description, disabled, id: idProp, ariaDescribedby, class: className } = defineProps<RadioGroupItemProps>()
const slots = defineSlots<{ label?(): unknown; description?(): unknown }>()
const group = inject(
  radioGroupKey,
  computed(() => ({ disabled: false, variant: "default" as const })),
)
const generatedId = useId()
const descriptionId = useId()
const labelled = computed(() => Boolean(label) || Boolean(slots.label))
const described = computed(() => labelled.value && (Boolean(description) || Boolean(slots.description)))
const id = computed(() => idProp ?? (labelled.value ? generatedId : undefined))
const describedBy = computed(() => [ariaDescribedby, described.value ? descriptionId : undefined].filter(Boolean).join(" ") || undefined)
</script>

<template>
  <LabelRow
    v-if="labelled"
    :id="id!"
    :label="label"
    :description="description"
    :description-id="descriptionId"
    :disabled="group.disabled || disabled"
    :class="cn(group.variant === 'card' && radioGroupCardClassName, className)"
  >
    <template v-if="slots.label" #label><slot name="label" /></template>
    <template v-if="slots.description" #description><slot name="description" /></template>
    <RadioGroupItem :id="id" data-slot="radio-group-item" :value="value" :disabled="disabled" :aria-describedby="describedBy" :class="radioGroupItemClassName">
      <RadioGroupIndicator data-slot="radio-group-indicator" :class="radioGroupIndicatorClassName" />
    </RadioGroupItem>
  </LabelRow>
  <RadioGroupItem v-else :id="id" data-slot="radio-group-item" :value="value" :disabled="disabled" :aria-describedby="describedBy" :class="cn(radioGroupItemClassName, className)">
    <RadioGroupIndicator data-slot="radio-group-indicator" :class="radioGroupIndicatorClassName" />
  </RadioGroupItem>
</template>
