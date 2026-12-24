<script setup lang="ts">
import { Comment, Fragment, Text, computed, inject, useId, type VNode } from "vue"
import { RadioGroupIndicator, RadioGroupItem } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { useInitial } from "@/registry/werewolf/vue/lib/presence"
import { LabelRow } from "@/registry/werewolf/vue/ui/label"
import {
  radioGroupCardClassName,
  radioGroupIndicatorClassName,
  radioGroupItemClassName,
  radioGroupKey,
  type RadioGroupItemProps,
} from "."

defineOptions({ inheritAttrs: false })
const { value, label, description, disabled, id: idProp, ariaDescribedby, class: className } = defineProps<RadioGroupItemProps>()
const slots = defineSlots<{ label?(): unknown; description?(): unknown }>()
const group = inject(
  radioGroupKey,
  computed(() => ({ disabled: false, variant: "default" as const })),
)
const initial = useInitial(() => group.value.value === value)

function hasNodes(nodes: unknown): boolean {
  if (!Array.isArray(nodes)) return nodes != null
  return (nodes as VNode[]).some((node) =>
    node.type === Fragment ? hasNodes(node.children) : node.type !== Comment && !(node.type === Text && String(node.children).trim() === ""),
  )
}

const generatedId = useId()
const descriptionId = useId()
const hasLabelSlot = () => Boolean(slots.label && hasNodes(slots.label()))
const hasDescriptionSlot = () => Boolean(slots.description && hasNodes(slots.description()))
// Functions, read on every render: a computed can't see a slot that comes or goes.
const labelled = () => Boolean(label) || hasLabelSlot()
const described = () => labelled() && (Boolean(description) || hasDescriptionSlot())
const id = () => idProp ?? (labelled() ? generatedId : undefined)
const describedBy = () => [ariaDescribedby, described() ? descriptionId : undefined].filter(Boolean).join(" ") || undefined
</script>

<template>
  <LabelRow
    v-if="labelled()"
    :id="id()!"
    :label="label"
    :description="description"
    :description-id="descriptionId"
    :disabled="group.disabled || disabled"
    :class="cn(group.variant === 'card' && radioGroupCardClassName, className)"
  >
    <template v-if="hasLabelSlot()" #label><slot name="label" /></template>
    <template v-if="hasDescriptionSlot()" #description><slot name="description" /></template>
    <RadioGroupItem data-slot="radio-group-item" v-bind="$attrs" :id="id()" :value="value" :disabled="disabled" :aria-describedby="describedBy()" :class="radioGroupItemClassName">
      <RadioGroupIndicator data-slot="radio-group-indicator" :data-initial="initial || undefined" :class="radioGroupIndicatorClassName" />
    </RadioGroupItem>
  </LabelRow>
  <RadioGroupItem v-else data-slot="radio-group-item" v-bind="$attrs" :id="id()" :value="value" :disabled="disabled" :aria-describedby="describedBy()" :class="cn(radioGroupItemClassName, className)">
    <RadioGroupIndicator data-slot="radio-group-indicator" :data-initial="initial || undefined" :class="radioGroupIndicatorClassName" />
  </RadioGroupItem>
</template>
