<script setup lang="ts">
import { computed, ref, useId } from "vue"
import { CheckboxIndicator, CheckboxRoot } from "reka-ui"
import { IconCheck, IconMinus } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { elementOf, toggleControl, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import { LabelRow } from "@/registry/werewolf/vue/ui/label"
import { checkboxClassName, checkboxIndicatorClassName, type CheckboxChecked, type CheckboxProps } from "."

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
const slots = defineSlots<{ label?(): unknown; description?(): unknown }>()
/** On, off or "indeterminate" (partly on), with v-model:checked. */
const checked = defineModel<CheckboxChecked | undefined>("checked", { default: undefined })

const generatedId = useId()
const descriptionId = useId()
const labelled = computed(() => Boolean(label) || Boolean(slots.label))
const described = computed(() => labelled.value && (Boolean(description) || Boolean(slots.description)))
const id = computed(() => idProp ?? (labelled.value ? generatedId : undefined))
const describedBy = computed(() => [ariaDescribedby, described.value ? descriptionId : undefined].filter(Boolean).join(" ") || undefined)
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
    <template v-if="slots.label" #label><slot name="label" /></template>
    <template v-if="slots.description" #description><slot name="description" /></template>
    <CheckboxRoot
      ref="box"
      :id="id"
      v-model="checked"
      data-slot="checkbox"
      :default-value="defaultChecked"
      :disabled="disabled"
      :required="required"
      :name="name"
      :value="value"
      :aria-describedby="describedBy"
      :aria-invalid="invalid || undefined"
      :class="checkboxClassName"
    >
      <CheckboxIndicator data-slot="checkbox-indicator" :class="checkboxIndicatorClassName">
        <!-- The indicator shows on and partly on; the box's data-state picks the glyph. Icons as in a 16px control. -->
        <IconCheck :size="16" class="in-data-[state=indeterminate]:hidden" />
        <IconMinus :size="16" class="hidden in-data-[state=indeterminate]:block" />
      </CheckboxIndicator>
    </CheckboxRoot>
  </LabelRow>
  <CheckboxRoot
    ref="box"
    v-else
    :id="id"
    v-model="checked"
    data-slot="checkbox"
    :default-value="defaultChecked"
    :disabled="disabled"
    :required="required"
    :name="name"
    :value="value"
    :aria-describedby="describedBy"
    :aria-invalid="invalid || undefined"
    :class="cn(checkboxClassName, className)"
  >
    <CheckboxIndicator data-slot="checkbox-indicator" :class="checkboxIndicatorClassName">
      <IconCheck :size="16" class="in-data-[state=indeterminate]:hidden" />
      <IconMinus :size="16" class="hidden in-data-[state=indeterminate]:block" />
    </CheckboxIndicator>
  </CheckboxRoot>
</template>
