<script setup lang="ts">
import { useId } from "vue"
import { Presence, injectAccordionItemContext, injectAccordionRootContext, injectCollapsibleRootContext } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { sidebarCompactHiddenClassName } from "."

// The items of an open SidebarGroup. Hidden from assistive technology and Tab on the rail and while closed.
const { hide } = defineProps<{ hide: boolean }>()
const root = injectAccordionRootContext()
const item = injectAccordionItemContext()
const collapsible = injectCollapsibleRootContext()
collapsible.contentId ||= useId()
</script>

<template>
  <!-- A closed group keeps its region, hidden and empty, once its closing animation ends. -->
  <Presence v-slot="{ present }" :present="item.open.value" force-mount>
    <div
      :id="collapsible.contentId"
      role="region"
      :aria-labelledby="item.triggerId"
      data-slot="sidebar-group-content"
      :data-state="item.dataState.value"
      :data-orientation="root.orientation"
      :inert="hide || undefined"
      :aria-hidden="hide || undefined"
      :hidden="present ? undefined : true"
      :class="
        cn(
          'overflow-hidden [interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:h-0 data-[state=closed]:animate-exit-collapse',
          sidebarCompactHiddenClassName,
        )
      "
    >
      <slot v-if="present" />
    </div>
  </Presence>
</template>
