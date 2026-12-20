<script setup lang="ts">
import { inject, ref, type HTMLAttributes } from "vue"
import { IconX } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { DEFAULT_LABELS, toastCloseClassName, toastCloseKey, toastLabelsKey } from "."

const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const words = inject(toastLabelsKey, ref(DEFAULT_LABELS))
const close = inject(toastCloseKey, () => {})

function press(event: MouseEvent) {
  emit("click", event)
  if (!event.defaultPrevented) close()
}
</script>

<!-- Left out of what screen readers hear when the toast arrives: its name is a word, not news. -->
<template>
  <button type="button" data-slot="toast-close" data-toast-announce-exclude="" :class="cn(toastCloseClassName, className)" @click="press">
    <IconX :size="16" aria-hidden="true" />
    <span class="sr-only">{{ words.dismiss }}</span>
  </button>
</template>
