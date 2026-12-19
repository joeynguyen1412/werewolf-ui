<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue"
import { IconCheck, IconCopy } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { ICON_SIZE, copyButtonVariants, type CopyButtonProps } from "."

const {
  value,
  label = "Copy",
  copiedLabel = "Copied",
  size = "md",
  variant = "ghost",
  iconOnly = true,
  timeout = 2000,
  disabled = false,
  type = "button",
  ariaLabel,
  class: className,
} = defineProps<CopyButtonProps>()
const emit = defineEmits<{ copy: [value: string] }>()
const copied = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => clearTimeout(timer))

async function copy(event: MouseEvent) {
  if (event.defaultPrevented || disabled) return
  const write = navigator.clipboard?.writeText
  if (!write) return
  try {
    await write.call(navigator.clipboard, value)
    copied.value = true
    emit("copy", value)
    clearTimeout(timer)
    if (timeout > 0) timer = setTimeout(() => (copied.value = false), timeout)
  } catch {
    // Blocked clipboard permissions must not report a false copied state.
  }
}
const accessibleName = computed(() => (copied.value ? copiedLabel : (ariaLabel ?? label)))
</script>

<template>
  <!-- type="button" by default, so a copy button inside a form never submits it by accident. -->
  <button
    :type="type"
    data-slot="copy-button"
    :data-variant="variant"
    :data-size="size"
    :data-icon-only="iconOnly || undefined"
    :data-copied="copied || undefined"
    :aria-label="accessibleName"
    :disabled="disabled"
    :class="cn(copyButtonVariants({ variant, size, iconOnly }), className)"
    @click="copy"
  >
    <!-- Both marks stay mounted in one cell, so the copy icon can shrink and fade while the check draws. -->
    <span data-slot="copy-button-icon" aria-hidden="true" class="grid *:col-start-1 *:row-start-1">
      <IconCopy
        data-slot="copy-button-copy"
        :size="ICON_SIZE[size]"
        :class="cn('origin-center transition-opacity duration-fast ease-standard motion-safe:transition-[opacity,scale]', copied && 'opacity-0 motion-safe:icon-leave-scale')"
      />
      <IconCheck
        data-slot="copy-button-check"
        :data-copied="copied || undefined"
        :size="ICON_SIZE[size]"
        :class="cn('icon-check-draw transition-opacity duration-fast ease-standard', !copied && 'opacity-0')"
      />
    </span>
    <span v-if="!iconOnly" data-slot="copy-button-label" aria-hidden="true" class="grid *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard">
      <span :class="cn(copied && 'opacity-0')">{{ label }}</span>
      <span :class="cn(!copied && 'opacity-0')">{{ copiedLabel }}</span>
    </span>
    <span data-slot="copy-button-status" role="status" class="sr-only">{{ copied ? copiedLabel : "" }}</span>
  </button>
</template>
