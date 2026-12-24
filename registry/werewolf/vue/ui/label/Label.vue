<script setup lang="ts">
import { computed, ref, useAttrs } from "vue"
import { IconInfoCircle } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Tooltip } from "@/registry/werewolf/vue/ui/tooltip"
import {
  labelClassName,
  labelGroupClassName,
  labelIconClassName,
  labelInfoClassName,
  labelMarkerClassName,
  labelOptionalClassName,
  type LabelProps,
} from "."

defineOptions({ inheritAttrs: false })
const {
  disabled = false,
  required = false,
  optional = false,
  requiredText = "Required",
  optionalText = "Optional",
  tooltip,
  tooltipLabel,
  for: htmlFor,
  class: className,
} = defineProps<LabelProps>()
// leading-icon: a decorative Tabler icon before the text, :size="16". Hidden from screen readers.
const slots = defineSlots<{ default?(): unknown; "leading-icon"?(): unknown; tooltip?(): unknown }>()
const attrs = useAttrs()
// A function, read on every render: a computed can't see a slot that comes or goes.
const hasTooltip = () => Boolean(tooltip) || Boolean(slots.tooltip)
// A data-slot passed in (FieldLabel's) goes on the outer element, so a Field lays out the label and its button as one part.
const labelAttrs = computed(() => {
  const { "data-slot": _slot, ...rest } = attrs
  return rest
})
// The tooltip opens on hover and focus, and a press toggles it, so it also opens on touch screens, where nothing hovers.
const open = ref(false)
function toggle(event: MouseEvent) {
  // The primitive closes the tooltip on a press; a press here toggles it instead.
  event.preventDefault()
  open.value = !open.value
}
</script>

<template>
  <label v-if="!hasTooltip()" data-slot="label" :data-disabled="disabled ? '' : undefined" :for="htmlFor" v-bind="attrs" :class="cn(labelClassName, className)">
    <span v-if="slots['leading-icon']" data-slot="label-icon" aria-hidden="true" :class="labelIconClassName"><slot name="leading-icon" /></span>
    <slot />
    <!-- Hidden from screen readers: the control's required attribute says it once, in their words. -->
    <span v-if="required" data-slot="label-marker" aria-hidden="true" :class="labelMarkerClassName">{{ requiredText }}</span>
    <span v-if="optional" data-slot="label-optional" :class="labelOptionalClassName">{{ optionalText }}</span>
  </label>
  <!-- The info button stays outside the <label>, or its name would become part of the control's name. -->
  <span v-else :data-slot="(attrs['data-slot'] as string | undefined) ?? 'label'" :class="cn(labelGroupClassName, className)">
    <label data-slot="label-text" :data-disabled="disabled ? '' : undefined" :for="htmlFor" v-bind="labelAttrs" :class="labelClassName">
      <span v-if="slots['leading-icon']" data-slot="label-icon" aria-hidden="true" :class="labelIconClassName"><slot name="leading-icon" /></span>
      <slot />
      <span v-if="required" data-slot="label-marker" aria-hidden="true" :class="labelMarkerClassName">{{ requiredText }}</span>
      <span v-if="optional" data-slot="label-optional" :class="labelOptionalClassName">{{ optionalText }}</span>
    </label>
    <Tooltip v-model:open="open" :content="tooltip">
      <template v-if="slots.tooltip" #content><slot name="tooltip" /></template>
      <button type="button" data-slot="label-info" :aria-label="tooltipLabel" :class="labelInfoClassName" @click="toggle">
        <IconInfoCircle :size="16" />
      </button>
    </Tooltip>
  </span>
</template>
