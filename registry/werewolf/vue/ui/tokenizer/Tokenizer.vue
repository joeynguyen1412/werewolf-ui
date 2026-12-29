<script setup lang="ts">
import { computed, ref, watch } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { tokensControl, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import { Token } from "@/registry/werewolf/vue/ui/token"
import { TOKENIZER_SEPARATORS, tokenizerInputClassName, tokenizerVariants, type TokenizerProps } from "."

// id, aria-label, aria-describedby and the other input attributes go on the text field, not the box around it.
defineOptions({ inheritAttrs: false })

const { size = "md", defaultValue, max, name, disabled = false, placeholder, invalid = false, removeLabel, class: className } = defineProps<TokenizerProps>()
/** The whole list after each add or remove, with v-model:value. */
const model = defineModel<string[] | undefined>("value", { default: undefined })

const inner = ref<string[]>(defaultValue ?? [])
// Once the app holds the value, the own copy lets go of it, so setting it back to undefined clears the control.
watch(
  model,
  (next) => {
    if (next !== undefined) inner.value = []
  },
  { flush: "sync" },
)
const values = computed(() => model.value ?? inner.value)
const text = ref("")
const input = ref<HTMLInputElement>()
const full = computed(() => max !== undefined && values.value.length >= max)
const labelFor = (value: string) => (removeLabel ? removeLabel(value) : `Remove ${value}`)

function change(next: string[]) {
  inner.value = next
  model.value = next
}

function add() {
  const next = text.value.trim()
  if (!next || full.value || values.value.includes(next)) return
  change([...values.value, next])
  text.value = ""
}

function remove(index: number) {
  change(values.value.filter((_, i) => i !== index))
  input.value?.focus()
}

function onKeydown(event: KeyboardEvent) {
  // A key pressed during a composition belongs to the input method, not to the list.
  if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return
  // Enter adds the token instead of submitting the form; a comma never lands in the text.
  if (TOKENIZER_SEPARATORS.has(event.key) && (event.key === "," || text.value.trim())) {
    event.preventDefault()
    add()
  } else if (event.key === "Backspace" && text.value === "" && values.value.length > 0) {
    remove(values.value.length - 1)
  }
}

// A press on the box, between the tokens, puts the caret in the text field.
function onMousedown(event: MouseEvent) {
  if (event.target === event.currentTarget) {
    event.preventDefault()
    input.value?.focus()
  }
}
useAgentControl(() => tokensControl({ input: () => input.value ?? null, values: values.value, max, change }))
</script>

<template>
  <div data-slot="tokenizer" :data-size="size" :class="cn(tokenizerVariants({ size }), className)" @mousedown="onMousedown">
    <template v-for="(value, index) in values" :key="values.indexOf(value) === index ? value : `${value}\0${index}`">
      <Token v-if="disabled">{{ value }}</Token>
      <Token v-else :remove-label="labelFor(value)" @remove="remove(index)">{{ value }}</Token>
    </template>
    <!-- At the cap the field still takes Backspace, to remove the last token, but no more text. -->
    <input
      ref="input"
      v-model="text"
      data-slot="tokenizer-input"
      :class="tokenizerInputClassName"
      :disabled="disabled"
      :readonly="full"
      :placeholder="values.length ? undefined : placeholder"
      v-bind="$attrs"
      :aria-invalid="invalid ? true : ($attrs['aria-invalid'] as boolean | undefined)"
      @keydown="onKeydown"
    />
    <template v-if="name">
      <input
        v-for="(value, index) in values"
        :key="values.indexOf(value) === index ? value : `${value}\0${index}`"
        type="hidden"
        :name="name"
        :value="value"
        :disabled="disabled"
      />
    </template>
  </div>
</template>
