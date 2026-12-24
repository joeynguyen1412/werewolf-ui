<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, ref, useAttrs, useId, watch } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { fieldControl, useAgentControl, useFormReset } from "@/registry/werewolf/vue/lib/agent-control"
import {
  ANNOUNCE_DELAY_MS,
  announceFrom,
  defaultCountLabel,
  focusTextarea,
  textareaCountClassName,
  textareaGroupVariants,
  textareaInGroupCva,
  textareaVariants,
  type TextareaProps,
} from "."

// Attributes (placeholder, name, id, aria-label) go on the <textarea>, never on the box around it.
defineOptions({ inheritAttrs: false })
const {
  size = "md",
  resize = "vertical",
  rows = 3,
  modelValue,
  value,
  defaultValue,
  maxlength,
  showCount = false,
  invalid = false,
  // Wrapped, because "." imports this file: read here, the function would not exist yet when the module loads.
  countLabel = (remaining: number) => defaultCountLabel(remaining),
  disabled,
  readonly,
  readOnly,
  ariaDescribedby,
  ariaInvalid,
  class: className,
} = defineProps<TextareaProps>()
const emit = defineEmits<{ "update:modelValue": [value: string]; "update:value": [value: string] }>()

const instance = getCurrentInstance()
const kebabModelValue = `model${String.fromCharCode(45)}value`
const isModelControlled = () => {
  const raw = instance?.vnode.props
  return raw != null && ("modelValue" in raw || kebabModelValue in raw)
}
const isValueControlled = () => {
  const raw = instance?.vnode.props
  return raw != null && "value" in raw
}

const countId = useId()
const typed = ref(String(defaultValue ?? ""))
const current = computed(() =>
  isModelControlled() ? String(modelValue ?? "") : isValueControlled() ? String(value ?? "") : typed.value,
)
// v-model.trim and v-model.number change the text on its way to the model. While the two still mean the same, the field
// keeps what was typed ("hello ", "1."), as a native one does; leaving it shows the model.
const attrs = useAttrs()
type Modifiers = { trim?: boolean; number?: boolean } | undefined
const modifiers = () => (isModelControlled() ? attrs.modelModifiers : attrs.valueModifiers) as Modifiers
function modified(text: string) {
  const { trim, number } = modifiers() ?? {}
  const trimmed = trim ? text.trim() : text
  const parsed = number ? Number.parseFloat(trimmed) : Number.NaN
  return Number.isNaN(parsed) ? trimmed : String(parsed)
}
const draft = ref<string | null>(null)
const shown = computed(() => (draft.value !== null && modified(draft.value) === current.value ? draft.value : current.value))
function fieldAttrs() {
  const { modelModifiers: _model, valueModifiers: _value, ...rest } = attrs
  return rest
}
const length = computed(() => String(current.value).length)
const remaining = computed(() => (maxlength === undefined ? undefined : maxlength - length.value))

function set(next: string) {
  if (!isModelControlled() && !isValueControlled()) typed.value = next
  emit("update:modelValue", next)
  emit("update:value", next)
}
function onInput(event: Event) {
  const target = event.target as HTMLTextAreaElement
  draft.value = modifiers() ? target.value : null
  set(target.value)
  nextTick(() => {
    if (target.value !== shown.value) target.value = shown.value
  })
}

// Announced once typing pauses, and only near the limit, so a screen reader is not read a number on every key.
const announcement = ref("")
let timer: ReturnType<typeof setTimeout> | undefined
watch(
  () => [showCount, remaining.value, maxlength] as const,
  ([shown, left, max]) => {
    clearTimeout(timer)
    if (!shown || left === undefined || max === undefined || left > announceFrom(max)) {
      announcement.value = ""
      return
    }
    if (typeof window === "undefined") return
    timer = setTimeout(() => (announcement.value = countLabel(left)), ANNOUNCE_DELAY_MS)
  },
  { immediate: true },
)
onBeforeUnmount(() => clearTimeout(timer))

const fieldBindings = computed(() => ({
  "data-slot": "textarea",
  "data-size": size,
  rows,
  maxlength,
  value: shown.value,
  disabled,
  readonly: readonly || readOnly || undefined,
  "aria-invalid": invalid || ariaInvalid || undefined,
}))
const field = ref<HTMLTextAreaElement | null>(null)
useAgentControl(() => fieldControl(() => field.value, { kind: "textarea" }))
const initialText = current.value
useFormReset(
  () => field.value,
  async () => {
    draft.value = null
    if (current.value !== initialText) set(initialText)
    await nextTick()
    if (field.value) field.value.value = shown.value
  },
)
</script>

<template>
  <textarea
    v-if="!showCount"
    ref="field"
    v-bind="{ ...fieldAttrs(), ...fieldBindings }"
    :aria-describedby="ariaDescribedby"
    :class="cn(textareaVariants({ size, resize }), className)"
    @input="onInput"
    @change="draft = null"
  />
  <div v-else data-slot="textarea-group" :data-size="size" :class="cn(textareaGroupVariants({ size }), className)" @pointerdown="focusTextarea">
    <textarea
      ref="field"
      v-bind="{ ...fieldAttrs(), ...fieldBindings }"
      :aria-describedby="[ariaDescribedby, countId].filter(Boolean).join(' ')"
      :class="textareaInGroupCva({ resize })"
      @input="onInput"
      @change="draft = null"
    />
    <span :id="countId" data-slot="textarea-count" :class="textareaCountClassName">{{ maxlength === undefined ? length : `${length} / ${maxlength}` }}</span>
    <span data-slot="textarea-count-status" role="status" class="sr-only">{{ announcement }}</span>
  </div>
</template>
