<script setup lang="ts">
import { nextTick, onMounted, ref, useId } from "vue"

import { padTime, timePickerOptionClassName } from "."

const { label, values, selected, slot } = defineProps<{
  label: string
  values: number[]
  selected: number | undefined
  slot: "hour" | "minute"
}>()
const emit = defineEmits<{ select: [value: number] }>()
const headingId = useId()
const list = ref<HTMLElement | null>(null)

// The hour column takes the focus when the popover opens: the picked hour, or 00. The picked option scrolls into view.
onMounted(async () => {
  await nextTick()
  const options = [...(list.value?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [])]
  const picked = selected === undefined ? undefined : options[values.indexOf(selected)]
  picked?.scrollIntoView?.({ block: "nearest" })
  if (slot === "hour") (picked ?? options[0])?.focus()
})

function onKeydown(event: KeyboardEvent) {
  const items = [...(event.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>('[role="option"]')]
  const index = items.indexOf(document.activeElement as HTMLButtonElement)
  const vertical = event.key === "ArrowDown" || event.key === "ArrowUp"
  const next =
    index < 0 && vertical
      ? 0
      : event.key === "Home"
        ? 0
        : event.key === "End"
          ? items.length - 1
          : event.key === "ArrowDown"
            ? Math.min(index + 1, items.length - 1)
            : event.key === "ArrowUp"
              ? Math.max(index - 1, 0)
              : null
  if (next === null) return
  event.preventDefault()
  items[next]?.focus()
}
</script>

<template>
  <div class="flex w-16 flex-col gap-2xs">
    <span :id="headingId" class="px-sm text-xs font-medium text-text-secondary">{{ label }}</span>
    <div ref="list" role="listbox" :aria-labelledby="headingId" :data-slot="slot" class="flex max-h-48 flex-col overflow-y-auto" @keydown="onKeydown">
      <button
        v-for="value in values"
        :key="value"
        type="button"
        role="option"
        :aria-selected="value === selected"
        tabindex="-1"
        :class="timePickerOptionClassName"
        @click="emit('select', value)"
      >
        {{ padTime(value) }}
      </button>
    </div>
  </div>
</template>
