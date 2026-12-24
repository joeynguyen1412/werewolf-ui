<script setup lang="ts">
import { computed, useId } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import ProgressMeter from "./ProgressMeter.vue"
import {
  progressHeaderClassName,
  progressLabelClassName,
  progressShapeWrapperClassName,
  progressState,
  progressValueClassName,
  progressWrapperClassName,
  type ProgressProps,
} from "."

// aria-label, aria-labelledby and other attributes go on the progressbar, not on the wrapper around it.
defineOptions({ inheritAttrs: false })
const { variant = "bar", size = "md", value, max = 100, label, showValue = false, class: className } = defineProps<ProgressProps>()
const slots = defineSlots<{ label?(): unknown }>()

const labelId = useId()
const valueText = computed(() => progressState(value, max).valueText)
// A function, read on every render: a computed can't see a slot that comes or goes.
const hasLabel = () => Boolean(label) || Boolean(slots.label)
const headerValue = computed(() => showValue && variant === "bar" && valueText.value)
const framed = () => hasLabel() || Boolean(headerValue.value)
</script>

<template>
  <div v-if="framed()" data-slot="progress-wrapper" :class="cn(variant === 'bar' ? progressWrapperClassName : progressShapeWrapperClassName, className)">
    <div data-slot="progress-header" :class="progressHeaderClassName">
      <span v-if="hasLabel()" :id="labelId" data-slot="progress-label" :class="progressLabelClassName"><slot name="label">{{ label }}</slot></span>
      <span v-if="headerValue" data-slot="progress-value" aria-hidden="true" :class="cn(progressValueClassName, 'ms-auto')">{{ valueText }}</span>
    </div>
    <ProgressMeter v-bind="$attrs" :variant :size :value :max :show-value="showValue" :labelledby="hasLabel() ? labelId : undefined" />
  </div>
  <ProgressMeter v-else v-bind="$attrs" :variant :size :value :max :show-value="showValue" :class="className" />
</template>
