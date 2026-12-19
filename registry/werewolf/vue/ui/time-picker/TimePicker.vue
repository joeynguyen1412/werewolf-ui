<script setup lang="ts">
import { computed, ref, useId } from "vue"
import { IconClock } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/werewolf/vue/ui/popover"
import TimePickerColumn from "./TimePickerColumn.vue"
import { MINUTE_STEPS, formatTime, minuteSteps, parseTime, timePickerTriggerClassNames, type TimePickerParts, type TimePickerProps } from "."

const {
  value,
  defaultValue,
  minuteStep = 5,
  placeholder = "Pick a time",
  disabled = false,
  modal,
  size = "md",
  hourLabel = "Hours",
  minuteLabel = "Minutes",
  name,
  id,
  ariaLabel,
  ariaLabelledby,
  ariaDescribedby,
  class: className,
} = defineProps<TimePickerProps>()
defineOptions({ inheritAttrs: false })
const emit = defineEmits<{ "update:value": [value: string] }>()

if (!MINUTE_STEPS.includes(Number(minuteStep) as (typeof MINUTE_STEPS)[number])) throw new RangeError("TimePicker minuteStep must be 1, 5, 15 or 30")

const internal = ref(defaultValue)
const open = ref(false)
const draft = ref<Partial<TimePickerParts>>({})
const current = computed(() => parseTime(value !== undefined ? value : internal.value))
const valueId = useId()
const labeled = computed(() => id !== undefined || ariaLabel !== undefined || ariaLabelledby !== undefined)
const describedBy = computed(() => [labeled.value ? valueId : undefined, ariaDescribedby].filter(Boolean).join(" ") || undefined)
const hours = Array.from({ length: 24 }, (_, hour) => hour)
const minutes = computed(() => minuteSteps(Number(minuteStep)))

function commit(next: string) {
  if (value === undefined) internal.value = next
  emit("update:value", next)
}

function onOpenChange(next: boolean | undefined) {
  if (next) draft.value = { ...(current.value ?? {}) }
  open.value = next === true
}

function pick(part: "hour" | "minute", picked: number) {
  const next = { ...draft.value, [part]: picked }
  draft.value = next
  if (next.hour === undefined || next.minute === undefined) return
  commit(formatTime(next.hour, next.minute))
  if (part === "minute") open.value = false
}
</script>

<template>
  <Popover :open="open" :modal="modal" @update:open="onOpenChange">
    <PopoverTrigger as-child>
      <button
        v-bind="$attrs"
        :id="id"
        type="button"
        data-slot="time-picker-trigger"
        :data-placeholder="current ? undefined : ''"
        :disabled="disabled"
        :aria-label="ariaLabel"
        :aria-labelledby="ariaLabelledby"
        :aria-describedby="describedBy"
        :class="cn(timePickerTriggerClassNames[size], className)"
      >
        <IconClock :size="size === 'xl' ? 20 : 16" aria-hidden="true" data-slot="time-picker-icon" />
        <span :id="valueId" :class="!current && disabled !== true ? 'truncate text-text-secondary' : 'truncate'">{{
          current ? formatTime(current.hour, current.minute) : placeholder
        }}</span>
      </button>
    </PopoverTrigger>
    <PopoverContent align="start" :aria-label="ariaLabel ?? placeholder" class="w-auto">
      <div class="flex gap-sm">
        <TimePickerColumn :label="hourLabel" :values="hours" :selected="draft.hour" slot="hour" @select="(hour) => pick('hour', hour)" />
        <TimePickerColumn :label="minuteLabel" :values="minutes" :selected="draft.minute" slot="minute" @select="(minute) => pick('minute', minute)" />
      </div>
    </PopoverContent>
  </Popover>
  <input v-if="name" type="hidden" :name="name" :value="current ? formatTime(current.hour, current.minute) : ''" :disabled="disabled || undefined" />
</template>
