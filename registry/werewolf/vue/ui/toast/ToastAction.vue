<script setup lang="ts">
import { inject } from "vue"

import { Button } from "@/registry/werewolf/vue/ui/button"
import { toastCloseKey, type ToastActionProps } from "."

const { altText, class: className } = defineProps<ToastActionProps>()
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const close = inject(toastCloseKey, () => {})

// One small secondary button. The toast closes when it is pressed.
function press(event: MouseEvent) {
  emit("click", event)
  if (!event.defaultPrevented) close()
}
</script>

<!-- Screen readers hear altText in its place when the toast arrives. -->
<template>
  <Button data-slot="toast-action" variant="secondary" size="sm" :class="className" data-toast-announce-exclude="" :data-toast-announce-alt="altText" @click="press">
    <slot />
  </Button>
</template>
