<script setup lang="ts">
import { Comment, Fragment, Text, computed, ref, useAttrs, useId, type VNode } from "vue"
import { CheckboxIndicator, CheckboxRoot } from "reka-ui"
import { IconCheck, IconMinus } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { useInitial } from "@/registry/werewolf/vue/lib/presence"
import { elementOf, toggleControl, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import { LabelRow } from "@/registry/werewolf/vue/ui/label"
import { checkboxClassName, checkboxIndicatorClassName, type CheckboxChecked, type CheckboxProps } from "."

// Attributes (aria-invalid, data-agent-risk, focus and click listeners) go on the checkbox control, not on LabelRow.
defineOptions({ inheritAttrs: false })
const {
  invalid = false,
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
} = defineProps<CheckboxProps>()
const attrs = useAttrs()
const slots = defineSlots<{ label?(): unknown; description?(): unknown }>()
/** On, off or "indeterminate" (partly on), with v-model:checked. */
const checked = defineModel<CheckboxChecked | undefined>("checked", { default: undefined })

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
const labelled = computed(() => Boolean(label) || hasLabelSlot())
const described = computed(() => labelled.value && (Boolean(description) || hasDescriptionSlot()))
const id = computed(() => idProp ?? (labelled.value ? generatedId : undefined))
const describedBy = computed(() => [ariaDescribedby, described.value ? descriptionId : undefined].filter(Boolean).join(" ") || undefined)
const ariaInvalid = computed(() => (invalid ? true : (attrs["aria-invalid"] as boolean | "true" | "false" | undefined)))
const initial = useInitial(() => Boolean(checked.value ?? defaultChecked))
const box = ref()
useAgentControl(() => toggleControl(() => elementOf(box.value), { kind: "checkbox" }))
</script>

<template>
  <LabelRow
    v-if="labelled"
    :id="id!"
    :label="label"
    :description="description"
    :description-id="descriptionId"
    :required="required"
    :required-text="requiredText"
    :disabled="disabled"
    :class="className"
  >
    <template v-if="hasLabelSlot()" #label><slot name="label" /></template>
    <template v-if="hasDescriptionSlot()" #description><slot name="description" /></template>
    <CheckboxRoot
      ref="box"
      data-slot="checkbox"
      v-bind="$attrs"
      :id="id"
      v-model="checked"
      :default-value="defaultChecked"
      :disabled="disabled"
      :required="required"
      :name="name"
      :value="value"
      :aria-describedby="describedBy"
      :aria-invalid="ariaInvalid"
      :class="checkboxClassName"
    >
      <CheckboxIndicator data-slot="checkbox-indicator" :data-initial="initial || undefined" :class="checkboxIndicatorClassName">
        <!-- The indicator shows on and partly on; the box's data-state picks the glyph. Icons as in a 16px control. -->
        <IconCheck :size="16" class="in-data-[state=indeterminate]:hidden" />
        <IconMinus :size="16" class="hidden in-data-[state=indeterminate]:block" />
      </CheckboxIndicator>
    </CheckboxRoot>
  </LabelRow>
  <CheckboxRoot
    ref="box"
    v-else
    data-slot="checkbox"
    v-bind="$attrs"
    :id="id"
    v-model="checked"
    :default-value="defaultChecked"
    :disabled="disabled"
    :required="required"
    :name="name"
    :value="value"
    :aria-describedby="describedBy"
    :aria-invalid="ariaInvalid"
    :class="cn(checkboxClassName, className)"
  >
    <CheckboxIndicator data-slot="checkbox-indicator" :data-initial="initial || undefined" :class="checkboxIndicatorClassName">
      <IconCheck :size="16" class="in-data-[state=indeterminate]:hidden" />
      <IconMinus :size="16" class="hidden in-data-[state=indeterminate]:block" />
    </CheckboxIndicator>
  </CheckboxRoot>
</template>
