<script lang="ts">
  import { setContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import {
    conversationListKey,
    conversationListListClassName,
    conversationListRootClassName,
    defaultConversationListUnread,
    type ConversationListContext,
    type ConversationListProps,
  } from "."

  let { label, labels, class: className, children, ...rest }: ConversationListProps = $props()
  setContext<ConversationListContext>(conversationListKey, {
    get unread() {
      return labels?.unread ?? defaultConversationListUnread
    },
    get typing() {
      return labels?.typing ?? "Typing"
    },
  })
</script>

<nav data-slot="conversation-list" aria-label={label} class={cn(conversationListRootClassName, className)} {...rest}>
  <!-- Each ConversationListItem wraps itself in its list item. -->
  <ul data-slot="conversation-list-list" class={conversationListListClassName}>{@render children?.()}</ul>
</nav>
