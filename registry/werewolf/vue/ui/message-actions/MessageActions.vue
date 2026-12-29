<script setup lang="ts">
import { computed, onMounted, onUpdated, ref } from "vue"
import { IconArrowBackUp, IconArrowForwardUp, IconCheckbox, IconMoodSmile, IconPin, IconPinFilled, IconPlus } from "@tabler/icons-vue"

import { EMOJI_CATEGORIES, QUICK_REACTIONS } from "@/registry/werewolf/lib/emoji-data"
import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/vue/ui/button"
import { EmojiPicker } from "@/registry/werewolf/vue/ui/emoji-picker"
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/werewolf/vue/ui/popover"
import { Tooltip, TooltipGroup } from "@/registry/werewolf/vue/ui/tooltip"
import {
  defaultMessageActionsLabels,
  messageActionsPopoverClassName,
  messageActionsQuickClassName,
  messageActionsReactionClassName,
  messageActionsRootClassName,
  type MessageActionsProps,
} from "."

defineOptions({ inheritAttrs: false })
const {
  onReact,
  quickReactions = QUICK_REACTIONS,
  frequentEmoji,
  onReply,
  onForward,
  pinned = false,
  onPinnedChange,
  onSelect,
  labels,
  class: className,
} = defineProps<MessageActionsProps>()
defineSlots<{ default?(): unknown }>()

const NAMES = new Map(EMOJI_CATEGORIES.flatMap((category) => category.emojis.map((emoji) => [emoji.emoji, emoji.name] as const)))
const words = computed(() => ({ ...defaultMessageActionsLabels, ...labels }))
const root = ref<HTMLElement | null>(null)
const open = ref(false)
const expanded = ref(false)

const buttons = () => [...(root.value?.querySelectorAll<HTMLButtonElement>("button") ?? [])].filter((button) => !button.disabled)

// One tab stop: the button that last had focus, the first one at the start or once that one is gone.
let current: HTMLButtonElement | null = null
function rove(next: HTMLButtonElement | undefined) {
  current = next ?? null
  for (const button of buttons()) button.tabIndex = button === next ? 0 : -1
}
function refresh() {
  const all = buttons()
  rove(current && all.includes(current) ? current : all[0])
}
onMounted(refresh)
onUpdated(refresh)

function onOpenChange(next: boolean | undefined) {
  open.value = next === true
  if (!next) expanded.value = false
}
function react(emoji: string) {
  onReact?.(emoji)
  open.value = false
  expanded.value = false
}

function onFocusin(event: FocusEvent) {
  if (event.target instanceof HTMLButtonElement && root.value?.contains(event.target)) rove(event.target)
}
function onKeydown(event: KeyboardEvent) {
  const all = buttons()
  const index = all.indexOf(event.target as HTMLButtonElement)
  if (index < 0) return
  const el = event.currentTarget as Element
  const rtl = (getComputedStyle(el).direction || el.closest('[dir="ltr"],[dir="rtl"]')?.getAttribute("dir")) === "rtl"
  const step = ({ ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 } as Record<string, number>)[event.key]
  const next = step !== undefined ? (index + step + all.length) % all.length : event.key === "Home" ? 0 : event.key === "End" ? all.length - 1 : -1
  if (next < 0) return
  event.preventDefault()
  all[next].focus()
}
</script>

<template>
  <TooltipGroup>
    <div
      ref="root"
      data-slot="message-actions"
      v-bind="$attrs"
      role="toolbar"
      :aria-label="words.toolbar"
      :class="cn(messageActionsRootClassName, className)"
      @focusin="onFocusin"
      @keydown="onKeydown"
    >
      <Popover v-if="onReact" :open="open" @update:open="onOpenChange">
        <Tooltip :content="words.react">
          <PopoverTrigger as-child>
            <Button size="sm" variant="ghost" icon-only :aria-label="words.react"><IconMoodSmile :size="16" aria-hidden="true" /></Button>
          </PopoverTrigger>
        </Tooltip>
        <PopoverContent data-slot="message-actions-popover" side="top" align="center" :class="messageActionsPopoverClassName">
          <EmojiPicker v-if="expanded" autofocus :frequent="frequentEmoji ?? quickReactions" :labels="labels?.emojiPicker" @emoji-select="react" />
          <div v-else data-slot="message-actions-quick" role="group" :aria-label="words.quickReactions" :class="messageActionsQuickClassName">
            <button
              v-for="emoji in quickReactions"
              :key="emoji"
              type="button"
              data-slot="message-actions-reaction"
              :aria-label="NAMES.get(emoji) ?? emoji"
              :class="messageActionsReactionClassName"
              @click="react(emoji)"
            >
              {{ emoji }}
            </button>
            <Button size="sm" variant="ghost" icon-only :aria-label="words.moreReactions" @click="expanded = true"><IconPlus :size="16" aria-hidden="true" /></Button>
          </div>
        </PopoverContent>
      </Popover>
      <Tooltip v-if="onReply" :content="words.reply">
        <Button size="sm" variant="ghost" icon-only :aria-label="words.reply" @click="onReply"><IconArrowBackUp :size="16" aria-hidden="true" /></Button>
      </Tooltip>
      <Tooltip v-if="onForward" :content="words.forward">
        <Button size="sm" variant="ghost" icon-only :aria-label="words.forward" @click="onForward"><IconArrowForwardUp :size="16" aria-hidden="true" /></Button>
      </Tooltip>
      <Tooltip v-if="onPinnedChange" :content="words.pin">
        <Button size="sm" variant="ghost" icon-only :aria-label="words.pin" :aria-pressed="pinned" @click="onPinnedChange(!pinned)">
          <!-- Both pins stay mounted in one cell and cross-fade, so the mark changes in place (DESIGN.md 11). -->
          <span aria-hidden="true" class="grid *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard">
            <IconPin :size="16" :class="cn(pinned && 'opacity-0')" />
            <IconPinFilled :size="16" :class="cn(!pinned && 'opacity-0')" />
          </span>
        </Button>
      </Tooltip>
      <Tooltip v-if="onSelect" :content="words.select">
        <Button size="sm" variant="ghost" icon-only :aria-label="words.select" @click="onSelect"><IconCheckbox :size="16" aria-hidden="true" /></Button>
      </Tooltip>
      <slot />
    </div>
  </TooltipGroup>
</template>
