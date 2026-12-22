<script setup lang="ts">
import { Comment, Fragment, Text, computed, ref, useId, type VNode } from "vue"
import { Presence } from "reka-ui"
import { IconAlertTriangle, IconChevronRight, IconCircleCheck } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { useInitial } from "@/registry/werewolf/vue/lib/presence"
import { Spinner } from "@/registry/werewolf/vue/ui/spinner"
import {
  defaultToolCallLabels,
  toolCallBodyClassName,
  toolCallChevronClassName,
  toolCallContentClassName,
  toolCallDurationClassName,
  toolCallHeaderBaseClassName,
  toolCallLabelClassName,
  toolCallPayloadClassName,
  toolCallPayloadErrorClassName,
  toolCallRootClassName,
  toolCallStatusClassNames,
  toolCallTitleClassName,
  toolCallToolClassName,
  toolCallTriggerClassName,
  type ToolCallProps,
} from "."

const { title, tool, status = "success", duration, input, output, defaultOpen = false, labels, class: className } = defineProps<ToolCallProps>()
const slots = defineSlots<{
  title?(): unknown
  input?(): unknown
  output?(): unknown
  /** A custom detail body shown when expanded. */
  default?(): unknown
}>()
/** Whether the details show, with v-model:open. */
const open = defineModel<boolean | undefined>("open", { default: undefined })
const inner = ref(defaultOpen)

function hasNodes(nodes: unknown): boolean {
  if (!Array.isArray(nodes)) return nodes != null
  return (nodes as VNode[]).some((node) =>
    node.type === Fragment ? hasNodes(node.children) : node.type !== Comment && !(node.type === Text && String(node.children).trim() === ""),
  )
}
const hasInput = () => Boolean(slots.input && hasNodes(slots.input())) || input !== undefined
const hasOutput = () => Boolean(slots.output && hasNodes(slots.output())) || output !== undefined
const hasDefault = () => Boolean(slots.default && hasNodes(slots.default()))
const expandable = () => hasInput() || hasOutput() || hasDefault()
const isOpen = computed(() => expandable() && (open.value ?? inner.value))
const initial = useInitial(() => isOpen.value)
const state = computed(() => (isOpen.value ? "open" : "closed"))
const triggerId = useId()
const contentId = useId()
const words = computed(() => ({ ...defaultToolCallLabels, ...labels }))

function toggle() {
  const next = !(open.value ?? inner.value)
  inner.value = next
  open.value = next
}
</script>

<template>
  <div
    data-slot="tool-call"
    :data-status="status"
    :data-state="expandable() ? state : undefined"
    :class="cn(toolCallRootClassName, className)"
  >
    <!-- Two elements, not a dynamic one: a dynamic "button" would resolve to an app's own Button component. -->
    <button
      v-if="expandable()"
      :id="triggerId"
      type="button"
      data-slot="tool-call-header"
      :data-state="state"
      :aria-expanded="isOpen"
      :aria-controls="contentId"
      :class="toolCallTriggerClassName"
      @click="toggle"
    >
      <span data-slot="tool-call-status" :data-status="status" :class="toolCallStatusClassNames[status]">
        <Spinner v-if="status === 'running'" size="sm" :label="words.running" />
        <template v-else-if="status === 'error'">
          <IconAlertTriangle :size="16" aria-hidden="true" />
          <span class="sr-only">{{ words.error }}</span>
        </template>
        <template v-else>
          <IconCircleCheck :size="16" aria-hidden="true" />
          <span class="sr-only">{{ words.success }}</span>
        </template>
      </span>
      <span class="flex min-w-0 flex-1 items-baseline gap-sm">
        <span data-slot="tool-call-title" :class="toolCallTitleClassName"><slot name="title">{{ title }}</slot></span>
        <span v-if="tool" data-slot="tool-call-tool" :class="toolCallToolClassName">{{ tool }}</span>
      </span>
      <span v-if="duration || expandable()" class="ms-auto flex shrink-0 items-center gap-sm">
        <span v-if="duration" data-slot="tool-call-duration" :class="toolCallDurationClassName">{{ duration }}</span>
        <span v-if="expandable()" data-slot="tool-call-chevron" :data-state="state" aria-hidden="true" :class="toolCallChevronClassName">
          <IconChevronRight :size="16" aria-hidden="true" />
        </span>
      </span>
    </button>
    <div v-else data-slot="tool-call-header" :class="toolCallHeaderBaseClassName">
      <span data-slot="tool-call-status" :data-status="status" :class="toolCallStatusClassNames[status]">
        <Spinner v-if="status === 'running'" size="sm" :label="words.running" />
        <template v-else-if="status === 'error'">
          <IconAlertTriangle :size="16" aria-hidden="true" />
          <span class="sr-only">{{ words.error }}</span>
        </template>
        <template v-else>
          <IconCircleCheck :size="16" aria-hidden="true" />
          <span class="sr-only">{{ words.success }}</span>
        </template>
      </span>
      <span class="flex min-w-0 flex-1 items-baseline gap-sm">
        <span data-slot="tool-call-title" :class="toolCallTitleClassName"><slot name="title">{{ title }}</slot></span>
        <span v-if="tool" data-slot="tool-call-tool" :class="toolCallToolClassName">{{ tool }}</span>
      </span>
      <span v-if="duration || expandable()" class="ms-auto flex shrink-0 items-center gap-sm">
        <span v-if="duration" data-slot="tool-call-duration" :class="toolCallDurationClassName">{{ duration }}</span>
        <span v-if="expandable()" data-slot="tool-call-chevron" :data-state="state" aria-hidden="true" :class="toolCallChevronClassName">
          <IconChevronRight :size="16" aria-hidden="true" />
        </span>
      </span>
    </div>
    <!-- Stays on the page until its closing animation ends. -->
    <Presence v-if="expandable()" :present="isOpen">
      <div :id="contentId" role="region" :aria-labelledby="triggerId" data-slot="tool-call-content" :data-state="state" :data-initial="initial || undefined" :class="toolCallContentClassName">
        <div data-slot="tool-call-body" :class="toolCallBodyClassName">
          <div v-if="hasInput()" data-slot="tool-call-section" class="flex flex-col gap-xs">
            <span data-slot="tool-call-label" :class="toolCallLabelClassName">{{ words.input }}</span>
            <div data-slot="tool-call-payload" :class="toolCallPayloadClassName"><slot name="input">{{ input }}</slot></div>
          </div>
          <div v-if="hasOutput()" data-slot="tool-call-section" class="flex flex-col gap-xs">
            <span data-slot="tool-call-label" :class="toolCallLabelClassName">{{ words.output }}</span>
            <div
              data-slot="tool-call-payload"
              :data-status="status === 'error' ? 'error' : undefined"
              :class="cn(toolCallPayloadClassName, status === 'error' && toolCallPayloadErrorClassName)"
            >
              <slot name="output">{{ output }}</slot>
            </div>
          </div>
          <div v-if="hasDefault()" data-slot="tool-call-custom" class="min-w-0 text-sm text-text-secondary"><slot /></div>
        </div>
      </div>
    </Presence>
  </div>
</template>
