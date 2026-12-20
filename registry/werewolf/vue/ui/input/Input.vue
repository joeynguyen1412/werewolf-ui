<script setup lang="ts">
import { computed, inject, ref, useId, type FunctionalComponent } from "vue"
import { IconEye, IconEyeOff, IconLoader2, IconX } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { fieldControl, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import {
  focusInput,
  inputGroupButtonClassName,
  inputGroupKey,
  inputGroupVariants,
  inputIconClassName,
  inputInGroupClassName,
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

const typed = ref(String(defaultValue ?? ""))
const current = computed(() => modelValue ?? value ?? typed.value)
const hasValue = computed(() => String(current.value).length > 0)
// The toggle reveals a password; on any other type it has nothing to reveal.
const showPasswordToggle = computed(() => showPasswordToggleProp && type === "password")
const passwordShown = ref(false)

const hasLeadingText = computed(() => Boolean(leadingText) || Boolean(slots["leading-text"]))
const hasTrailingText = computed(() => Boolean(trailingText) || Boolean(slots["trailing-text"]))
const hasEnd = computed(() => clearable || loading || showPasswordToggle.value)
const bare = computed(
  () => !group && !slots["leading-icon"] && !slots["trailing-icon"] && !hasLeadingText.value && !hasTrailingText.value && !hasEnd.value,
)
// The fixed text is part of what the value means, so the input points at it after any description passed in.
const describedBy = computed(
  () =>
    [ariaDescribedby, !bare.value && hasLeadingText.value ? leadingTextId : undefined, !bare.value && hasTrailingText.value ? trailingTextId : undefined]
      .filter(Boolean)
      .join(" ") || undefined,
)
const iconSize = computed(() => (fieldSize.value === "xl" ? 20 : 16))
const textClass = (position: "leading" | "trailing") =>
  cn(inputTextVariants({ position, size: fieldSize.value }), disabled && inputTextDisabledClassName)

function set(next: string) {
  typed.value = next
  emit("update:modelValue", next)
  emit("update:value", next)
}
function onInput(event: Event) {
  set((event.target as HTMLInputElement).value)
}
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
  value: current.value,
  disabled,
  readonly,
  "aria-invalid": invalid || ariaInvalid || undefined,
  "aria-busy": loading || undefined,
  "aria-describedby": describedBy.value,
}))
</script>

<template>
  <input
    v-if="bare"
    ref="input"
    v-bind="{ ...$attrs, ...inputBindings }"
    :class="cn(inputVariants({ size: fieldSize }), type === 'number' && numberSpinClassName, className)"
    @input="onInput"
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
            class: cn(inputGroupVariants({ size: fieldSize }), (hasLeadingText || hasTrailingText) && 'overflow-hidden', hasLeadingText && 'ps-0', hasTrailingText && 'pe-0', className),
            onPointerdown: focusInput,
          }
    "
  >
    <span v-if="hasLeadingText" :id="leadingTextId" data-slot="input-text" data-position="leading" :class="textClass('leading')"><slot name="leading-text">{{ leadingText }}</slot></span>
    <span v-if="slots['leading-icon']" data-slot="input-icon" data-position="leading" aria-hidden="true" :class="inputIconClassName"><slot name="leading-icon" /></span>
    <input
      ref="input"
      v-bind="{ ...$attrs, ...inputBindings }"
      :class="cn(inputInGroupClassName, type === 'number' && numberSpinClassName, group && className)"
      @input="onInput"
      @keydown="onKeydown"
    />
    <!-- The Spinner arc inline (16px, secondary icon color), so Input adds no registry dependency. -->
    <span v-if="loading" role="status" data-slot="input-spinner" class="inline-flex shrink-0 items-center text-icon-secondary">
      <IconLoader2 :size="16" aria-hidden="true" class="motion-safe:animate-spin" />
      <span class="sr-only">{{ loadingLabel }}</span>
    </span>
    <button v-if="clearable && hasValue && !disabled && !readonly" type="button" data-slot="input-clear" :aria-label="clearLabel" :class="inputGroupButtonClassName" @click="clear">
      <IconX :size="iconSize" aria-hidden="true" />
    </button>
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
    <span v-if="slots['trailing-icon']" data-slot="input-icon" data-position="trailing" aria-hidden="true" :class="inputIconClassName"><slot name="trailing-icon" /></span>
    <span v-if="hasTrailingText" :id="trailingTextId" data-slot="input-text" data-position="trailing" :class="textClass('trailing')"><slot name="trailing-text">{{ trailingText }}</slot></span>
  </component>
</template>
