<script setup lang="ts">
import { ref } from "vue"
import { Toggle } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { elementOf, pressableControl, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import { toggleVariants, type ToggleProps } from "."

const { variant = "default", size = "md", iconOnly = false, defaultPressed, disabled, type = "button", class: className } = defineProps<ToggleProps>()
/** On or off, with v-model:pressed. */
const pressed = defineModel<boolean | undefined>("pressed", { default: undefined })
const button = ref()
useAgentControl(() => pressableControl(() => elementOf(button.value)))
</script>

<template>
  <Toggle
    ref="button"
    v-model="pressed"
    data-slot="toggle"
    :data-variant="variant"
    :data-size="size"
    :data-icon-only="iconOnly || undefined"
    :default-value="defaultPressed"
    :disabled="disabled"
    :type="type"
    :class="cn(toggleVariants({ variant, size, iconOnly }), className)"
  >
    <slot />
  </Toggle>
</template>
