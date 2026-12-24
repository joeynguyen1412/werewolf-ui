<script setup lang="ts">
import { Comment, Fragment, Text, computed, getCurrentInstance, h, nextTick, onBeforeUnmount, onMounted, onUpdated, provide, ref, watch, type FunctionalComponent, type VNode } from "vue"
import { IconArrowDown } from "@tabler/icons-vue"

import { createArrivals } from "@/registry/werewolf/lib/arrivals"
import { cn } from "@/registry/werewolf/lib/utils"
import { useInitial } from "@/registry/werewolf/vue/lib/presence"
import { AvatarStack } from "@/registry/werewolf/vue/ui/avatar-stack"
import { Button } from "@/registry/werewolf/vue/ui/button"
import { messageArrivalsKey, messageSelectionKey } from "@/registry/werewolf/vue/ui/message-bubble"
import {
  MESSAGE_LIST_AT_END,
  defaultMessageListLabels,
  messageListContentClassName,
  messageListDotClassName,
  messageListDotDelays,
  messageListJumpClassName,
  messageListRootClassName,
  messageListTypingBubbleClassName,
  messageListTypingClassName,
  messageListTypingMainClassName,
  messageListTypingTextClassName,
  messageListViewportClassName,
  type MessageListProps,
  type MessageListTypingUser,
} from "."

const {
  label,
  typing: typingProp = false,
  typingUsers,
  typingLabel,
  typingVariant = "default",
  stickToBottom = true,
  defaultSelected,
  labels,
  class: className,
} = defineProps<MessageListProps>()
const slots = defineSlots<{
  default?(): unknown
  "typing-avatar"?(): unknown
  "typing-user-avatar"?(props: { user: MessageListTypingUser; index: number }): VNode[]
}>()
const instance = getCurrentInstance()
const kebabSelectionMode = `selection${String.fromCharCode(45)}mode`
const updatePrefix = `onUpdate${String.fromCharCode(58)}`
const hasSelectionModeListener = () => {
  const raw = instance?.vnode.props
  return raw != null && (`${updatePrefix}selectionMode` in raw || `${updatePrefix}${kebabSelectionMode}` in raw)
}
const isSelectionModeControlled = () => {
  const raw = instance?.vnode.props
  return raw != null && ("selectionMode" in raw || kebabSelectionMode in raw)
}
const isSelectedControlled = () => {
  const raw = instance?.vnode.props
  return raw != null && "selected" in raw
}
/** Shows a checkbox on every MessageBubble with a value; a press on a message picks it, Shift picks a range. */
const selectionModeModel = defineModel<boolean>("selectionMode", { default: false })
const innerSelectionMode = ref(false)
const selectionMode = computed(() => (isSelectionModeControlled() ? selectionModeModel.value : innerSelectionMode.value))
function setSelectionMode(next: boolean) {
  if (!isSelectionModeControlled()) innerSelectionMode.value = next
  selectionModeModel.value = next
}
const innerSelected = ref<string[]>([...(defaultSelected ?? [])])
/** Values of the picked messages, with v-model:selected. */
const selectedModel = defineModel<string[] | undefined>("selected", { default: undefined })
const picked = computed(() => (isSelectedControlled() ? (selectedModel.value ?? []) : innerSelected.value))

const viewport = ref<HTMLElement | null>(null)
const content = ref<HTMLElement | null>(null)
// Updated on every change, because it must hold the position from before the new content came in.
let atEnd = true
// True while a jump scrolls smoothly down, so the scroll events on the way do not bring the button back.
let jumping = false
const away = ref(false)
const words = computed(() => ({ ...defaultMessageListLabels, ...labels }))
const typingNames = computed(() => (typingUsers ?? []).map((user) => user.name))
const typing = computed(() => typingProp || typingNames.value.length > 0)
const typingInitial = useInitial(() => typing.value)
const arrivals = createArrivals()
provide(messageArrivalsKey, arrivals)
const typingWords = computed(() => typingLabel ?? words.value.typing(typingNames.value))

function flatten(nodes: VNode[]): VNode[] {
  return nodes.flatMap((node) =>
    node.type === Fragment
      ? flatten(node.children as VNode[])
      : node.type === Comment || (node.type === Text && String(node.children).trim() === "")
        ? []
        : [node],
  )
}
// One person lines up with their messages in the avatar column; two or more overlap, three at most and "+N".
const typingAvatars = () =>
  (typingUsers ?? []).flatMap((user, index) => flatten(slots["typing-user-avatar"]?.({ user, index }) ?? []))
const hasTypingAvatar = () =>
  Boolean(slots["typing-avatar"] && flatten((slots["typing-avatar"]() as VNode[]) ?? []).length > 0) || typingAvatars().length > 0
// It takes its nodes as props, so it draws again when the people typing change.
const TypingAvatar: FunctionalComponent<{ custom?: unknown; avatars: VNode[] }> = ({ custom, avatars }) =>
  (custom as VNode[] | undefined) ?? (avatars.length > 1 ? h(AvatarStack, { max: 3 }, () => avatars) : avatars[0])
TypingAvatar.props = ["custom", "avatars"]

// The last message toggled, where a Shift range starts.
let anchor: string | null = null
// Messages in the order they are shown, read from the page so the list needs no registry of its children.
const order = () =>
  [...(content.value?.querySelectorAll<HTMLElement>('[data-slot="message-bubble"]') ?? [])]
    .map((element) => element.dataset.value)
    .filter((value): value is string => value !== undefined)

provide(
  messageSelectionKey,
  computed(() => {
    const set = new Set(picked.value)
    return {
      selectionMode: selectionMode.value,
      isSelected: (value: string) => set.has(value),
      toggle: (value: string, range: boolean) => {
        const values = order()
        const next = new Set(set)
        const on = !set.has(value)
        const from = range && anchor !== null ? values.indexOf(anchor) : -1
        const to = values.indexOf(value)
        if (from >= 0 && to >= 0) {
          for (const item of values.slice(Math.min(from, to), Math.max(from, to) + 1)) {
            if (on) next.add(item)
            else next.delete(item)
          }
        } else if (on) next.add(value)
        else next.delete(value)
        anchor = value
        const ordered = values.filter((item) => next.has(item))
        if (!isSelectedControlled()) innerSelected.value = ordered
        selectedModel.value = ordered
      },
    }
  }),
)

function toEnd(behavior: ScrollBehavior) {
  const el = viewport.value
  if (!el) return
  if (typeof el.scrollTo === "function") el.scrollTo({ top: el.scrollHeight, behavior })
  else el.scrollTop = el.scrollHeight
}
// The arrivals settle first, because following reads the layout.
const follow = () => {
  arrivals.settle()
  if (stickToBottom && atEnd && !jumping) toEnd("instant")
}

// A conversation opens at its newest message.
let observer: ResizeObserver | undefined
let jumpTimer: ReturnType<typeof setTimeout> | undefined
onMounted(() => {
  arrivals.settle()
  toEnd("instant")
  // Content that grows on its own (a reply that streams in, an image that loads) is followed the same way.
  if (content.value && typeof ResizeObserver !== "undefined") {
    observer = new ResizeObserver(follow)
    observer.observe(content.value)
  }
})
onBeforeUnmount(() => {
  observer?.disconnect()
  clearTimeout(jumpTimer)
})
// New messages, a new typing indicator: follow them if the reader was at the end before they came in. The jump
// button's own state does not render the content, so it never cuts a smooth jump short.
onUpdated(follow)
watch(typing, () => nextTick(follow))

function onScroll(event: Event) {
  const el = event.currentTarget as HTMLElement
  const end = el.scrollHeight - el.scrollTop - el.clientHeight <= MESSAGE_LIST_AT_END
  if (jumping) {
    if (!end) return
    jumping = false
  }
  atEnd = end
  away.value = !end
}

// The reader takes over: a jump on its way stops counting.
const stopJump = () => {
  jumping = false
}

function onKeydown(event: KeyboardEvent) {
  stopJump()
  if (selectionMode.value && event.key === "Escape" && (!isSelectionModeControlled() || hasSelectionModeListener())) {
    event.preventDefault()
    setSelectionMode(false)
  }
}

function jump() {
  atEnd = true
  jumping = true
  // A jump that never reaches the end (the content shrank) stops counting after a second.
  clearTimeout(jumpTimer)
  jumpTimer = setTimeout(stopJump, 1000)
  away.value = false
  // auto takes the viewport's own scroll-behavior: smooth, or instant under reduced motion.
  toEnd("auto")
  viewport.value?.focus({ preventScroll: true })
}
</script>

<template>
  <div data-slot="message-list" :class="cn(messageListRootClassName, className)">
    <!-- A scrolling region takes focus, so the keyboard can scroll it. -->
    <div
      ref="viewport"
      data-slot="message-list-viewport"
      role="log"
      :aria-label="label"
      tabindex="0"
      :class="messageListViewportClassName"
      @scroll="onScroll"
      @wheel.passive="stopJump"
      @touchstart.passive="stopJump"
      @keydown="onKeydown"
    >
      <div ref="content" data-slot="message-list-content" :class="messageListContentClassName">
        <slot />
        <!-- Drawn only: the words go to the status region below, outside the log, so they are read once. -->
        <div v-if="typing" data-slot="message-list-typing" :data-initial="typingInitial || undefined" aria-hidden="true" :class="messageListTypingClassName">
          <div v-if="hasTypingAvatar()" data-slot="message-list-typing-avatar" class="flex min-w-8 shrink-0 justify-center"><TypingAvatar :custom="slots['typing-avatar']?.()" :avatars="typingAvatars()" /></div>
          <div :class="messageListTypingMainClassName">
            <div data-slot="message-list-typing-bubble" :data-variant="typingVariant" :class="messageListTypingBubbleClassName">
              <span v-for="(delay, index) in messageListDotDelays" :key="index" data-slot="message-list-dot" :class="cn(messageListDotClassName, delay)" />
            </div>
            <span v-if="typingNames.length > 0" data-slot="message-list-typing-text" :class="messageListTypingTextClassName">{{ typingWords }}</span>
          </div>
        </div>
      </div>
    </div>
    <div data-slot="message-list-status" role="status" class="sr-only">{{ typing ? typingWords : "" }}</div>
    <div data-slot="message-list-selection-status" role="status" class="sr-only">{{ selectionMode ? words.selected(picked.length) : "" }}</div>
    <!-- Hidden: out of the tab order and the accessibility tree, and the pointer passes through. -->
    <div data-slot="message-list-jump" :data-hidden="!away || undefined" :aria-hidden="!away || undefined" :class="messageListJumpClassName">
      <Button size="sm" variant="secondary" icon-only :aria-label="words.jumpToLatest" :tabindex="away ? undefined : -1" @click="jump">
        <IconArrowDown :size="16" aria-hidden="true" />
      </Button>
    </div>
  </div>
</template>
