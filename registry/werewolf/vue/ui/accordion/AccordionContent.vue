<script setup lang="ts">
import { useId, watchEffect } from "vue"
import { Presence, injectAccordionItemContext, injectAccordionRootContext, injectCollapsibleRootContext } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { accordionBodyClassName, accordionContentClassName, type AccordionPartProps } from "."

const { id: idProp, class: className } = defineProps<AccordionPartProps & { id?: string }>()
const root = injectAccordionRootContext()
const item = injectAccordionItemContext()
const collapsible = injectCollapsibleRootContext()
const generatedId = useId()
watchEffect(() => {
  collapsible.contentId = idProp ?? (collapsible.contentId || generatedId)
})
</script>

<template>
  <!-- A closed section keeps its region, hidden and empty, once its closing animation ends. -->
  <Presence v-slot="{ present }" :present="item.open.value" force-mount>
    <div
      :id="collapsible.contentId"
      role="region"
      :aria-labelledby="item.triggerId"
      data-slot="accordion-content"
      :data-state="item.dataState.value"
      :data-disabled="item.dataDisabled.value"
      :data-orientation="root.orientation"
      :hidden="present ? undefined : true"
      :class="accordionContentClassName"
    >
      <div v-if="present" :class="cn(accordionBodyClassName, className)"><slot /></div>
    </div>
  </Presence>
</template>
