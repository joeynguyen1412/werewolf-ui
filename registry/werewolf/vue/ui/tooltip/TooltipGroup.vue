<script setup lang="ts">
import { provide } from "vue"
import { TooltipProvider } from "reka-ui"

import { TOOLTIP_DELAY, tooltipGroupKey, type TooltipGroupProps } from "."

// Tooltips that sit together, such as the buttons of a toolbar or the items of an icon rail. Once one has shown, moving
// to the next opens it at once, with no delay and no fade. Wrap the toolbar, or the whole app.
const { delayDuration = TOOLTIP_DELAY, skipDelayDuration = 300 } = defineProps<TooltipGroupProps>()
provide(tooltipGroupKey, true)
</script>

<template>
  <TooltipProvider :delay-duration="delayDuration" :skip-delay-duration="skipDelayDuration"><slot /></TooltipProvider>
</template>
