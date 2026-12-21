<script setup lang="ts">
import { computed, inject } from "vue"
import { AccordionHeader, AccordionTrigger } from "reka-ui"
import { IconChevronDown } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { accordionHeadingLevelKey, accordionTriggerClassName, type AccordionPartProps } from "."

defineOptions({ inheritAttrs: false })
const { class: className } = defineProps<AccordionPartProps>()
const level = inject(
  accordionHeadingLevelKey,
  computed(() => 3 as const),
)
</script>

<template>
  <AccordionHeader as-child>
    <component :is="`h${level}`" data-slot="accordion-heading" class="flex">
      <AccordionTrigger data-slot="accordion-trigger" v-bind="$attrs" :class="cn(accordionTriggerClassName, className)">
        <slot />
        <IconChevronDown :size="16" aria-hidden="true" />
      </AccordionTrigger>
    </component>
  </AccordionHeader>
</template>
