<script setup lang="ts">
import { computed, getCurrentInstance, ref, useId, watchEffect } from "vue"
import { IconMinus, IconPlus } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { numberControl, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import { counterStepButtonClassName, counterValueClassName, counterVariants, formatCount, parseCount, roundedToStep, type CounterProps } from "."

const {
  size = "md",
  id: idProp,
  value: valueProp,
  defaultValue = 0,
  min = 0,
  max,
  step = 1,
  disabled = false,
  readOnly = false,
  invalid = false,
  required = false,
  name,
  decrementLabel = "Decrease",
  incrementLabel = "Increase",
  ariaLabel,
  ariaLabelledby,
  ariaDescribedby,
  ariaInvalid,
  class: className,
} = defineProps<CounterProps>()
const emit = defineEmits<{ "update:value": [value: number] }>()
const instance = getCurrentInstance()
const isControlled = () => {
  const raw = instance?.vnode.props
  return raw != null && "value" in raw
}

watchEffect(() => {
  if (step <= 0) throw new RangeError("Counter step must be greater than 0")
  if (max !== undefined && max <= min) throw new RangeError("Counter max must be greater than min")
})

const generatedId = useId()
const id = computed(() => idProp ?? generatedId)
const clamp = (next: number) => {
  const low = Math.max(min, roundedToStep(next, step, min))
  return max === undefined ? low : Math.min(max, low)
}
const inner = ref(clamp(defaultValue))
const current = computed(() => clamp(isControlled() ? (valueProp ?? defaultValue) : inner.value))
const draft = ref<string | null>(null)
// The input sits inside the v-for over the steps, so its template ref is a list of one.
const inputs = ref<HTMLInputElement[]>([])
const input = computed(() => inputs.value[0])

const iconSize = computed(() => (size === "xl" ? 20 : 16))
const iconClassName = computed(() => (size === "xl" ? "size-icon-lg" : "size-icon-md"))
const inputMode = computed(() => (Number.isInteger(step) && min >= 0 ? "numeric" : "decimal"))
const isInvalid = computed(() => invalid || ariaInvalid === true || ariaInvalid === "true")
const atMin = computed(() => current.value <= min)
const atMax = computed(() => max !== undefined && current.value >= max)

function apply(next: number) {
  const resolved = clamp(next)
  draft.value = null
  if (Object.is(resolved, current.value)) return
  if (!isControlled()) inner.value = resolved
  emit("update:value", resolved)
}

function commit(text: string) {
  const parsed = parseCount(text)
  if (parsed == null || Number.isNaN(parsed)) {
    draft.value = null
    return
  }
  apply(parsed)
}

function stepBy(direction: -1 | 1) {
  const parsed = draft.value == null ? current.value : parseCount(draft.value)
  apply((parsed == null || Number.isNaN(parsed) ? current.value : parsed) + direction * step)
}

function onKeydown(event: KeyboardEvent) {
  if (disabled || readOnly) return
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    event.preventDefault()
    stepBy(event.key === "ArrowUp" ? 1 : -1)
  } else if (event.key === "Home") {
    event.preventDefault()
    apply(min)
  } else if (event.key === "End" && max !== undefined) {
    event.preventDefault()
    apply(max)
  } else if (event.key === "Enter") {
    event.preventDefault()
    commit((event.currentTarget as HTMLInputElement).value)
  }
}

const steps = computed(() =>
  ([-1, 1] as const).map((direction) => ({
    direction,
    slot: direction < 0 ? "decrement" : "increment",
    label: direction < 0 ? decrementLabel : incrementLabel,
    icon: direction < 0 ? IconMinus : IconPlus,
    disabled: disabled || (direction < 0 ? atMin.value : atMax.value),
    edge: direction < 0 ? "rounded-s-inner" : "rounded-e-inner",
  })),
)
useAgentControl(() =>
  numberControl({
    kind: "counter",
    element: () => input.value ?? null,
    input: () => input.value ?? null,
    value: current.value,
    min,
    max,
    step,
    readOnly,
    set: (next) => {
      if (next !== null) apply(next)
    },
    stepBy,
    clearable: false,
  }),
)
</script>

<template>
  <div
    data-slot="counter"
    :data-size="size"
    :data-disabled="disabled || undefined"
    :data-read-only="readOnly || undefined"
    :class="cn(counterVariants({ size }), className)"
  >
    <template v-for="(item, index) in steps" :key="item.slot">
      <input
        v-if="index === 1"
        :id="id"
        ref="inputs"
        data-slot="counter-value"
        :data-size="size"
        type="text"
        :inputmode="inputMode"
        role="spinbutton"
        :aria-label="ariaLabel"
        :aria-labelledby="ariaLabelledby"
        :aria-describedby="ariaDescribedby"
        :aria-invalid="isInvalid || undefined"
        :aria-valuenow="current"
        :aria-valuemin="min"
        :aria-valuemax="max"
        :aria-valuetext="formatCount(current)"
        :class="counterValueClassName"
        :value="draft ?? formatCount(current)"
        :disabled="disabled"
        :readonly="readOnly"
        :required="required || undefined"
        @input="draft = ($event.target as HTMLInputElement).value"
        @blur="commit(($event.target as HTMLInputElement).value)"
        @keydown="onKeydown"
      />
      <button
        v-if="!readOnly"
        type="button"
        :data-slot="item.slot"
        :aria-label="item.label"
        :aria-controls="id"
        tabindex="-1"
        :disabled="item.disabled"
        :class="cn(counterStepButtonClassName, item.edge, size === 'xl' && '[&_svg]:size-icon-lg')"
        @pointerdown.prevent="input?.focus()"
        @click="stepBy(item.direction)"
      >
        <component :is="item.icon" :size="iconSize" aria-hidden="true" :class="iconClassName" />
      </button>
    </template>
    <input v-if="name" type="hidden" :name="name" :value="current" :disabled="disabled || undefined" />
  </div>
</template>
