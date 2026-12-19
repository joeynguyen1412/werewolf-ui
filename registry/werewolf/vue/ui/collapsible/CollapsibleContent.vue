<script setup lang="ts">
import { useId } from "vue"
import { Presence, injectCollapsibleRootContext } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { collapsibleBodyClassName, collapsibleContentClassName, type CollapsibleContentProps } from "."

const { forceMount = false, class: className } = defineProps<CollapsibleContentProps>()
const root = injectCollapsibleRootContext()
root.contentId ||= useId()
</script>

<template>
  <!-- Leaves the page once its closing animation ends, unless forceMount keeps it, hidden. -->
  <Presence v-slot="{ present }" :present="forceMount || root.open.value" :force-mount="forceMount">
    <div
      :id="root.contentId"
      data-slot="collapsible-content"
      :data-state="root.open.value ? 'open' : 'closed'"
      :data-disabled="root.disabled?.value ? '' : undefined"
      :hidden="!present && forceMount ? true : undefined"
      :class="collapsibleContentClassName"
    >
      <div data-slot="collapsible-body" :class="cn(collapsibleBodyClassName, className)"><slot /></div>
    </div>
  </Presence>
</template>
