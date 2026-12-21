<script setup lang="ts">
import { useId, watchEffect } from "vue"
import { Presence, injectCollapsibleRootContext } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { collapsibleBodyClassName, collapsibleContentClassName, type CollapsibleContentProps } from "."

const { id: idProp, forceMount = false, class: className } = defineProps<CollapsibleContentProps & { id?: string }>()
const root = injectCollapsibleRootContext()
const generatedId = useId()
watchEffect(() => {
  root.contentId = idProp ?? (root.contentId || generatedId)
})
</script>

<template>
  <!-- Leaves the page once its closing animation ends, unless forceMount keeps it, hidden. -->
  <Presence v-slot="{ present }" :present="root.open.value" :force-mount="forceMount">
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
