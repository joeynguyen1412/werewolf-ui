<script setup lang="ts">
import { computed, inject } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { resizableGroupKey, resizablePanelClassName, type ResizablePanelProps } from "."

const { index = 0, class: className } = defineProps<ResizablePanelProps>()
const group = inject(resizableGroupKey, null)
if (!group) throw new Error("ResizablePanel and ResizableHandle must be used inside ResizablePanelGroup")
const size = computed(() => group.value.sizes[index] ?? 0)
</script>

<template>
  <!-- Panels grow by their share of the space the handles leave. -->
  <div
    :id="group.panels[index]?.id"
    data-slot="resizable-panel"
    :class="cn(resizablePanelClassName, className)"
    :style="{ flexGrow: size, flexShrink: 1, flexBasis: 0 }"
  >
    <slot />
  </div>
</template>
