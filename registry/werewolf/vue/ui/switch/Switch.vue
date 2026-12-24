<script setup lang="ts">
import { Comment, Fragment, Text, nextTick, ref, useId, type VNode } from "vue"
import { SwitchRoot, SwitchThumb } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { elementOf, toggleControl, useAgentControl, useFormReset } from "@/registry/werewolf/vue/lib/agent-control"
import { LabelRow } from "@/registry/werewolf/vue/ui/label"
import { switchThumbVariants, switchVariants, type SwitchProps } from "."

// Attributes (aria-invalid, data-agent-risk, focus and click listeners) go on the switch control, not on LabelRow.
defineOptions({ inheritAttrs: false })
const {
  size = "lg",
  label,
  description,
  requiredText,
  defaultChecked,
  disabled,
  required,
  name,
  value,
  id: idProp,
  ariaDescribedby,
  class: className,
} = defineProps<SwitchProps>()
const slots = defineSlots<{ label?(): unknown; description?(): unknown }>()
/** On or off, with v-model:checked. */
const checked = defineModel<boolean | undefined>("checked", { default: undefined })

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
const track = ref()
const initialChecked = checked.value ?? defaultChecked ?? false
useFormReset(
  () => elementOf(track.value),
  async () => {
    if ((checked.value ?? initialChecked) !== initialChecked) checked.value = initialChecked
    await nextTick()
    const field = elementOf(track.value)?.nextElementSibling
    if (field instanceof HTMLInputElement && field.name === name) field.checked = Boolean(checked.value ?? initialChecked)
  },
)
useAgentControl(() => toggleControl(() => elementOf(track.value), { kind: "switch" }))
</script>

<template>
  <LabelRow
    v-if="labelled()"
    :id="id()!"
    :label="label"
    :description="description"
    :description-id="descriptionId"
    :required="required"
    :required-text="requiredText"
    :disabled="disabled"
    :size="size === 'xl' ? 'lg' : size"
    :class="className"
  >
    <template v-if="hasLabelSlot()" #label><slot name="label" /></template>
    <template v-if="hasDescriptionSlot()" #description><slot name="description" /></template>
    <SwitchRoot
      ref="track"
      data-slot="switch"
      v-bind="$attrs"
      :id="id()"
      v-model="checked"
      :data-size="size"
      :default-value="defaultChecked"
      :disabled="disabled"
      :required="required"
      :name="name"
      :value="value"
      :aria-describedby="describedBy()"
      :class="switchVariants({ size })"
    >
      <SwitchThumb data-slot="switch-thumb" :class="switchThumbVariants({ size })" />
    </SwitchRoot>
  </LabelRow>
  <SwitchRoot
    ref="track"
    v-else
    data-slot="switch"
    v-bind="$attrs"
    :id="id()"
    v-model="checked"
    :data-size="size"
    :default-value="defaultChecked"
    :disabled="disabled"
    :required="required"
    :name="name"
    :value="value"
    :aria-describedby="describedBy()"
    :class="cn(switchVariants({ size }), className)"
  >
    <SwitchThumb data-slot="switch-thumb" :class="switchThumbVariants({ size })" />
  </SwitchRoot>
</template>
