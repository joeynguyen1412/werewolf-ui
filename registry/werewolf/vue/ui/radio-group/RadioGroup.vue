<script setup lang="ts">
import { computed, provide } from "vue"
import { RadioGroupRoot } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { radioGroupKey, radioGroupVariants, type RadioGroupProps } from "."

const { defaultValue, orientation = "vertical", variant = "default", disabled = false, required, name, loop = true, class: className } = defineProps<RadioGroupProps>()
/** The picked value, with v-model:value. */
const value = defineModel<string | undefined>("value", { default: undefined })
provide(
  radioGroupKey,
  computed(() => ({ disabled, variant })),
)
</script>

<template>
  <RadioGroupRoot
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
