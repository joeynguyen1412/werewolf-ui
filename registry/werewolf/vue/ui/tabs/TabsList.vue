<script setup lang="ts">
import { computed, inject, provide, ref } from "vue"
import { TabsList } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { choiceControl, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import { indicatorStyle, useIndicatorBox } from "@/registry/werewolf/vue/lib/indicator"
import {
  tabsIndicatorHorizontalClassName,
  tabsIndicatorLayerClassName,
  tabsIndicatorVariants,
  tabsIndicatorVerticalClassName,
  tabsListKey,
  tabsListVariants,
  tabsOrientationKey,
  type TabsListProps,
} from "."

const { variant = "underline", size = "md", fullWidth = false, loop = true, class: className } = defineProps<TabsListProps>()
const context = computed(() => ({ variant, size, fullWidth }))
provide(tabsListKey, context)

const list = ref<{ $el: HTMLElement }>()
const element = computed(() => list.value?.$el)
useAgentControl(() =>
  choiceControl(() => element.value ?? null, {
    kind: "tabs",
    option: '[role="tab"]',
    selected: (tab) => tab.getAttribute("aria-selected") === "true",
    valueOf: (tab) => tab.getAttribute("data-value") ?? "",
  }),
)
// Null until measured, and wherever there is no layout, so the selected tab keeps drawing its own mark.
const indicator = useIndicatorBox(element, { selected: "[role=tab][data-state=active]", items: "[role=tab]" })
const orientation = inject(
  tabsOrientationKey,
  computed(() => "horizontal" as const),
)
const vertical = computed(() => orientation.value === "vertical")
const segmented = computed(() => variant === "segmented")
// A vertical underline bar stands on the end edge and follows the tab down; the segment moves both ways.
const verticalBar = computed(() => vertical.value && !segmented.value)
</script>

<template>
  <TabsList
    ref="list"
    data-slot="tabs-list"
    :data-variant="variant"
    :data-size="size"
    :data-full-width="fullWidth || undefined"
    :data-indicator="indicator.box ? '' : undefined"
    :loop="loop"
    :class="cn(tabsListVariants(context), className)"
  >
    <!-- Once the indicator is placed the tabs stop drawing their own mark, so the selection never shows twice. -->
    <span v-if="indicator.box" aria-hidden="true" :class="tabsIndicatorLayerClassName">
      <span
        data-slot="tabs-indicator"
        aria-hidden="true"
        :class="cn(tabsIndicatorVariants({ variant }), verticalBar ? tabsIndicatorVerticalClassName : tabsIndicatorHorizontalClassName)"
        :style="indicatorStyle(indicator.box, indicator.slide, segmented ? 'both' : verticalBar ? 'y' : 'x')"
      />
    </span>
    <slot />
  </TabsList>
</template>
