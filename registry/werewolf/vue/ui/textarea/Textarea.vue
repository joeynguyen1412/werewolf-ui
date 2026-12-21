<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, ref, useId, watch } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { fieldControl, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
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
  countLabel = defaultCountLabel,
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
const length = computed(() => String(current.value).length)
const remaining = computed(() => (maxlength === undefined ? undefined : maxlength - length.value))

function onInput(event: Event) {
  const target = event.target as HTMLTextAreaElement
  const next = target.value
  if (!isModelControlled() && !isValueControlled()) typed.value = next
  emit("update:modelValue", next)
  emit("update:value", next)
  nextTick(() => {
    if (target.value !== String(current.value)) target.value = String(current.value)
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
  value: current.value,
  disabled,
  readonly: readonly || readOnly || undefined,
  "aria-invalid": invalid || ariaInvalid || undefined,
}))
const field = ref<HTMLTextAreaElement | null>(null)
useAgentControl(() => fieldControl(() => field.value, { kind: "textarea" }))
</script>

<template>
  <textarea
    v-if="!showCount"
    ref="field"
    v-bind="{ ...$attrs, ...fieldBindings }"
    :aria-describedby="ariaDescribedby"
    :class="cn(textareaVariants({ size, resize }), className)"
    @input="onInput"
  />
  <div v-else data-slot="textarea-group" :data-size="size" :class="cn(textareaGroupVariants({ size }), className)" @pointerdown="focusTextarea">
    <textarea
      ref="field"
      v-bind="{ ...$attrs, ...fieldBindings }"
      :aria-describedby="[ariaDescribedby, countId].filter(Boolean).join(' ')"
      :class="textareaInGroupCva({ resize })"
      @input="onInput"
    />
    <span :id="countId" data-slot="textarea-count" :class="textareaCountClassName">{{ maxlength === undefined ? length : `${length} / ${maxlength}` }}</span>
    <span data-slot="textarea-count-status" role="status" class="sr-only">{{ announcement }}</span>
  </div>
</template>
