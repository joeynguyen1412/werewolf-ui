<script setup lang="ts">
import { computed, h, onBeforeUnmount, onMounted, provide, ref, watch, type FunctionalComponent } from "vue"
import { SliderRoot } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { elementOf, sliderControl, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import SliderThumb from "./SliderThumb.vue"
import {
  rangeClassName,
  sliderClassName,
  sliderInlineClassName,
  sliderInlineFillAloneClassName,
  sliderInlineFillClassName,
  sliderInlineHeadClassName,
  sliderInlineHeadShadowClassName,
  sliderInlineInnerClassName,
  sliderInlineLabelClassName,
  sliderInlineRootClassName,
  sliderInlineValueClassName,
  sliderMarkLabelActiveClassName,
  sliderMarkLabelClassName,
  sliderPressKey,
  sliderRangeClassName,
  sliderReadoutClassName,
  sliderTickActiveClassName,
  sliderTickClassName,
  sliderTickRestClassName,
  sliderTrackClassName,
  stepNotches,
  type SliderProps,
} from "."

defineOptions({ inheritAttrs: false })
const {
  defaultValue,
  min = 0,
  max = 100,
  step,
  orientation: orientationProp = "horizontal",
  disabled = false,
  inverted,
  minStepsBetweenThumbs,
  name,
  dir,
  ariaLabel,
  ariaLabelledby,
  thumbLabels,
  variant = "default",
  label,
  marks,
  showValue = false,
  formatValue,
  class: className,
  style,
} = defineProps<SliderProps>()
const model = defineModel<number[] | undefined>("value", { default: undefined })
const emit = defineEmits<{ commit: [value: number[]] }>()
// The values on screen: the bound ones, or our copy of the uncontrolled ones, for the track and the tooltip.
const uncontrolled = ref(defaultValue ?? [min])
const values = computed(() => model.value ?? uncontrolled.value)
function change(next: number[] | undefined) {
  if (!next || priming) return
  uncontrolled.value = next
  model.value = next
}

const inline = computed(() => variant === "inline")
const orientation = computed(() => (inline.value ? "horizontal" : orientationProp))
const resolvedStep = computed(() => step ?? (variant === "steps" && max > min ? (max - min) / 4 : undefined))
const fraction = (v: number) => (max === min ? 0 : Math.min(1, Math.max(0, (v - min) / (max - min))))
// One thumb per value, so a range is two values. Without a value, one thumb at min.
const range = computed(() => values.value.length > 1)
const low = computed(() => (range.value ? fraction(Math.min(...values.value)) : 0))
const high = computed(() => (values.value.length > 0 ? fraction(Math.max(...values.value)) : 0))
const ticks = computed(() => {
  if (inline.value) return []
  const notches = variant === "steps" ? stepNotches(min, max, resolvedStep.value ?? 1) : []
  return [...new Set([...notches, ...(marks ?? []).map((mark) => mark.value)])]
})
const text = (current: number, index: number) => (formatValue ? formatValue(current, index) : String(current))
const readout = computed(() => values.value.map(text).join(", "))

// inline: the seat, the control, the name and the value in one row. showValue: the control and the printed values.
// Otherwise the control alone.
const Wrapper: FunctionalComponent = (_, { slots }) => {
  const control = slots.default?.()
  if (inline.value) {
    const current = values.value[0]
    return h(
      "div",
      { "data-slot": "slider-inline", "data-disabled": disabled ? "" : undefined, "data-pressing": pressing.value ? "" : undefined, class: cn(sliderInlineClassName, className), style },
      h("div", { class: sliderInlineInnerClassName }, [
        h("span", { "aria-hidden": "true", class: sliderInlineHeadShadowClassName }),
        h("span", { "data-slot": "slider-seat", "aria-hidden": "true", class: sliderInlineHeadClassName }),
        control,
        label ? h("span", { "data-slot": "slider-label", "aria-hidden": "true", class: sliderInlineLabelClassName }, label) : null,
        h("span", { "data-slot": "slider-readout", "aria-hidden": "true", class: sliderInlineValueClassName }, [
          h("span", { class: "invisible col-start-1 row-start-1" }, text(min, 0)),
          h("span", { class: "invisible col-start-1 row-start-1" }, text(max, 0)),
          h("span", { class: "col-start-1 row-start-1" }, current === undefined ? undefined : text(current, 0)),
        ]),
      ]),
    )
  }
  if (!showValue) return control
  return h(
    "div",
    {
      "data-slot": "slider-field",
      class: cn("flex w-full gap-sm", orientation.value === "vertical" ? "h-full min-h-0 flex-col items-center" : "items-center", className),
    },
    [control, h("span", { "data-slot": "slider-readout", "aria-hidden": "true", class: sliderReadoutClassName }, readout.value)],
  )
}

// pressing: from a press on the slider until the pointer is let go anywhere. dragging: the pointer has moved since,
// so everything follows it with no transition.
const pressing = ref(false)
const dragging = ref(false)
// The thumbs find their place after the first render, so they start to glide only once it has shown.
const ready = ref(false)
const readDir = ref<"ltr" | "rtl">("ltr")
const updateDir = () => {
  const el = elementOf(root.value)!
  readDir.value = (el.parentElement?.closest('[dir="ltr"],[dir="rtl"]')?.getAttribute("dir") || getComputedStyle(el).direction) === "rtl" ? "rtl" : "ltr"
}
let readyFrame = 0
let dirObserver: MutationObserver | undefined
onMounted(() => {
  updateDir()
  dirObserver = new MutationObserver(updateDir)
  dirObserver.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ["dir"] })
  readyFrame = requestAnimationFrame(() => {
    readyFrame = requestAnimationFrame(() => (ready.value = true))
  })
})
const pressed = { value: false }
provide(sliderPressKey, { pressing, pressed })
let priming = false
const move = () => {
  if (!priming) dragging.value = true
}
const stop = () => {
  pressed.value = false
  pressing.value = false
  dragging.value = false
}
function listen(on: boolean) {
  const method = on ? "addEventListener" : "removeEventListener"
  document[method]("pointermove", move)
  document[method]("pointerup", stop)
  document[method]("pointercancel", stop)
}
watch(pressing, listen)
watch(() => disabled, (off) => off && stop())
onBeforeUnmount(() => {
  listen(false)
  dirObserver?.disconnect()
  cancelAnimationFrame(readyFrame)
})
function onPointerDown(event: PointerEvent) {
  if (disabled) return
  pressed.value = true
  pressing.value = true
  // The Vue primitive leaves its drag offset uninitialized until the first move on a thumb press, swallowing that move.
  const target = event.target as HTMLElement | null
  if (target?.hasAttribute("aria-valuenow") && target.hasPointerCapture?.(event.pointerId)) {
    priming = true
    target.dispatchEvent(Object.assign(new MouseEvent("pointermove", { bubbles: true, clientX: event.clientX, clientY: event.clientY }), { pointerId: event.pointerId }))
    priming = false
  }
}
const root = ref()
useAgentControl(() =>
  sliderControl({
    element: () => elementOf(root.value),
    values: values.value,
    min,
    max,
    step: resolvedStep.value ?? 1,
    orientation: orientation.value,
    minStepsBetweenThumbs,
    onCommit: (next) => {
      change(next)
      emit("commit", next)
    },
  }),
)
</script>

<template>
  <component :is="Wrapper">
    <SliderRoot
      ref="root"
      v-bind="$attrs"
      data-slot="slider"
      :data-pressing="pressing ? '' : undefined"
      :data-dragging="dragging ? '' : undefined"
      :data-ready="ready ? '' : undefined"
      :model-value="values"
      :min="min"
      :max="max"
      :step="resolvedStep"
      :orientation="orientation"
      :disabled="disabled"
      :inverted="inverted"
      :min-steps-between-thumbs="minStepsBetweenThumbs"
      :name="name"
      :dir="dir ?? readDir"
      :role="range ? 'group' : undefined"
      :aria-label="range ? ariaLabel : undefined"
      :aria-labelledby="range ? ariaLabelledby : undefined"
      :class="
        inline
          ? sliderInlineRootClassName
          : cn(sliderClassName, marks?.length && 'data-[orientation=horizontal]:mb-2xl data-[orientation=vertical]:me-3xl', showValue ? 'min-w-0 flex-1' : className)
      "
      :style="[inline ? undefined : style, { '--slider-low': low, '--slider-high': high }]"
      @update:model-value="change"
      @value-commit="(next: number[]) => emit('commit', next)"
      @pointerdown="onPointerDown"
    >
      <span v-if="inline" data-slot="slider-range" aria-hidden="true" :class="cn(sliderInlineFillClassName, !label && sliderInlineFillAloneClassName)" />
      <template v-else>
        <span data-slot="slider-track" aria-hidden="true" :class="sliderTrackClassName" />
        <span data-slot="slider-range" aria-hidden="true" :class="cn(sliderRangeClassName, range ? rangeClassName[orientation].range : rangeClassName[orientation].single)" />
      </template>
      <span
        v-for="tick in ticks"
        :key="tick"
        data-slot="slider-step"
        aria-hidden="true"
        :class="cn(sliderTickClassName, values.includes(tick) ? sliderTickActiveClassName : sliderTickRestClassName)"
        :style="{ '--slider-at': fraction(tick) }"
      />
      <template v-if="!inline">
        <span
          v-for="mark in marks ?? []"
          :key="mark.value"
          data-slot="slider-mark"
          aria-hidden="true"
          :class="cn(sliderMarkLabelClassName, values.includes(mark.value) && sliderMarkLabelActiveClassName)"
          :style="{ '--slider-at': fraction(mark.value) }"
          >{{ mark.label }}</span
        >
      </template>
      <SliderThumb
        v-for="(current, index) in values"
        :key="index"
        :label="thumbLabels?.[index] ?? ariaLabel ?? (ariaLabelledby ? undefined : label)"
        :labelledby="thumbLabels?.[index] ? undefined : ariaLabelledby"
        :value-text="current === undefined ? undefined : text(current, index)"
        :announce-value-text="formatValue !== undefined"
        :orientation="orientation"
        :inline="inline"
      />
    </SliderRoot>
  </component>
</template>
