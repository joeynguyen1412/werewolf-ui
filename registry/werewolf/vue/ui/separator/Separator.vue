<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import {
  separatorLabelClassName,
  separatorLineClassName,
  separatorVariants,
  separatorWrapperClassName,
  type SeparatorProps,
} from "."

const { orientation = "horizontal", decorative = true, label, class: className } = defineProps<SeparatorProps>()
const slots = defineSlots<{ label?(): unknown }>()
// Only a horizontal line takes a label.
// A function, read on every render: a computed can't see a slot that comes or goes.
const labelled = () => orientation === "horizontal" && (Boolean(slots.label) || Boolean(label))
</script>

<!-- A decorative line has no role. A semantic one is a separator; horizontal is its implicit orientation, so only a
     vertical one says which way it runs. -->
<template>
  <div
    data-slot="separator"
    :data-orientation="orientation"
    :role="decorative ? 'none' : 'separator'"
    :aria-orientation="!decorative && orientation === 'vertical' ? 'vertical' : undefined"
    :class="labelled() ? cn(separatorWrapperClassName, className) : cn(separatorVariants({ orientation }), className)"
  >
    <template v-if="labelled()">
      <span data-slot="separator-line" :class="separatorLineClassName" />
      <span data-slot="separator-label" :class="separatorLabelClassName"><slot name="label">{{ label }}</slot></span>
      <span data-slot="separator-line" :class="separatorLineClassName" />
    </template>
  </div>
</template>
