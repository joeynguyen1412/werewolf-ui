<script setup lang="ts">
import { computed, inject } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  metadataIconClassName,
  metadataItemVariants,
  metadataLabelContentClassName,
  metadataLabelVariants,
  metadataOrientationKey,
  metadataValueVariants,
  type MetadataItemProps,
} from "."

const { label, orientation: orientationProp, class: className } = defineProps<MetadataItemProps>()
// leading-icon: a decorative Tabler icon before the label, :size="16". The default slot is the value: text, or any
// components (Badge, Avatar and a name, a link, a small Button).
const slots = defineSlots<{ default?(): unknown; label?(): unknown; "leading-icon"?(): unknown }>()
const list = inject(metadataOrientationKey)
// A dt and a dd are only valid inside a dl.
if (!list) throw new Error("MetadataItem must be inside a Metadata")
const orientation = computed(() => orientationProp ?? list.value)
</script>

<template>
  <div data-slot="metadata-item" :data-orientation="orientation" :class="cn(metadataItemVariants({ orientation, list }), className)">
    <dt data-slot="metadata-label" :class="metadataLabelVariants({ orientation })">
      <span data-slot="metadata-label-content" :class="metadataLabelContentClassName">
        <span v-if="slots['leading-icon']" data-slot="metadata-icon" aria-hidden="true" :class="metadataIconClassName"><slot name="leading-icon" /></span>
        <slot name="label">{{ label }}</slot>
      </span>
    </dt>
    <dd data-slot="metadata-value" :class="metadataValueVariants({ orientation })"><slot /></dd>
  </div>
</template>
