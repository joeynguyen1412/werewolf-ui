<script setup lang="ts">
import { AccordionItem } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { accordionItemClassName, type AccordionItemProps } from "."

const { value, disabled, class: className } = defineProps<AccordionItemProps>()
</script>

<template>
  <AccordionItem data-slot="accordion-item" :data-value="value" :value="value" :disabled="disabled" :class="cn(accordionItemClassName, className)">
    <slot />
  </AccordionItem>
</template>
