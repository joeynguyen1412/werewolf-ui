<script setup lang="ts">
import { computed, getCurrentInstance, ref, useId } from "vue"
import { IconCalendar } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { datePickerControl, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import { Calendar, type DateRange } from "@/registry/werewolf/vue/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/werewolf/vue/ui/popover"
import { datePickerTriggerClassNames, formatValue, isEmpty, type DatePickerProps } from "."

// Token bindings mirror components/date-picker.spec.json. A field-looking trigger that opens a Calendar in a Popover.
// Attributes go on the trigger.
defineOptions({ inheritAttrs: false })
const {
  mode = "single",
  value: valueProp,
  defaultValue,
  disabled,
  minDate,
  maxDate,
  locale,
  weekStartsOn,
  numberOfMonths,
  captionLayout,
  rangeStartLabel,
  rangeEndLabel,
  placeholder = "Pick a date",
  modal,
  size = "md",
  id,
  ariaLabel,
  ariaLabelledby,
  ariaDescribedby,
  class: className,
} = defineProps<DatePickerProps>()
const emit = defineEmits<{ "update:value": [value: Date | DateRange | undefined] }>()
const instance = getCurrentInstance()
const isControlled = () => {
  const raw = instance?.vnode.props
  return raw != null && "value" in raw
}
const internal = ref<Date | DateRange | undefined>(defaultValue)
const current = computed(() => (isControlled() ? valueProp : internal.value))
const open = ref(false)
// Range mode only: the range being picked while the popover is open. The app hears about it once it is complete.
const draft = ref<DateRange | undefined>(undefined)
const valueId = useId()
// A label (for, aria-label or aria-labelledby) replaces the button's text as its name, so the picked date joins the
// description, ahead of the caller's hint. Without one the text is the name already.
const labeled = computed(() => id !== undefined || ariaLabel !== undefined || ariaLabelledby !== undefined)
const describedBy = computed(() => [labeled.value ? valueId : undefined, ariaDescribedby].filter(Boolean).join(" ") || undefined)
const empty = computed(() => isEmpty(current.value))

function commit(next: Date | DateRange | undefined) {
  if (!isControlled()) internal.value = next
  emit("update:value", next)
}

// Opening starts the draft from the value; closing (Escape, an outside click) drops it, so a start without an end
// never reaches the app.
function onOpenChange(next: boolean | undefined) {
  if (next) draft.value = current.value as DateRange | undefined
  open.value = Boolean(next)
}

function onRangeChange(next: Date | DateRange | undefined) {
  const picked = next as DateRange | undefined
  draft.value = picked
  if (picked === undefined) {
    // Clicking the day of a one-day range clears it.
    commit(undefined)
  } else if (picked.from && picked.to) {
    // A complete range is the answer; close so the popover never needs a Done button.
    commit(picked)
    open.value = false
  }
}

function onSingleChange(next: Date | DateRange | undefined) {
  commit(next)
  // A picked date is the answer; close so the popover never needs a Done button.
  if (next) open.value = false
}

const calendarShared = computed(() => ({ autoFocus: true, disabled, minDate, maxDate, locale, weekStartsOn, numberOfMonths, captionLayout }))

const trigger = ref<HTMLButtonElement | null>(null)
useAgentControl(() =>
  datePickerControl({
    trigger: () => trigger.value,
    mode,
    value: current.value,
    placeholder,
    minDate,
    maxDate,
    disabled,
    onCommit: (next) => {
      commit(next)
      draft.value = next instanceof Date ? undefined : next
      if (open.value) open.value = false
    },
  }),
)
</script>

<template>
  <Popover :open="open" :modal="modal" @update:open="onOpenChange">
    <PopoverTrigger as-child>
      <button
        ref="trigger"
        v-bind="$attrs"
        :id="id"
        type="button"
        data-slot="date-picker-trigger"
        :data-placeholder="empty ? '' : undefined"
        :disabled="disabled === true"
        :aria-label="ariaLabel"
        :aria-labelledby="ariaLabelledby"
        :aria-describedby="describedBy"
        :class="cn(datePickerTriggerClassNames[size], className)"
      >
        <IconCalendar :size="size === 'xl' ? 20 : 16" aria-hidden="true" data-slot="date-picker-icon" />
        <span :id="valueId" :class="empty && disabled !== true ? 'truncate text-text-secondary' : 'truncate'">
          {{ current && !empty ? formatValue(current, locale) : placeholder }}
        </span>
      </button>
    </PopoverTrigger>
    <PopoverContent align="start" :aria-label="ariaLabel ?? placeholder" class="w-auto p-0">
      <Calendar
        v-if="mode === 'range'"
        v-bind="calendarShared"
        mode="range"
        :value="draft"
        :range-start-label="rangeStartLabel"
        :range-end-label="rangeEndLabel"
        @update:value="onRangeChange"
      />
      <Calendar v-else v-bind="calendarShared" :value="current as Date | undefined" @update:value="onSingleChange" />
    </PopoverContent>
  </Popover>
</template>
