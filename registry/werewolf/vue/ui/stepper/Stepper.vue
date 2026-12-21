<script setup lang="ts">
import { computed, watchEffect } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import StepperContent from "./StepperContent.vue"
import {
  defaultStepperStatusLabels,
  stepperActionClassName,
  stepperConnectorBaseClassName,
  stepperConnectorClassName,
  stepperConnectorCoverClassNames,
  stepperConnectorDelayClassNames,
  stepperContentClassNames,
  stepperContentGapClassNames,
  stepperCoverDelayClassNames,
  stepperHorizontalConnectorClassNames,
  stepperHorizontalContentMinWidthClassNames,
  stepperIconClassNames,
  stepperRootClassName,
  stepperRootOrientationClassNames,
  stepperStatusFor,
  stepperStepClassNames,
  stepperStepSpacingClassNames,
  stepperVerticalConnectorClassNames,
  type StepperProps,
  type StepperStep,
} from "."

const { steps, current, orientation = "horizontal", size = "md", statusLabels, onStepSelect, class: className } = defineProps<StepperProps>()
const slots = defineSlots<{
  /** A step's own icon in place of its number, like React's step.icon. A step whose slot renders nothing keeps its number. */
  icon?(props: { step: StepperStep; index: number }): unknown
}>()

const statuses = computed(() => steps.map((step, index) => stepperStatusFor(step, index, current)))
watchEffect(() => {
  if (steps.length === 0) throw new RangeError("Stepper requires at least one step")
  if (!Number.isInteger(current) || current < 0 || current >= steps.length) throw new RangeError("Stepper current must be an index in steps")
  if (statuses.value.includes("completed") && !onStepSelect) throw new TypeError("Stepper requires @step-select when a completed step is present")
})
function selectStep(index: number) {
  for (const fn of [onStepSelect].flat()) {
    if (typeof fn === "function") fn(index)
  }
}

const labels = computed(() => ({ ...defaultStepperStatusLabels, ...statusLabels }))
const horizontal = computed(() => orientation === "horizontal")
const contentClassName = computed(() =>
  cn(stepperContentClassNames[orientation], stepperContentGapClassNames[orientation][size], horizontal.value && stepperHorizontalContentMinWidthClassNames[size]),
)
</script>

<template>
  <ol data-slot="stepper" :data-orientation="orientation" :class="cn(stepperRootClassName, stepperRootOrientationClassNames[orientation], className)">
    <li
      v-for="(step, index) in steps"
      :key="step.id"
      data-slot="stepper-step"
      :data-completed="statuses[index] === 'completed' || undefined"
      :data-current="index === current || undefined"
      :data-error="statuses[index] === 'error' || undefined"
      :aria-current="index === current ? 'step' : undefined"
      :class="cn(stepperStepClassNames[orientation], stepperIconClassNames[statuses[index]], !horizontal && index < steps.length - 1 && stepperStepSpacingClassNames[size])"
    >
      <button
        v-if="statuses[index] === 'completed'"
        type="button"
        data-slot="stepper-back-button"
        :class="cn(contentClassName, stepperActionClassName)"
        @click="selectStep(index)"
      >
        <StepperContent :step="step" :index="index" :status="statuses[index]" :size="size" :horizontal="horizontal" :labels="labels" />
      </button>
      <div v-else :class="contentClassName">
        <StepperContent :step="step" :index="index" :status="statuses[index]" :size="size" :horizontal="horizontal" :labels="labels">
          <template v-if="slots.icon" #icon="props"><slot name="icon" v-bind="props" /></template>
        </StepperContent>
      </div>
      <!-- The half line before the indicator belongs to the previous step, so it follows that step's state. -->
      <span
        v-if="horizontal && index > 0"
        data-slot="stepper-connector"
        :data-filled="statuses[index - 1] === 'completed' || undefined"
        aria-hidden="true"
        :class="
          cn(
            stepperConnectorBaseClassName,
            'h-0.5 -translate-y-1/2',
            stepperHorizontalConnectorClassNames[size].before,
            stepperConnectorDelayClassNames.before,
            statuses[index - 1] === 'completed' && 'bg-accent',
          )
        "
      >
        <span data-slot="stepper-connector-cover" :class="cn(stepperConnectorCoverClassNames.horizontal, stepperCoverDelayClassNames.before)" />
      </span>
      <span
        v-if="horizontal && index < steps.length - 1"
        data-slot="stepper-connector"
        :data-filled="statuses[index] === 'completed' || undefined"
        aria-hidden="true"
        :class="cn(stepperConnectorClassName, 'h-0.5 -translate-y-1/2', stepperHorizontalConnectorClassNames[size].after, stepperConnectorDelayClassNames.after)"
      >
        <span data-slot="stepper-connector-cover" :class="cn(stepperConnectorCoverClassNames.horizontal, stepperCoverDelayClassNames.after)" />
      </span>
      <span
        v-if="!horizontal && index < steps.length - 1"
        data-slot="stepper-connector"
        :data-filled="statuses[index] === 'completed' || undefined"
        aria-hidden="true"
        :class="cn(stepperConnectorClassName, 'w-0.5 -translate-x-1/2 rtl:translate-x-1/2', stepperVerticalConnectorClassNames[size], stepperConnectorDelayClassNames.vertical)"
      >
        <span data-slot="stepper-connector-cover" :class="stepperConnectorCoverClassNames.vertical" />
      </span>
    </li>
  </ol>
</template>
