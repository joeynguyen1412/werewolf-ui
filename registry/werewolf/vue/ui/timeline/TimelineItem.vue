<script setup lang="ts">
import { computed, inject } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  DEFAULT_STATUS_LABELS,
  bodySpacingClassNames,
  horizontalItemMinWidthClassNames,
  timelineBodyClassName,
  timelineConnectorClassNames,
  timelineContentSizeClassNames,
  timelineDescriptionClassName,
  timelineDescriptionSizeClassNames,
  timelineDotBaseClassName,
  timelineDotClassNames,
  timelineDotSizeClassNames,
  timelineHeaderClassNames,
  timelineIconBaseClassName,
  timelineIconClassNames,
  timelineIconSizeClassNames,
  timelineItemClassNames,
  timelineItemGapClassNames,
  timelineKey,
  timelineMarkerBoxClassName,
  timelineMarkerBoxSizeClassNames,
  timelineRailClassNames,
  timelineTimeClassName,
  timelineTimeSizeClassNames,
  timelineTitleClassName,
  timelineTitleSizeClassNames,
  verticalHeaderSizeClassNames,
  type TimelineItemProps,
} from "."

const { status = "default", title, time, dateTime, description, current, last = false, class: className } = defineProps<TimelineItemProps>()
const slots = defineSlots<{ default?(): unknown; icon?(): unknown; avatar?(): unknown; title?(): unknown; time?(): unknown; description?(): unknown }>()
const timeline = inject(
  timelineKey,
  computed(() => ({ orientation: "vertical" as const, size: "md" as const, labels: DEFAULT_STATUS_LABELS })),
)
const orientation = computed(() => timeline.value.orientation)
const size = computed(() => timeline.value.size)
const vertical = computed(() => orientation.value === "vertical")
// Functions, read on every render: a computed can't see a slot that comes or goes.
const marker = () => (slots.avatar ? "avatar" : slots.icon ? "icon" : "dot")
const hasTitle = () => Boolean(title || slots.title)
const hasTime = () => Boolean(time || slots.time)
</script>

<template>
  <li
    data-slot="timeline-item"
    :data-status="status"
    :data-marker="marker()"
    :data-current="current || undefined"
    :data-last="last || undefined"
    :aria-current="current ? 'step' : undefined"
    :class="cn(timelineItemClassNames[orientation], timelineItemGapClassNames[size], !vertical && horizontalItemMinWidthClassNames[size], className)"
  >
    <div data-slot="timeline-rail" aria-hidden="true" :class="timelineRailClassNames[orientation]">
      <span data-slot="timeline-marker" :class="cn(timelineMarkerBoxClassName, timelineMarkerBoxSizeClassNames[size])">
        <slot v-if="slots.avatar" name="avatar" />
        <span v-else-if="slots.icon" :class="cn(timelineIconBaseClassName, timelineIconClassNames[status], timelineIconSizeClassNames[size])"><slot name="icon" /></span>
        <span v-else :class="cn(timelineDotBaseClassName, timelineDotClassNames[status], timelineDotSizeClassNames[size])" />
      </span>
      <span v-if="!last" data-slot="timeline-connector" :class="timelineConnectorClassNames[orientation]" />
    </div>
    <div data-slot="timeline-body" :class="cn(timelineBodyClassName, !last && bodySpacingClassNames[orientation][size])">
      <div v-if="hasTitle() || hasTime()" data-slot="timeline-header" :class="cn(timelineHeaderClassNames[orientation], vertical && verticalHeaderSizeClassNames[size])">
        <span v-if="hasTitle()" data-slot="timeline-title" :class="cn(timelineTitleClassName, timelineTitleSizeClassNames[size])"><slot name="title">{{ title }}</slot></span>
        <template v-if="hasTime()">
          <time v-if="dateTime" data-slot="timeline-time" :datetime="dateTime" :class="cn(timelineTimeClassName, timelineTimeSizeClassNames[size])"><slot name="time">{{ time }}</slot></time>
          <span v-else data-slot="timeline-time" :class="cn(timelineTimeClassName, timelineTimeSizeClassNames[size])"><slot name="time">{{ time }}</slot></span>
        </template>
      </div>
      <!-- After the title and time, and there even when there is no title. -->
      <span v-if="status !== 'default'" data-slot="timeline-status" class="sr-only">{{ timeline.labels[status] }}</span>
      <p v-if="description || slots.description" data-slot="timeline-description" :class="cn('m-0', timelineDescriptionClassName, timelineDescriptionSizeClassNames[size])">
        <slot name="description">{{ description }}</slot>
      </p>
      <div v-if="slots.default" data-slot="timeline-content" :class="cn('min-w-0', timelineContentSizeClassNames[size])"><slot /></div>
    </div>
  </li>
</template>
