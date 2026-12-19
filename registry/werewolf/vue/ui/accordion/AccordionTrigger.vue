<script setup lang="ts">
import { inject } from "vue"
import { AccordionHeader, AccordionTrigger } from "reka-ui"
import { IconChevronDown } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { accordionHeadingLevelKey, accordionTriggerClassName, type AccordionPartProps } from "."

const { class: className } = defineProps<AccordionPartProps>()
const level = inject(accordionHeadingLevelKey, 3)
</script>

<template>
  <AccordionHeader as-child>
    <component :is="`h${level}`" data-slot="accordion-heading" class="flex">
      <AccordionTrigger data-slot="accordion-trigger" :class="cn(accordionTriggerClassName, className)">
        <slot />
        <IconChevronDown :size="16" aria-hidden="true" />
      </AccordionTrigger>
    </component>
  </AccordionHeader>
</template>
