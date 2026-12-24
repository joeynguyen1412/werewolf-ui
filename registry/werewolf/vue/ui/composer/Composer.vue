<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from "vue"
import { IconArrowBackUp, IconPlayerStop, IconSend, IconX } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Reveal } from "@/registry/werewolf/vue/lib/reveal"
import { MarkSwap } from "@/registry/werewolf/vue/lib/mark-swap"
import { fieldControl, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import { Button } from "@/registry/werewolf/vue/ui/button"
import {
  composerActionsClassName,
  composerAttachmentsClassName,
  composerInputClassName,
  composerReplyAuthorClassName,
  composerReplyClassName,
  composerReplyTextClassName,
  composerRevealClassName,
  composerRootClassName,
  composerToolbarClassName,
  defaultComposerLabels,
  type ComposerProps,
} from "."

const {
  label,
  value,
  defaultValue = "",
  placeholder,
  // No boolean casting: an absent canSubmit means the text decides.
  canSubmit = undefined,
  pending = false,
  onStop,
  disabled = false,
  maxRows = 8,
  submitOnEnter = true,
  replyTo,
  onCancelReply,
  typingTimeout = 3000,
  name,
  autofocus,
  labels,
  class: className,
} = defineProps<ComposerProps>()
const emit = defineEmits<{
  /** The text, when the message is sent. An uncontrolled composer then clears itself. */
  submit: [value: string]
  /**
   * true when the reader starts typing and false once they stop: after typingTimeout without a key, when the text is
   * cleared or sent, when the field loses focus, and on unmount. Send it to the others in the conversation.
   */
  typingChange: [typing: boolean]
  /** The text as it changes, for v-model:value. */
  "update:value": [value: string]
}>()
const slots = defineSlots<{ actions?(): unknown; attachments?(): unknown }>()
const inner = ref(defaultValue)
// Once the app holds the value, the own copy lets go of it, so setting it back to undefined clears the control.
watch(
  () => value,
  (next) => {
    if (next !== undefined) inner.value = ""
  },
  { flush: "sync" },
)
const text = computed(() => value ?? inner.value)

const textarea = ref<HTMLTextAreaElement | null>(null)
const attachments = ref<HTMLElement | null>(null)
const replyId = useId()
const words = computed(() => ({ ...defaultComposerLabels, ...labels }))
const sendable = computed(() => !disabled && !pending && (canSubmit ?? text.value.trim().length > 0))
useAgentControl(() => fieldControl(() => textarea.value, { kind: "composer", extra: () => ({ canSend: sendable.value, ...(pending ? { pending: true } : {}) }) }))
const stoppable = computed(() => pending && onStop !== undefined && !disabled)
function cancelReply() {
  textarea.value?.focus()
  onCancelReply?.()
}
function onButtonClick(event: MouseEvent) {
  if (!stoppable.value) return
  // onStop can turn this into the submit button before the click ends; the press must not send.
  event.preventDefault()
  onStop?.()
}

// Typing is reported once when it starts and once when it stops, never on every key.
let typing = false
let typingTimer: ReturnType<typeof setTimeout> | undefined
function stopTyping() {
  clearTimeout(typingTimer)
  if (!typing) return
  typing = false
  emit("typingChange", false)
}
function keepTyping(next: string) {
  if (!next.trim()) return stopTyping()
  if (!typing) {
    typing = true
    emit("typingChange", true)
  }
  clearTimeout(typingTimer)
  typingTimer = setTimeout(stopTyping, typingTimeout)
}

function setText(next: string) {
  if (value === undefined) inner.value = next
  emit("update:value", next)
}

// Grows the field to its text, up to maxRows lines, then lets it scroll.
function fit() {
  const el = textarea.value
  if (!el) return
  const lineHeight = Number.parseFloat(getComputedStyle(el).lineHeight)
  el.style.height = "auto"
  if (!Number.isFinite(lineHeight)) return
  const max = lineHeight * maxRows
  el.style.height = `${Math.min(el.scrollHeight, max)}px`
  el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden"
}
watch([text, () => maxRows], fit, { flush: "post" })

// A new width rewraps the text, so the height is measured again.
let observer: ResizeObserver | undefined
onMounted(() => {
  fit()
  const el = textarea.value
  if (!el || typeof ResizeObserver === "undefined") return
  let width = el.clientWidth
  observer = new ResizeObserver(() => {
    if (el.clientWidth === width) return
    width = el.clientWidth
    fit()
  })
  observer.observe(el)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  stopTyping()
})

function send() {
  if (!sendable.value) return
  stopTyping()
  emit("submit", text.value)
  if (value === undefined) inner.value = ""
  textarea.value?.focus()
}

function onInput(event: Event) {
  const next = (event.target as HTMLTextAreaElement).value
  setText(next)
  keepTyping(next)
}

function onKeydown(event: KeyboardEvent) {
  // Enter that confirms an input method's composition (Vietnamese, Japanese, Chinese) never sends.
  if (!submitOnEnter || event.key !== "Enter" || event.shiftKey || event.isComposing || event.keyCode === 229) return
  event.preventDefault()
  send()
}

// The box is the visible field, so a press on its padding focuses the text. Tools keep their own presses.
function onPointerdown(event: PointerEvent) {
  const target = event.target as Element
  if (disabled || attachments.value?.contains(target) || target.closest("button, a, input, textarea, select")) return
  event.preventDefault()
  textarea.value?.focus()
}
</script>

<template>
  <form
    data-slot="composer"
    :data-disabled="disabled || undefined"
    :data-pending="pending || undefined"
    :class="cn(composerRootClassName, className)"
    @pointerdown="onPointerdown"
    @submit.prevent="send"
  >
    <Reveal :open="replyTo !== undefined" :class="composerRevealClassName">
      <div data-slot="composer-reply" :class="composerReplyClassName">
        <IconArrowBackUp :size="16" aria-hidden="true" class="shrink-0" />
        <span :id="replyId" class="flex min-w-0 flex-1 flex-col">
          <span data-slot="composer-reply-author" :class="composerReplyAuthorClassName"
            ><span class="sr-only">{{ `${words.replyingTo} ` }}</span>{{ replyTo?.author }}</span
          >
          <span data-slot="composer-reply-text" :class="composerReplyTextClassName">{{ replyTo?.text }}</span>
        </span>
        <Button v-if="onCancelReply" size="sm" variant="ghost" icon-only :aria-label="words.cancelReply" @click="cancelReply">
          <IconX :size="16" aria-hidden="true" />
        </Button>
      </div>
    </Reveal>
    <Reveal :open="Boolean(slots.attachments)" :class="composerRevealClassName">
      <div ref="attachments" data-slot="composer-attachments" :class="composerAttachmentsClassName"><slot name="attachments" /></div>
    </Reveal>
    <!-- The field says which message it answers. -->
    <textarea
      ref="textarea"
      data-slot="composer-input"
      :aria-label="label"
      :aria-describedby="replyTo ? replyId : undefined"
      :name="name"
      rows="1"
      :value="text"
      :placeholder="placeholder"
      :disabled="disabled"
      :autofocus="autofocus"
      :enterkeyhint="submitOnEnter ? 'send' : 'enter'"
      :class="composerInputClassName"
      @input="onInput"
      @blur="stopTyping"
      @keydown="onKeydown"
    />
    <div data-slot="composer-toolbar" :class="composerToolbarClassName">
      <div data-slot="composer-actions" :class="composerActionsClassName"><slot name="actions" /></div>
      <!-- One button for both, so focus stays on it. aria-disabled, not disabled: it keeps its place in the tab order
           while there is nothing to send. -->
      <Button
        :type="stoppable ? 'button' : 'submit'"
        size="sm"
        :variant="stoppable ? 'secondary' : 'solid'"
        icon-only
        :aria-label="stoppable ? words.stop : words.send"
        :aria-disabled="(!stoppable && !sendable) || undefined"
        :disabled="disabled"
        @click="onButtonClick"
      >
        <MarkSwap :mark="stoppable ? 'stop' : 'send'">
          <IconPlayerStop v-if="stoppable" :size="16" aria-hidden="true" />
          <IconSend v-else :size="16" aria-hidden="true" />
        </MarkSwap>
      </Button>
    </div>
  </form>
</template>
