<script setup lang="ts">
import { computed, getCurrentInstance, onMounted, ref, watchEffect } from "vue"
import { RadioGroupItem, RadioGroupRoot } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { useAgentControl, type AgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import RatingStar from "./RatingStar.vue"
import { defaultItemLabel, defaultValueText, ratingItemClassName, ratingOptionClassName, ratingRootClassName, type RatingProps } from "."

const {
  value: valueProp,
  defaultValue = 0,
  max = 5,
  size = "md",
  readOnly = false,
  disabled = false,
  name,
  required = false,
  itemLabel,
  valueText,
  allowHalf = false,
  locale,
  dir,
  ariaLabel,
  ariaLabelledby,
  class: className,
} = defineProps<RatingProps>()
const emit = defineEmits<{ "update:value": [value: number] }>()
const instance = getCurrentInstance()
const isControlled = () => {
  const raw = instance?.vnode.props
  return raw != null && "value" in raw
}

watchEffect(() => {
  if (!Number.isInteger(max) || max < 1 || max > 10) throw new RangeError("Rating max must be an integer from 1 to 10")
})

const inner = ref(defaultValue)
const hoverValue = ref<number | null>(null)
const documentLocale = ref("en")
const documentDirection = ref<"ltr" | "rtl">("ltr")
const root = ref<HTMLElement | { $el: HTMLElement }>()
const rootElement = () => (root.value && "$el" in root.value ? root.value.$el : root.value)

onMounted(() => {
  if (document.documentElement.lang) documentLocale.value = document.documentElement.lang
  const parent = rootElement()?.parentElement
  const direction = parent ? window.getComputedStyle(parent).direction : document.documentElement.dir
  documentDirection.value = direction === "rtl" ? "rtl" : "ltr"
})

const localeName = computed(() => locale ?? documentLocale.value)
const shownDir = computed(() => dir ?? documentDirection.value)
const stepSize = computed(() => (allowHalf ? 0.5 : 1))
const isStepValid = (next: number) =>
  Number.isFinite(next) && next >= 0 && next <= max && Math.abs(next / stepSize.value - Math.round(next / stepSize.value)) < 1e-8
const selected = computed(() => {
  const current = isControlled() ? (valueProp ?? 0) : inner.value
  if (!isStepValid(current) && !readOnly) {
    throw new RangeError(`Rating value must be between 0 and ${max} in ${allowHalf ? "half" : "whole"} steps`)
  }
  if (!Number.isFinite(current) || current < 0 || current > max) throw new RangeError(`Rating value must be between 0 and ${max}`)
  return current
})
const values = computed(() => Array.from({ length: max * (allowHalf ? 2 : 1) }, (_, index) => (index + 1) * stepSize.value))
const starSize = computed(() => (size === "lg" ? 20 : 16))
const formatItem = (next: number) => (itemLabel ? itemLabel(next, max) : defaultItemLabel(next, max, localeName.value))
const formatValue = (next: number) => (valueText ? valueText(next, max) : defaultValueText(next, max, localeName.value))

const stars = computed(() =>
  Array.from({ length: max }, (_, index) => {
    const starValue = index + 1
    const selectedFraction = Math.max(0, Math.min(1, selected.value - index))
    const shownFraction = Math.max(0, Math.min(1, (hoverValue.value ?? selected.value) - index))
    const checked = selectedFraction > 0 && shownFraction > 0
    const hovered = hoverValue.value !== null && shownFraction > 0
    const state =
      disabled && checked ? "checkeddisabled" : disabled ? "disabled" : checked && hovered ? "checkedhover" : hovered ? "hovered" : checked ? "checked" : "default"
    const options = values.value.filter((next) => Math.ceil(next) === starValue).map((next) => ({ next, lower: allowHalf && next < starValue }))
    return { index, starValue, shownFraction, state, options }
  }),
)

function commit(next: number) {
  if (next === selected.value) return
  if (!isControlled()) inner.value = next
  emit("update:value", next)
}

useAgentControl((): AgentControl => ({
  kind: "rating",
  element: () => rootElement() ?? null,
  state: () => ({ value: selected.value, max, step: stepSize.value, ...(readOnly ? { readOnly: true } : {}) }),
  actions: readOnly
    ? {}
    : {
        setValue: ({ value: next }) => {
          if (typeof next !== "number" || !isStepValid(next)) {
            throw new Error(`Expected a number from 0 to ${max} in ${allowHalf ? "half" : "whole"} steps.`)
          }
          commit(next)
        },
      },
}))

function onKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented) return
  if (event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return
  if (event.key !== "Home" && event.key !== "End") return
  if (disabled) return
  event.preventDefault()
  const next = event.key === "Home" ? values.value[0] : values.value[values.value.length - 1]
  commit(next)
  // Roving tabindex: focus follows the new value so the next Tab stop and arrow keys start from it.
  rootElement()?.querySelector<HTMLElement>(`[data-slot="rating-option"][value="${next}"]`)?.focus()
}
</script>

<template>
  <div
    v-if="readOnly"
    ref="root"
    :dir="shownDir"
    role="img"
    :aria-label="formatValue(selected)"
    data-slot="rating"
    data-read-only="true"
    :class="cn(ratingRootClassName, className)"
  >
    <span v-for="star in stars" :key="star.starValue" data-slot="rating-item" :class="cn(ratingItemClassName, size === 'lg' && 'size-5')" :data-state="star.state">
      <RatingStar :index="star.index" :fraction="star.shownFraction" :size="starSize" :rtl="shownDir === 'rtl'" :disabled="disabled" />
    </span>
  </div>
  <RadioGroupRoot
    v-else
    ref="root"
    :dir="shownDir"
    :aria-label="ariaLabel"
    :aria-labelledby="ariaLabelledby"
    :name="name"
    :required="required"
    :disabled="disabled"
    :model-value="selected === 0 ? '' : String(selected)"
    data-slot="rating"
    :class="cn(ratingRootClassName, className)"
    @update:model-value="(next) => isStepValid(Number(next)) && commit(Number(next))"
    @keydown.capture="onKeydown"
    @pointerleave="hoverValue = null"
  >
    <span v-for="star in stars" :key="star.starValue" data-slot="rating-item" :class="cn(ratingItemClassName, size === 'lg' && 'size-5')" :data-state="star.state">
      <RatingStar :index="star.index" :fraction="star.shownFraction" :size="starSize" :rtl="shownDir === 'rtl'" :disabled="disabled" />
      <RadioGroupItem
        v-for="option in star.options"
        :key="option.next"
        :value="String(option.next)"
        :aria-label="formatItem(option.next)"
        data-slot="rating-option"
        :class="cn(ratingOptionClassName, option.lower ? 'start-0' : 'end-0', !allowHalf && 'start-0 w-full')"
        @pointerenter="!disabled && (hoverValue = option.next)"
        @focus="hoverValue = null"
      />
    </span>
  </RadioGroupRoot>
</template>
