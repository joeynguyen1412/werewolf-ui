<script setup lang="ts">
import { computed, provide, ref } from "vue"
import { AccordionRoot } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { accordionControl, elementOf, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import { accordionClassName, accordionHeadingLevelKey, type AccordionProps } from "."

const { type = "single", defaultValue, collapsible = true, disabled, headingLevel = 3, dir, orientation, class: className } = defineProps<AccordionProps>()
/** The open section (single) or sections (multiple), with v-model:value. */
const value = defineModel<string | string[] | undefined>("value", { default: undefined })
provide(accordionHeadingLevelKey, computed(() => headingLevel))
const root = ref()
useAgentControl(() => accordionControl(() => elementOf(root.value), { type }))
</script>

<template>
  <AccordionRoot
    ref="root"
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
