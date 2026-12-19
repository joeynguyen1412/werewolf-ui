<script setup lang="ts">
import { IconAlertTriangle, IconCheck } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  stepperDescriptionClassName,
  stepperDescriptionSizeClassNames,
  stepperIconSize,
  stepperIndicatorClassNames,
  stepperIndicatorSizeClassNames,
  stepperLabelClassNames,
  stepperLabelSizeClassNames,
  stepperMarkClassName,
  stepperHasContent,
  stepperVerticalLabelSizeClassNames,
  type StepStatus,
  type StepperSize,
  type StepperStep,
  type StepperStatusLabels,
} from "."

// The indicator, label and description of one step: inside the back button of a completed step, or a plain block.
const { step, index, status, size, horizontal, labels } = defineProps<{
  step: StepperStep
  index: number
  status: StepStatus
  size: StepperSize
  horizontal: boolean
  labels: Required<StepperStatusLabels>
}>()
const slots = defineSlots<{ icon?(props: { step: StepperStep; index: number }): unknown }>()
const hasIcon = () => stepperHasContent(slots.icon?.({ step, index }))
</script>

<template>
  <!-- Hidden from screen readers: the list gives the position and the label says the state in words. -->
  <span data-slot="stepper-indicator" aria-hidden="true" :class="cn(stepperIndicatorClassNames[status], stepperIndicatorSizeClassNames[size])">
    <IconCheck v-if="status === 'completed'" key="check" :size="stepperIconSize[size]" :class="stepperMarkClassName" />
    <IconAlertTriangle v-else-if="status === 'error'" key="error" :size="stepperIconSize[size]" :class="stepperMarkClassName" />
    <slot v-else-if="hasIcon()" name="icon" :step="step" :index="index" />
    <span v-else key="number" :class="stepperMarkClassName">{{ index + 1 }}</span>
  </span>
  <span :class="cn('flex min-w-0 flex-col', horizontal && 'max-w-full items-center')">
    <span
      data-slot="stepper-label"
      :class="
        cn(
          stepperLabelClassNames[status],
          stepperLabelSizeClassNames[size],
          horizontal ? 'max-w-full wrap-break-word' : cn('flex items-center', stepperVerticalLabelSizeClassNames[size]),
        )
      "
      >{{ step.label
      }}<span class="sr-only">, {{ labels[status] }}{{ status === "completed" ? `, ${labels.goBack}` : "" }}</span></span
    >
    <span
      v-if="step.description"
      data-slot="stepper-description"
      :class="cn(stepperDescriptionClassName, stepperDescriptionSizeClassNames[size], horizontal && 'max-w-full wrap-break-word')"
      >{{ step.description }}</span
    >
  </span>
</template>
