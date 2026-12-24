<script setup lang="ts">
import { Comment, Fragment, Text, computed, getCurrentInstance, inject, nextTick, ref, useAttrs, useId, type FunctionalComponent, type VNode } from "vue"
import { IconEye, IconEyeOff, IconLoader2, IconX } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { useInitial } from "@/registry/werewolf/vue/lib/presence"
import { fieldControl, useAgentControl, useFormReset } from "@/registry/werewolf/vue/lib/agent-control"
import {
  focusInput,
  inputClearClassName,
  inputGroupButtonClassName,
  inputGroupKey,
  inputGroupVariants,
  inputIconClassName,
  inputInGroupClassName,
  inputSpinnerClassName,
  inputTextDisabledClassName,
  inputTextVariants,
  inputVariants,
  numberSpinClassName,
  type InputProps,
} from "."

// Attributes (placeholder, name, id, aria-label) go on the <input>, never on the box around it.
defineOptions({ inheritAttrs: false })
const {
  size = "md",
  type = "text",
  modelValue,
  value,
  defaultValue,
  leadingText,
  trailingText,
  invalid = false,
  clearable = false,
  clearLabel = "Clear",
  loading = false,
  loadingLabel = "Loading",
  showPasswordToggle: showPasswordToggleProp = false,
  showPasswordLabel = "Show password",
  disabled,
  readonly,
  readOnly,
  ariaDescribedby,
  ariaInvalid,
  class: className,
} = defineProps<InputProps>()
const emit = defineEmits<{ "update:modelValue": [value: string]; "update:value": [value: string]; clear: [] }>()
// leading-icon and trailing-icon are decorative icons, such as <IconSearch :size="16" />.
const slots = defineSlots<{ "leading-icon"?(): unknown; "trailing-icon"?(): unknown; "leading-text"?(): unknown; "trailing-text"?(): unknown }>()

const group = inject(inputGroupKey, null)
// Inside an InputGroup the group draws the box, so the parts render as they are.
const Parts: FunctionalComponent = (_, { slots }) => slots.default?.()
Parts.inheritAttrs = false
const fieldSize = computed(() => group?.size.value ?? size)
const leadingTextId = useId()
const trailingTextId = useId()
const input = ref<HTMLInputElement>()
useAgentControl(() => fieldControl(() => input.value ?? null, { kind: "input", sensitive: type === "password" }))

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
const hasValue = computed(() => String(current.value).length > 0)
const isReadOnly = computed(() => Boolean(readonly || readOnly))
// The toggle reveals a password; on any other type it has nothing to reveal.
const showPasswordToggle = computed(() => showPasswordToggleProp && type === "password")
const passwordShown = ref(false)
const loadingInitially = useInitial(() => loading)

function hasNodes(nodes: unknown): boolean {
  if (!Array.isArray(nodes)) return nodes != null
  return (nodes as VNode[]).some((node) =>
    node.type === Fragment ? hasNodes(node.children) : node.type !== Comment && !(node.type === Text && String(node.children).trim() === ""),
  )
}
const hasLeadingText = () => Boolean(leadingText) || Boolean(slots["leading-text"] && hasNodes(slots["leading-text"]()))
const hasTrailingText = () => Boolean(trailingText) || Boolean(slots["trailing-text"] && hasNodes(slots["trailing-text"]()))
const hasLeadingIcon = () => Boolean(slots["leading-icon"] && hasNodes(slots["leading-icon"]()))
const hasTrailingIcon = () => Boolean(slots["trailing-icon"] && hasNodes(slots["trailing-icon"]()))
const hasEnd = computed(() => clearable || loading || showPasswordToggle.value)
const bare = () =>
  !group && !hasLeadingIcon() && !hasTrailingIcon() && !hasLeadingText() && !hasTrailingText() && !hasEnd.value
// The fixed text is part of what the value means, so the input points at it after any description passed in.
const describedBy = () =>
  [ariaDescribedby, !bare() && hasLeadingText() ? leadingTextId : undefined, !bare() && hasTrailingText() ? trailingTextId : undefined]
    .filter(Boolean)
    .join(" ") || undefined
const iconSize = computed(() => (fieldSize.value === "xl" ? 20 : 16))
const textClass = (position: "leading" | "trailing") =>
  cn(inputTextVariants({ position, size: fieldSize.value }), disabled && inputTextDisabledClassName)

function set(next: string) {
  if (!isModelControlled() && !isValueControlled()) typed.value = next
  emit("update:modelValue", next)
  emit("update:value", next)
}
function onInput(event: Event) {
  if (type === "file") return
  const target = event.target as HTMLInputElement
  draft.value = modifiers() ? target.value : null
  set(target.value)
  nextTick(() => {
    if (target.value !== shown.value) target.value = shown.value
  })
}
const initialText = current.value
useFormReset(
  () => input.value ?? null,
  async () => {
    if (type === "file") return
    draft.value = null
    if (current.value !== initialText) set(initialText)
    await nextTick()
    if (input.value) input.value.value = shown.value
  },
)
// Empties the field the way typing would, then hands focus back to it.
function clear() {
  set("")
  emit("clear")
  input.value?.focus()
}
function onKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented) return
  if (clearable && type === "search" && event.key === "Escape" && (event.target as HTMLInputElement).value) {
    event.preventDefault()
    clear()
  }
}
const inputBindings = computed(() => ({
  "data-slot": "input",
  "data-size": fieldSize.value,
  type: showPasswordToggle.value && passwordShown.value ? "text" : type,
  ...(type === "file" ? {} : { value: shown.value }),
  disabled,
  readonly: isReadOnly.value || undefined,
  "aria-invalid": invalid || ariaInvalid || undefined,
  "aria-busy": loading || undefined,
  "aria-describedby": describedBy(),
}))
</script>

<template>
  <input
    v-if="bare()"
    ref="input"
    v-bind="{ ...fieldAttrs(), ...inputBindings }"
    :class="cn(inputVariants({ size: fieldSize }), type === 'number' && numberSpinClassName, className)"
    @input="onInput"
    @change="draft = null"
    @keydown="onKeydown"
  />
  <component
    :is="group ? Parts : 'div'"
    v-else
    v-bind="
      group
        ? {}
        : {
            'data-slot': 'input-group',
            'data-size': fieldSize,
            class: cn(inputGroupVariants({ size: fieldSize }), (hasLeadingText() || hasTrailingText()) && 'overflow-hidden', hasLeadingText() && 'ps-0', hasTrailingText() && 'pe-0', className),
            onPointerdown: focusInput,
          }
    "
  >
    <span v-if="hasLeadingText()" :id="leadingTextId" data-slot="input-text" data-position="leading" :class="textClass('leading')"><slot name="leading-text">{{ leadingText }}</slot></span>
    <span v-if="hasLeadingIcon()" data-slot="input-icon" data-position="leading" aria-hidden="true" :class="inputIconClassName"><slot name="leading-icon" /></span>
    <input
      ref="input"
      v-bind="{ ...fieldAttrs(), ...inputBindings }"
      :class="cn(inputInGroupClassName, type === 'number' && numberSpinClassName, group && className)"
      @input="onInput"
      @change="draft = null"
      @keydown="onKeydown"
    />
    <!-- The Spinner arc inline (16px, secondary icon color), so Input adds no registry dependency. -->
    <span v-if="loading" role="status" data-slot="input-spinner" :data-initial="loadingInitially || undefined" :class="inputSpinnerClassName">
      <IconLoader2 :size="16" aria-hidden="true" class="motion-safe:animate-spin" />
      <span class="sr-only">{{ loadingLabel }}</span>
    </span>
    <span v-if="clearable && !disabled && !isReadOnly" data-slot="input-clear-slot" :inert="!hasValue || undefined" :class="inputClearClassName">
      <button type="button" data-slot="input-clear" :aria-label="clearLabel" :class="inputGroupButtonClassName" @click="clear">
        <IconX :size="iconSize" aria-hidden="true" />
      </button>
    </span>
    <button
      v-if="showPasswordToggle"
      type="button"
      data-slot="input-password-toggle"
      :aria-label="showPasswordLabel"
      :aria-pressed="passwordShown"
      :disabled="disabled"
      :class="inputGroupButtonClassName"
      @click="passwordShown = !passwordShown"
    >
      <!-- Both eyes stay mounted in one cell and cross-fade, so the mark changes in place (DESIGN.md 11). -->
      <span aria-hidden="true" class="grid *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard">
        <IconEye :size="iconSize" :class="cn(passwordShown && 'opacity-0')" />
        <IconEyeOff :size="iconSize" :class="cn(!passwordShown && 'opacity-0')" />
      </span>
    </button>
    <span v-if="hasTrailingIcon()" data-slot="input-icon" data-position="trailing" aria-hidden="true" :class="inputIconClassName"><slot name="trailing-icon" /></span>
    <span v-if="hasTrailingText()" :id="trailingTextId" data-slot="input-text" data-position="trailing" :class="textClass('trailing')"><slot name="trailing-text">{{ trailingText }}</slot></span>
  </component>
</template>
