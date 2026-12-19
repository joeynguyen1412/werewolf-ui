<script setup lang="ts">
import { useId } from "vue"
import { IconAlertCircle, IconAlertTriangle, IconCircleCheck, IconInfoCircle, IconX } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { alertClassName, alertCloseClassName, alertColors, alertIconClassName, alertIconColors, type AlertProps } from "."

const {
  variant = "info",
  title,
  hideIcon = false,
  dismissible = false,
  dismissLabel,
  class: className,
  ariaLabel,
  ariaLabelledby: ariaLabelledBy,
} = defineProps<AlertProps>()
const emit = defineEmits<{ dismiss: [] }>()
const slots = defineSlots<{ default?(): unknown; title?(): unknown; icon?(): unknown; action?(): unknown }>()
const titleId = useId()
const icons = { info: IconInfoCircle, success: IconCircleCheck, warning: IconAlertTriangle, danger: IconAlertCircle }
</script>

<template>
  <section
    data-slot="alert"
    :data-variant="variant"
    :aria-label="ariaLabel"
    :aria-labelledby="ariaLabelledBy ?? (ariaLabel ? undefined : titleId)"
    :class="cn(alertClassName, alertColors[variant], className)"
  >
    <span v-if="!hideIcon" data-slot="alert-icon" aria-hidden="true" :class="cn(alertIconClassName, alertIconColors[variant])">
      <slot name="icon"><component :is="icons[variant]" :size="16" /></slot>
    </span>
    <div data-slot="alert-content" class="flex min-w-0 flex-1 flex-col gap-xs">
      <h3 :id="titleId" data-slot="alert-title" class="font-medium"><slot name="title">{{ title }}</slot></h3>
      <div v-if="slots.default" data-slot="alert-body" class="text-sm"><slot /></div>
      <div v-if="slots.action" data-slot="alert-actions" class="py-xs"><slot name="action" /></div>
    </div>
    <button v-if="dismissible" data-slot="alert-close" type="button" :aria-label="dismissLabel" :class="alertCloseClassName" @click="emit('dismiss')">
      <IconX :size="16" aria-hidden="true" />
    </button>
  </section>
</template>
