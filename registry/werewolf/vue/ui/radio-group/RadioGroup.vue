<script setup lang="ts">
import { computed, defineComponent, h, nextTick, provide, ref } from "vue"
import { RadioGroupRoot } from "reka-ui"

import { useInheritedDirection } from "@/registry/werewolf/vue/lib/direction"
import { cn } from "@/registry/werewolf/lib/utils"
import { choiceControl, elementOf, useAgentControl, useFormReset } from "@/registry/werewolf/vue/lib/agent-control"
import { radioGroupKey, radioGroupVariants, type RadioGroupProps } from "."

const { defaultValue, orientation = "vertical", variant = "default", disabled = false, required, name, loop = true, dir, class: className } = defineProps<RadioGroupProps>()
/** The picked value, with v-model:value. */
const value = defineModel<string | undefined>("value", { default: undefined })
provide(
  radioGroupKey,
  computed(() => ({ disabled, variant, value: value.value ?? defaultValue })),
)
const group = ref()
const { own, direction } = useInheritedDirection(computed(() => elementOf(group.value)), () => dir)
// Form reset looks for the hidden input inside the group. With as-child it would be a sibling.
const GroupRoot = defineComponent({
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => h("div", { ...attrs, dir: own() }, slots.default?.())
  },
})
const initialValue = value.value ?? defaultValue
useFormReset(
  () => elementOf(group.value),
  async () => {
    if ((value.value ?? initialValue) !== initialValue) value.value = initialValue
    await nextTick()
    for (const field of elementOf(group.value)?.querySelectorAll("input") ?? []) {
      if (field.name === name) field.value = value.value ?? initialValue ?? ""
    }
  },
)
useAgentControl(() =>
  choiceControl(() => elementOf(group.value), {
    kind: "radiogroup",
    option: '[role="radio"]',
    selected: (element) => element.getAttribute("aria-checked") === "true",
    valueOf: (element) => (element as HTMLButtonElement).value,
  }),
)
</script>

<template>
  <RadioGroupRoot
    ref="group"
    :as="GroupRoot"
    :dir="direction()"
    v-model="value"
    data-slot="radio-group"
    :data-variant="variant"
    :default-value="defaultValue"
    :orientation="orientation"
    :disabled="disabled"
    :required="required"
    :name="name"
    :loop="loop"
    :class="cn(radioGroupVariants({ orientation, variant }), className)"
  >
    <slot />
  </RadioGroupRoot>
</template>
