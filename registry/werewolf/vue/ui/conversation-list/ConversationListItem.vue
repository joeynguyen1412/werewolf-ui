<script setup lang="ts">
import { computed, h, inject, type FunctionalComponent } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  conversationListAvatarClassName,
  conversationListDotClassName,
  conversationListItemClassName,
  conversationListKey,
  conversationListMainClassName,
  conversationListPreviewClassName,
  conversationListRowClassName,
  conversationListTimeClassName,
  conversationListTitleClassName,
  conversationListTypingClassName,
  conversationListTypingDotClassName,
  conversationListTypingDotDelays,
  conversationListUnreadClassName,
  defaultConversationListUnread,
  type ConversationListItemProps,
} from "."

const { title, preview, time, dateTime, unread, typing = false, active = false, href, class: className } = defineProps<ConversationListItemProps>()
const slots = defineSlots<{ title?(): unknown; preview?(): unknown; time?(): unknown; avatar?(): unknown }>()
const words = inject(
  conversationListKey,
  computed(() => ({ unread: defaultConversationListUnread, typing: "Typing" })),
)
const count = computed(() => (typeof unread === "number" && unread > 0 ? unread : undefined))
const isUnread = computed(() => count.value !== undefined || unread === true)
// Functions, read on every render: a computed can't see a slot that comes or goes.
const hasTime = () => time !== undefined || Boolean(slots.time)
const hasPreview = () => preview !== undefined || Boolean(slots.preview)
// A plain tag through h(), so a globally registered Button component never stands in for the button.
const Root: FunctionalComponent = (_, { slots: inner, attrs }) =>
  h(href !== undefined ? "a" : "button", { ...attrs, href, type: href === undefined ? "button" : undefined }, inner.default?.())
Root.inheritAttrs = false
</script>

<template>
  <Root
    data-slot="conversation-list-item"
    :data-current="active || undefined"
    :data-unread="isUnread || undefined"
    :data-typing="typing !== false || undefined"
    :aria-current="active ? 'page' : undefined"
    :class="cn(conversationListItemClassName, className)"
  >
    <span v-if="slots.avatar" data-slot="conversation-list-avatar" :class="conversationListAvatarClassName"><slot name="avatar" /></span>
    <span :class="conversationListMainClassName">
      <span :class="conversationListRowClassName">
        <span data-slot="conversation-list-title" :class="conversationListTitleClassName"><slot name="title">{{ title }}</slot></span>
        <time v-if="hasTime()" data-slot="conversation-list-time" :datetime="dateTime" :class="conversationListTimeClassName"><slot name="time">{{ time }}</slot></time>
      </span>
      <span v-if="hasPreview() || isUnread || typing !== false" :class="conversationListRowClassName">
        <span v-if="typing !== false" data-slot="conversation-list-typing" :class="conversationListTypingClassName">
          <span aria-hidden="true" class="flex items-center gap-2xs">
            <span v-for="(delay, index) in conversationListTypingDotDelays" :key="index" :class="cn(conversationListTypingDotClassName, delay)" />
          </span>
          <span class="truncate">{{ typeof typing === "string" ? typing : words.typing }}</span>
        </span>
        <span v-else data-slot="conversation-list-preview" :class="conversationListPreviewClassName"><slot name="preview">{{ preview }}</slot></span>
        <template v-if="isUnread">
          <span
            data-slot="conversation-list-unread"
            aria-hidden="true"
            :class="count !== undefined ? conversationListUnreadClassName : conversationListDotClassName"
          ><template v-if="count !== undefined">{{ count > 99 ? "99+" : count }}</template></span>
          <span class="sr-only">, {{ words.unread(count) }}</span>
        </template>
      </span>
    </span>
  </Root>
</template>
