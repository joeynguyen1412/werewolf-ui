<script setup lang="ts">
import { computed, ref, useId } from "vue"
import { SwitchRoot, SwitchThumb } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { elementOf, toggleControl, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import { LabelRow } from "@/registry/werewolf/vue/ui/label"
import { switchThumbVariants, switchVariants, type SwitchProps } from "."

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

const generatedId = useId()
const descriptionId = useId()
const labelled = computed(() => Boolean(label) || Boolean(slots.label))
const described = computed(() => labelled.value && (Boolean(description) || Boolean(slots.description)))
const id = computed(() => idProp ?? (labelled.value ? generatedId : undefined))
const describedBy = computed(() => [ariaDescribedby, described.value ? descriptionId : undefined].filter(Boolean).join(" ") || undefined)
const track = ref()
useAgentControl(() => toggleControl(() => elementOf(track.value), { kind: "switch" }))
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
    :size="size === 'xl' ? 'lg' : size"
    :class="className"
  >
    <template v-if="slots.label" #label><slot name="label" /></template>
    <template v-if="slots.description" #description><slot name="description" /></template>
    <SwitchRoot
      ref="track"
      :id="id"
      v-model="checked"
      data-slot="switch"
      :data-size="size"
      :default-value="defaultChecked"
      :disabled="disabled"
      :required="required"
      :name="name"
      :value="value"
      :aria-describedby="describedBy"
      :class="switchVariants({ size })"
    >
      <SwitchThumb data-slot="switch-thumb" :class="switchThumbVariants({ size })" />
    </SwitchRoot>
  </LabelRow>
  <SwitchRoot
    ref="track"
    v-else
    :id="id"
    v-model="checked"
    data-slot="switch"
    :data-size="size"
    :default-value="defaultChecked"
    :disabled="disabled"
    :required="required"
    :name="name"
    :value="value"
    :aria-describedby="describedBy"
    :class="cn(switchVariants({ size }), className)"
  >
    <SwitchThumb data-slot="switch-thumb" :class="switchThumbVariants({ size })" />
  </SwitchRoot>
</template>
