<script setup lang="ts">
import { provide } from "vue"
import { AccordionRoot } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { accordionClassName, accordionHeadingLevelKey, type AccordionProps } from "."

const { type = "single", defaultValue, collapsible = true, disabled, headingLevel = 3, dir, orientation, class: className } = defineProps<AccordionProps>()
/** The open section (single) or sections (multiple), with v-model:value. */
const value = defineModel<string | string[] | undefined>("value", { default: undefined })
provide(accordionHeadingLevelKey, headingLevel)
</script>

<template>
  <AccordionRoot
    v-model="value"
    data-slot="accordion"
    :type="type"
    :default-value="defaultValue"
    :collapsible="type === 'single' ? collapsible : undefined"
    :disabled="disabled"
    :dir="dir"
    :orientation="orientation"
    :class="cn(accordionClassName, className)"
  >
    <slot />
  </AccordionRoot>
</template>
