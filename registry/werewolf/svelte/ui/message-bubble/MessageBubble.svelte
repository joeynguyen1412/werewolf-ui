<script lang="ts">
  import { getContext, onMount, type Snippet } from "svelte"
  import IconAlertCircle from "@tabler/icons-svelte-runes/icons/alert-circle"
  import IconArrowForwardUp from "@tabler/icons-svelte-runes/icons/arrow-forward-up"
  import IconCheck from "@tabler/icons-svelte-runes/icons/check"
  import IconChecks from "@tabler/icons-svelte-runes/icons/checks"
  import IconClock from "@tabler/icons-svelte-runes/icons/clock"
  import IconPin from "@tabler/icons-svelte-runes/icons/pin"

  import { cn } from "@/registry/werewolf/lib/utils"
  import MarkSwap from "@/registry/werewolf/svelte/lib/mark-swap.svelte"
  import { useInitial } from "@/registry/werewolf/svelte/lib/presence.svelte"
  import { Checkbox } from "@/registry/werewolf/svelte/ui/checkbox"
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
    type MessageArrivals,
    type MessageBubbleProps,
    type MessageSelection,
    type MessageStatus,
  } from "."

  let {
    value,
    side = "start",
    variant = "default",
    author,
    avatar,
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
    toolbar,
    actions,
    grouped = false,
    labels,
    class: className,
    children,
    onclick,
    onpointerup,
    ...rest
  }: MessageBubbleProps = $props()

  const STATUS_ICONS = { sending: IconClock, sent: IconCheck, delivered: IconChecks, read: IconChecks, failed: IconAlertCircle } as const

  const words = $derived({ ...defaultMessageBubbleLabels, ...labels })
  const uid = $props.id()
  const contentId = `${uid}-content`
  let root: HTMLDivElement | null = $state(null)
  const arrivals = getContext<MessageArrivals | undefined>(messageArrivalsKey) ?? null
  const initial = arrivals !== null && !arrivals.opened
  onMount(() => (root ? arrivals?.add(root) : undefined))
  const selection = getContext<MessageSelection | undefined>(messageSelectionKey) ?? null
  const selecting = $derived(Boolean(selection?.selectionMode && value !== undefined))
  const selected = $derived(selecting && selection!.isSelected(value!))
  let active = $state(false)

  // A tap outside the message closes the toolbar a tap opened.
  $effect(() => {
    if (!active) return
    const close = (event: PointerEvent) => {
      if (!root?.contains(event.target as Node)) active = false
    }
    document.addEventListener("pointerdown", close)
    return () => document.removeEventListener("pointerdown", close)
  })

  const failedInitially = useInitial(() => status === "failed")
  const hasFooter = $derived(time !== undefined || status !== undefined || actions !== undefined || edited || pinned)
  // Delivered and read share their icon, so only its color changes.
  const statusMark = $derived(status === "read" ? "delivered" : status)

  function onRootClick(event: MouseEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    onclick?.(event)
    if (selecting && !event.defaultPrevented && !(event.target as Element).closest(MESSAGE_BUBBLE_OWN_PRESS)) selection!.toggle(value!, event.shiftKey)
  }
  function onRootPointerup(event: PointerEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    onpointerup?.(event)
    // No hover on a touch screen: a tap on the message shows its toolbar, a second tap hides it.
    if (toolbar && !selecting && event.pointerType === "touch" && !(event.target as Element).closest(MESSAGE_BUBBLE_OWN_PRESS)) active = !active
  }
  function onSelectClick(event: MouseEvent) {
    // The list decides, so a Shift press can pick a range.
    event.preventDefault()
    selection!.toggle(value!, event.shiftKey)
  }
</script>

{#snippet content(part: string | Snippet | undefined)}{#if typeof part === "function"}{@render part()}{:else}{part}{/if}{/snippet}

<!-- The row toggles in selection mode as a larger target for its checkbox, which keeps the keyboard. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
  bind:this={root}
  data-slot="message-bubble"
  data-initial={initial || undefined}
  data-value={value}
  data-side={side}
  data-variant={variant}
  data-grouped={grouped || undefined}
  data-selectable={selecting || undefined}
  data-selected={selected || undefined}
  data-active={active || undefined}
  class={cn(messageBubbleRootClassName, className)}
  onclick={onRootClick}
  onpointerup={onRootPointerup}
  {...rest}
>
  {#if selecting}
    <div data-slot="message-bubble-select" class={messageBubbleSelectClassName}>
      <Checkbox checked={selected} aria-label={words.select} aria-describedby={contentId} onclick={onSelectClick} />
    </div>
  {/if}
  {#if avatar}
    <div data-slot="message-bubble-avatar" class={messageBubbleAvatarClassName}>
      {#if !grouped}{@render avatar()}{/if}
    </div>
  {/if}
  <div data-slot="message-bubble-body" class={messageBubbleBodyClassName}>
    {#if author !== undefined}
      {#if grouped}
        <span class="sr-only">{@render content(author)}</span>
      {:else}
        <div data-slot="message-bubble-author" class={messageBubbleAuthorClassName}>{@render content(author)}</div>
      {/if}
    {/if}
    {#if forwarded}
      <div data-slot="message-bubble-forwarded" class={messageBubbleForwardedClassName}>
        <IconArrowForwardUp size={12} aria-hidden="true" />{words.forwarded}
      </div>
    {/if}
    {#if replyTo}
      <svelte:element
        this={replyTo.onClick ? "button" : "div"}
        data-slot="message-bubble-reply"
        type={replyTo.onClick ? "button" : undefined}
        onclick={replyTo.onClick}
        class={cn(messageBubbleReplyClassName, replyTo.onClick && messageBubbleReplyButtonClassName)}
      >
        <span data-slot="message-bubble-reply-author" class={messageBubbleReplyAuthorClassName}
          ><span class="sr-only">{`${words.replyTo} `}</span>{@render content(replyTo.author)}</span
        >
        <span data-slot="message-bubble-reply-text" class={messageBubbleReplyTextClassName}>{@render content(replyTo.text)}</span>
      </svelte:element>
    {/if}
    <div data-slot="message-bubble-bubble" class={messageBubbleBubbleClassName}>
      <div id={contentId} data-slot="message-bubble-content" class={messageBubbleContentVariants({ variant })}>{@render children?.()}</div>
      {#if toolbar && !selecting}
        <div data-slot="message-bubble-toolbar" class={messageBubbleToolbarClassName}>{@render toolbar()}</div>
      {/if}
    </div>
    {#if reactions && reactions.length > 0}
      <div data-slot="message-bubble-reactions" class={messageBubbleReactionsClassName}>
        {#each reactions as reaction (reaction.emoji)}
          {#if onReactionToggle && !selecting}
            <button
              type="button"
              data-slot="message-bubble-reaction"
              aria-pressed={Boolean(reaction.reacted)}
              aria-label={words.reaction(reaction.emoji, reaction.count)}
              class={cn(messageBubbleReactionClassName, messageBubbleReactionButtonClassName)}
              onclick={() => onReactionToggle(reaction.emoji)}
            >
              <span aria-hidden="true">{reaction.emoji}</span>
              <span aria-hidden="true">{reaction.count}</span>
            </button>
          {:else}
            <span data-slot="message-bubble-reaction" data-reacted={reaction.reacted || undefined} class={messageBubbleReactionClassName}>
              <span class="sr-only">{words.reaction(reaction.emoji, reaction.count)}</span>
              <span aria-hidden="true">{reaction.emoji}</span>
              <span aria-hidden="true">{reaction.count}</span>
            </span>
          {/if}
        {/each}
      </div>
    {/if}
    {#if hasFooter}
      <div data-slot="message-bubble-footer" class={messageBubbleFooterClassName}>
        {#if time !== undefined}<time datetime={dateTime}>{@render content(time)}</time>{/if}
        {#if edited}<span data-slot="message-bubble-edited">{words.edited}</span>{/if}
        {#if pinned}
          <span data-slot="message-bubble-pinned" class={messageBubblePinnedClassName}>
            <IconPin size={12} aria-hidden="true" />
            <span class="sr-only">{words.pinned}</span>
          </span>
        {/if}
        {#if status && statusMark}
          <span data-slot="message-bubble-status" data-status={status} class={messageBubbleStatusClassName}>
            <MarkSwap mark={statusMark}>
              {#snippet children(mark)}
                {#each [STATUS_ICONS[mark as MessageStatus]] as Icon (mark)}<Icon size={12} aria-hidden="true" />{/each}
              {/snippet}
            </MarkSwap>
            {#key status === "failed"}
              <span data-initial={failedInitially.current || undefined} class={status === "failed" ? messageBubbleFailedClassName : "sr-only"}>{words[status]}</span>
            {/key}
          </span>
        {/if}
        {#if status === "failed" && onRetry}
          <button type="button" data-slot="message-bubble-retry" class={messageBubbleRetryClassName} onclick={onRetry}>{words.retry}</button>
        {/if}
        {#if actions}<span data-slot="message-bubble-actions" class={messageBubbleActionsClassName}>{@render actions()}</span>{/if}
      </div>
    {/if}
  </div>
</div>
