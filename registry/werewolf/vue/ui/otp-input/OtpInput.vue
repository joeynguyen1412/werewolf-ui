<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, ref, useAttrs, watch } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  filterValue,
  otpGroupClassName,
  otpInputInputClassName,
  otpInputVariants,
  otpSeparatorClassName,
  otpSlotCaretClassName,
  otpSlotCharClassName,
  otpSlotVariants,
  pasteValue,
  type OtpInputProps,
} from "."

// name, id, aria-label and the other input attributes go on the one real input, not the field around it.
defineOptions({ inheritAttrs: false })
const attrs = useAttrs()

const {
  size = "lg",
  variant = "joined",
  length: lengthProp,
  pattern = "numeric",
  value: valueProp,
  defaultValue,
  invalid = false,
  autocomplete = "one-time-code",
  disabled = false,
  class: className,
} = defineProps<OtpInputProps>()
const emit = defineEmits<{ "update:value": [value: string]; complete: [value: string] }>()
const instance = getCurrentInstance()
const isControlled = () => {
  const raw = instance?.vnode.props
  return raw != null && "value" in raw
}

const length = computed(() => lengthProp ?? (variant === "split" ? 8 : 6))
const inner = ref(filterValue(defaultValue ?? "", pattern, length.value))
const value = computed(() => filterValue((isControlled() ? valueProp : inner.value) ?? "", pattern, length.value))
const focused = ref(false)
const isInvalid = computed(() => invalid || attrs["aria-invalid"] === true || attrs["aria-invalid"] === "true")

// complete fires only on the move from a partial to a full code, so a controlled update or a reduced length never fires it again.
let wasComplete = value.value.length === length.value
watch([value, length], ([next, nextLength]) => {
  const nowComplete = next.length === nextLength
  if (nowComplete && !wasComplete) emit("complete", next)
  wasComplete = nowComplete
})

// The caret sits in the next empty slot; the ring follows it, and stays on the last slot once the code is full.
const caretIndex = computed(() => (focused.value ? value.value.length : -1))
const activeIndex = computed(() => (focused.value ? Math.min(value.value.length, length.value - 1) : -1))
// Cell indexes per group: one group when joined, two when split.
const groups = computed(() => {
  const cells = Array.from({ length: length.value }, (_, index) => index)
  const splitAt = Math.ceil(length.value / 2)
  return variant === "split" && length.value > 1 ? [cells.slice(0, splitAt), cells.slice(splitAt)] : [cells]
})

function onPaste(event: ClipboardEvent) {
  const target = event.target as HTMLInputElement
  if (event.defaultPrevented || target.readOnly) return
  const next = pasteValue(target, event.clipboardData?.getData("text") ?? "", pattern, length.value)
  if (next === null) return
  event.preventDefault()
  if (next === value.value) return
  if (!isControlled()) inner.value = next
  emit("update:value", next)
}

function onInput(event: Event) {
  const target = event.target as HTMLInputElement
  const next = filterValue(target.value, pattern, length.value)
  if (next !== value.value) {
    const controlled = isControlled()
    if (!controlled) inner.value = next
    emit("update:value", next)
    if (controlled) {
      void nextTick(() => {
        if (target.value !== value.value) target.value = value.value
      })
    }
  } else if (target.value !== value.value) {
    // A rejected character left the value unchanged: reset the raw text so it cannot accumulate.
    target.value = value.value
  }
}

function onFocus(event: FocusEvent) {
  focused.value = true
  const target = event.target as HTMLInputElement
  target.setSelectionRange(target.value.length, target.value.length)
}
</script>

<template>
  <div data-slot="otp-input" :data-variant="variant" :class="cn(otpInputVariants({ size }), className)">
    <template v-for="(group, groupIndex) in groups" :key="group[0] ?? groupIndex">
      <div v-if="groupIndex > 0" aria-hidden="true" data-slot="otp-input-separator" :class="otpSeparatorClassName" />
      <div aria-hidden="true" data-slot="otp-input-group" :class="otpGroupClassName">
        <div
          v-for="index in group"
          :key="index"
          data-slot="otp-input-slot"
          :data-active="index === activeIndex || undefined"
          :class="cn(otpSlotVariants({ size }), isInvalid && 'border-border-danger', disabled && 'border-dashed border-border-strong bg-transparent text-text-disabled')"
        >
          <span v-if="value[index]" :class="cn(otpSlotCharClassName, disabled && 'text-text-disabled')">{{ value[index] }}</span>
          <span v-else-if="index === caretIndex" :class="otpSlotCaretClassName" />
        </div>
      </div>
    </template>
    <input
      v-bind="$attrs"
      data-slot="otp-input-input"
      :value="value"
      :disabled="disabled"
      :inputmode="pattern === 'numeric' ? 'numeric' : 'text'"
      :autocomplete="autocomplete"
      :maxlength="length"
      :aria-invalid="isInvalid || undefined"
      :class="otpInputInputClassName"
      @input="onInput"
      @paste="onPaste"
      @focus="onFocus"
      @blur="focused = false"
    />
  </div>
</template>
