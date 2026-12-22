<script lang="ts">
  import { getContext, type Snippet } from "svelte"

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
    type ConversationListContext,
    type ConversationListItemProps,
  } from "."

  let { title, preview, time, dateTime, avatar, unread, typing = false, active = false, href, class: className, ...rest }: ConversationListItemProps = $props()
  const list = getContext<ConversationListContext | undefined>(conversationListKey)
  const words = $derived(list ?? { unread: defaultConversationListUnread, typing: "Typing" })
  const count = $derived(typeof unread === "number" && unread > 0 ? unread : undefined)
  const isUnread = $derived(count !== undefined || unread === true)
</script>

{#snippet text(value: string | Snippet | undefined)}
  {#if typeof value === "function"}{@render value()}{:else}{value}{/if}
{/snippet}

{#snippet row()}
  <svelte:element
    this={href !== undefined ? "a" : "button"}
    data-slot="conversation-list-item"
    data-current={active || undefined}
    data-unread={isUnread || undefined}
    data-typing={typing !== false || undefined}
    aria-current={active ? "page" : undefined}
    {href}
    type={href === undefined ? "button" : undefined}
    class={cn(conversationListItemClassName, className)}
    {...rest}
  >
    {#if avatar}<span data-slot="conversation-list-avatar" class={conversationListAvatarClassName}>{@render avatar()}</span>{/if}
    <span class={conversationListMainClassName}>
      <span class={conversationListRowClassName}>
        <span data-slot="conversation-list-title" class={conversationListTitleClassName}>{@render text(title)}</span>
        {#if time !== undefined}
          <time data-slot="conversation-list-time" datetime={dateTime} class={conversationListTimeClassName}>{@render text(time)}</time>
        {/if}
      </span>
      {#if preview !== undefined || isUnread || typing !== false}
        <span class={conversationListRowClassName}>
          {#if typing !== false}
            <span data-slot="conversation-list-typing" class={conversationListTypingClassName}>
              <span aria-hidden="true" class="flex items-center gap-2xs">
                {#each conversationListTypingDotDelays as delay, index (index)}
                  <span class={cn(conversationListTypingDotClassName, delay)}></span>
                {/each}
              </span>
              <span class="truncate">{typeof typing === "string" ? typing : words.typing}</span>
            </span>
          {:else}
            <span data-slot="conversation-list-preview" class={conversationListPreviewClassName}>{@render text(preview)}</span>
          {/if}
          {#if isUnread}
            <span data-slot="conversation-list-unread" aria-hidden="true" class={count !== undefined ? conversationListUnreadClassName : conversationListDotClassName}
              >{#if count !== undefined}{count > 99 ? "99+" : count}{/if}</span
            >
            <span class="sr-only">, {words.unread(count)}</span>
          {/if}
        </span>
      {/if}
    </span>
  </svelte:element>
{/snippet}

<!-- Inside a ConversationList each row sits in its own list item. -->
{#if list}<li class="flex">{@render row()}</li>{:else}{@render row()}{/if}
