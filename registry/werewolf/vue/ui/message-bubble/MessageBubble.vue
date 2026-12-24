<script setup lang="ts">
import { computed, h, inject, onBeforeUnmount, onMounted, ref, useId, watch, type FunctionalComponent } from "vue"
import { IconAlertCircle, IconArrowForwardUp, IconCheck, IconChecks, IconClock, IconPin } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { MarkSwap } from "@/registry/werewolf/vue/lib/mark-swap"
import { useInitial } from "@/registry/werewolf/vue/lib/presence"
import { Checkbox } from "@/registry/werewolf/vue/ui/checkbox"
import {
  MESSAGE_BUBBLE_OWN_PRESS,
  defaultMessageBubbleLabels,
  messageBubbleActionsClassName,
  messageBubbleAuthorClassName,
  messageBubbleAvatarClassName,
  messageBubbleBodyClassName,
  messageBubbleBubbleClassName,
  messageBubbleContentVariants,
  messageBubbleFailedClassName,
  messageBubbleFooterClassName,
  messageBubbleForwardedClassName,
  messageBubblePinnedClassName,
  messageBubbleReactionButtonClassName,
  messageBubbleReactionClassName,
  messageBubbleReactionsClassName,
  messageBubbleReplyAuthorClassName,
  messageBubbleReplyButtonClassName,
  messageBubbleReplyClassName,
  messageBubbleReplyTextClassName,
  messageBubbleRetryClassName,
  messageBubbleRootClassName,
  messageBubbleSelectClassName,
  messageBubbleStatusClassName,
  messageBubbleToolbarClassName,
  messageArrivalsKey,
  messageSelectionKey,
  type MessageBubbleProps,
} from "."

const {
  value,
  side = "start",
  variant = "default",
  author,
  time,
  dateTime,
  status,
  onRetry,
  edited = false,
  pinned = false,
  forwarded = false,
  replyTo,
  reactions,
  onReactionToggle,
  grouped = false,
  labels,
  class: className,
} = defineProps<MessageBubbleProps>()
const slots = defineSlots<{
  default?(): unknown
  author?(): unknown
  avatar?(): unknown
  time?(): unknown
  toolbar?(): unknown
  actions?(): unknown
}>()

const words = computed(() => ({ ...defaultMessageBubbleLabels, ...labels }))
const contentId = useId()
const root = ref<HTMLElement | null>(null)
const arrivals = inject(messageArrivalsKey, null)
const initial = arrivals !== null && !arrivals.opened
let forget: (() => void) | undefined
onMounted(() => {
  if (root.value) forget = arrivals?.add(root.value)
})
onBeforeUnmount(() => forget?.())
const selection = inject(
  messageSelectionKey,
  computed(() => null),
)
const selecting = computed(() => Boolean(selection.value?.selectionMode && value !== undefined))
const selected = computed(() => selecting.value && selection.value!.isSelected(value!))
const active = ref(false)

// A tap outside the message closes the toolbar a tap opened.
const close = (event: PointerEvent) => {
  if (!root.value?.contains(event.target as Node)) active.value = false
}
watch(active, (on) => {
  if (on) document.addEventListener("pointerdown", close)
  else document.removeEventListener("pointerdown", close)
})
onBeforeUnmount(() => {
  if (typeof document !== "undefined") document.removeEventListener("pointerdown", close)
})

function onRootClick(event: MouseEvent) {
  if (selecting.value && !event.defaultPrevented && !(event.target as Element).closest(MESSAGE_BUBBLE_OWN_PRESS))
    selection.value!.toggle(value!, event.shiftKey)
}
function onRootPointerUp(event: PointerEvent) {
  // No hover on a touch screen: a tap on the message shows its toolbar, a second tap hides it.
  if (slots.toolbar && !selecting.value && event.pointerType === "touch" && !(event.target as Element).closest(MESSAGE_BUBBLE_OWN_PRESS))
    active.value = !active.value
}
function onSelectClick(event: MouseEvent) {
  // The list decides, so a Shift press can pick a range.
  event.preventDefault()
  selection.value!.toggle(value!, event.shiftKey)
}

const STATUS_ICONS = { sending: IconClock, sent: IconCheck, delivered: IconChecks, read: IconChecks, failed: IconAlertCircle } as const
const failedInitially = useInitial(() => status === "failed")
const statusIcon = computed(() => (status ? STATUS_ICONS[status] : undefined))
// Functions, read on every render: a computed can't see a slot that comes or goes.
const hasTime = () => time !== undefined || Boolean(slots.time)
const hasFooter = () => hasTime() || status !== undefined || Boolean(slots.actions) || edited || pinned
const hasAuthor = () => author !== undefined || Boolean(slots.author)

// The quote is a button only when it scrolls somewhere. A plain tag through h(), so a globally registered Button
// component never stands in for it.
const Reply: FunctionalComponent = (_, { slots: inner }) =>
  h(
    replyTo?.onClick ? "button" : "div",
    {
      "data-slot": "message-bubble-reply",
      type: replyTo?.onClick ? "button" : undefined,
      onClick: replyTo?.onClick,
      class: cn(messageBubbleReplyClassName, replyTo?.onClick && messageBubbleReplyButtonClassName),
    },
    inner.default?.(),
  )
</script>

<template>
  <div
    ref="root"
    data-slot="message-bubble"
    :data-initial="initial || undefined"
    :data-value="value"
    :data-side="side"
    :data-variant="variant"
    :data-grouped="grouped || undefined"
    :data-selectable="selecting || undefined"
    :data-selected="selected || undefined"
    :data-active="active || undefined"
    :class="cn(messageBubbleRootClassName, className)"
    @click="onRootClick"
    @pointerup="onRootPointerUp"
  >
    <div v-if="selecting" data-slot="message-bubble-select" :class="messageBubbleSelectClassName">
      <Checkbox :checked="selected" :aria-label="words.select" :aria-describedby="contentId" @update:checked="() => {}" @click="onSelectClick" />
    </div>
    <div v-if="slots.avatar" data-slot="message-bubble-avatar" :class="messageBubbleAvatarClassName">
      <slot v-if="!grouped" name="avatar" />
    </div>
    <div data-slot="message-bubble-body" :class="messageBubbleBodyClassName">
      <template v-if="hasAuthor()">
        <span v-if="grouped" class="sr-only"><slot name="author">{{ author }}</slot></span>
        <div v-else data-slot="message-bubble-author" :class="messageBubbleAuthorClassName"><slot name="author">{{ author }}</slot></div>
      </template>
      <div v-if="forwarded" data-slot="message-bubble-forwarded" :class="messageBubbleForwardedClassName">
        <IconArrowForwardUp :size="12" aria-hidden="true" />{{ words.forwarded }}
      </div>
      <Reply v-if="replyTo">
        <span data-slot="message-bubble-reply-author" :class="messageBubbleReplyAuthorClassName"
          ><span class="sr-only">{{ `${words.replyTo} ` }}</span>{{ replyTo.author }}</span
        >
        <span data-slot="message-bubble-reply-text" :class="messageBubbleReplyTextClassName">{{ replyTo.text }}</span>
      </Reply>
      <div data-slot="message-bubble-bubble" :class="messageBubbleBubbleClassName">
        <div :id="contentId" data-slot="message-bubble-content" :class="messageBubbleContentVariants({ variant })"><slot /></div>
        <div v-if="slots.toolbar && !selecting" data-slot="message-bubble-toolbar" :class="messageBubbleToolbarClassName">
          <slot name="toolbar" />
        </div>
      </div>
      <div v-if="reactions && reactions.length > 0" data-slot="message-bubble-reactions" :class="messageBubbleReactionsClassName">
        <template v-for="reaction in reactions" :key="reaction.emoji">
          <button
            v-if="onReactionToggle && !selecting"
            type="button"
            data-slot="message-bubble-reaction"
            :aria-pressed="Boolean(reaction.reacted)"
            :aria-label="words.reaction(reaction.emoji, reaction.count)"
            :class="cn(messageBubbleReactionClassName, messageBubbleReactionButtonClassName)"
            @click="onReactionToggle(reaction.emoji)"
          >
            <span aria-hidden="true">{{ reaction.emoji }}</span>
            <span aria-hidden="true">{{ reaction.count }}</span>
          </button>
          <span v-else data-slot="message-bubble-reaction" :data-reacted="reaction.reacted || undefined" :class="messageBubbleReactionClassName">
            <span class="sr-only">{{ words.reaction(reaction.emoji, reaction.count) }}</span>
            <span aria-hidden="true">{{ reaction.emoji }}</span>
            <span aria-hidden="true">{{ reaction.count }}</span>
          </span>
        </template>
      </div>
      <div v-if="hasFooter()" data-slot="message-bubble-footer" :class="messageBubbleFooterClassName">
        <time v-if="hasTime()" :datetime="dateTime"><slot name="time">{{ time }}</slot></time>
        <span v-if="edited" data-slot="message-bubble-edited">{{ words.edited }}</span>
        <span v-if="pinned" data-slot="message-bubble-pinned" :class="messageBubblePinnedClassName">
          <IconPin :size="12" aria-hidden="true" />
          <span class="sr-only">{{ words.pinned }}</span>
        </span>
        <span v-if="status && statusIcon" data-slot="message-bubble-status" :data-status="status" :class="messageBubbleStatusClassName">
          <!-- Delivered and read share their icon, so only its color changes. -->
          <MarkSwap :mark="status === 'read' ? 'delivered' : status"><component :is="statusIcon" :size="12" aria-hidden="true" /></MarkSwap>
          <span v-if="status === 'failed'" key="shown" :data-initial="failedInitially || undefined" :class="messageBubbleFailedClassName">{{ words[status] }}</span>
          <span v-else key="hidden" class="sr-only">{{ words[status] }}</span>
        </span>
        <button v-if="status === 'failed' && onRetry" type="button" data-slot="message-bubble-retry" :class="messageBubbleRetryClassName" @click="onRetry">
          {{ words.retry }}
        </button>
        <span v-if="slots.actions" data-slot="message-bubble-actions" :class="messageBubbleActionsClassName"><slot name="actions" /></span>
      </div>
    </div>
  </div>
</template>
