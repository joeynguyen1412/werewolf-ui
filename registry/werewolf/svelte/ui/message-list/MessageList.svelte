<script lang="ts">
  import { onMount, setContext } from "svelte"
  import IconArrowDown from "@tabler/icons-svelte-runes/icons/arrow-down"

  import { createArrivals } from "@/registry/werewolf/lib/arrivals"
  import { cn } from "@/registry/werewolf/lib/utils"
  import { useInitial } from "@/registry/werewolf/svelte/lib/presence.svelte"
  import { Avatar } from "@/registry/werewolf/svelte/ui/avatar"
  import { AvatarStack } from "@/registry/werewolf/svelte/ui/avatar-stack"
  import { Button } from "@/registry/werewolf/svelte/ui/button"
  import { messageArrivalsKey, messageSelectionKey, type MessageSelection } from "@/registry/werewolf/svelte/ui/message-bubble"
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
  } from "."

  let {
    label,
    typing: typingProp = false,
    typingUsers,
    typingLabel,
    typingAvatar,
    typingVariant = "default",
    stickToBottom = true,
    selectionMode = $bindable(),
    onSelectionModeChange,
    selected = $bindable(),
    defaultSelected,
    onSelectedChange,
    labels,
    class: className,
    children,
    ...rest
  }: MessageListProps = $props()

  let viewport: HTMLDivElement | null = $state(null)
  let content: HTMLDivElement | null = $state(null)
  // Updated on every change, because it must hold the position from before the new content came in.
  let atEnd = true
  // True while a jump scrolls smoothly down, so the scroll events on the way do not bring the button back.
  let jumping = false
  let away = $state(false)
  const words = $derived({ ...defaultMessageListLabels, ...labels })
  const typingNames = $derived((typingUsers ?? []).map((user) => user.name))
  const typing = $derived(typingProp || typingNames.length > 0)
  const typingInitial = useInitial(() => typing)
  const typingWords = $derived(typingLabel ?? words.typing(typingNames))
  const typingAvatars = $derived((typingUsers ?? []).flatMap((user) => (user.avatar ? [user.avatar] : [])))
  const arrivals = createArrivals()
  setContext(messageArrivalsKey, arrivals)

  // svelte-ignore state_referenced_locally
  let own = $state<string[]>([...(defaultSelected ?? [])])
  const picked = $derived(selected ?? own)
  const pickedSet = $derived(new Set(picked))
  // The last message toggled, where a Shift range starts.
  let anchor: string | null = null
  // Messages in the order they are shown, read from the page so the list needs no registry of its children.
  const order = () =>
    [...(content?.querySelectorAll<HTMLElement>('[data-slot="message-bubble"]') ?? [])]
      .map((element) => element.dataset.value)
      .filter((value): value is string => value !== undefined)

  setContext<MessageSelection>(messageSelectionKey, {
    get selectionMode() {
      return selectionMode ?? false
    },
    isSelected: (value) => pickedSet.has(value),
    toggle: (value, range) => {
      const values = order()
      const set = pickedSet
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
      // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
      own = []
      selected = ordered
      onSelectedChange?.(ordered)
    },
  })

  function toEnd(behavior: ScrollBehavior) {
    const el = viewport
    if (!el) return
    if (typeof el.scrollTo === "function") el.scrollTo({ top: el.scrollHeight, behavior })
    else el.scrollTop = el.scrollHeight
  }
  // The arrivals settle first, because following reads the layout.
  function follow() {
    arrivals.settle()
    if (stickToBottom && atEnd && !jumping) toEnd("instant")
  }

  // A conversation opens at its newest message. New messages and a new typing indicator are followed if the reader
  // was at the end before they came in, and so is content that grows on its own (a reply that streams in, an image
  // that loads). The jump button sits outside the content, so its own state never cuts a smooth jump short.
  let jumpTimer: ReturnType<typeof setTimeout> | undefined
  onMount(() => {
    arrivals.settle()
    toEnd("instant")
    const el = content
    if (!el) return
    const mutations = typeof MutationObserver === "undefined" ? undefined : new MutationObserver(follow)
    mutations?.observe(el, { childList: true, subtree: true, characterData: true })
    const sizes = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(follow)
    sizes?.observe(el)
    return () => {
      mutations?.disconnect()
      sizes?.disconnect()
      clearTimeout(jumpTimer)
    }
  })

  function onScroll(event: Event & { currentTarget: HTMLDivElement }) {
    const el = event.currentTarget
    const end = el.scrollHeight - el.scrollTop - el.clientHeight <= MESSAGE_LIST_AT_END
    if (jumping) {
      if (!end) return
      jumping = false
    }
    atEnd = end
    away = !end
  }

  // The reader takes over: a jump on its way stops counting.
  function stopJump() {
    jumping = false
  }

  function onKeydown(event: KeyboardEvent) {
    stopJump()
    if (selectionMode && event.key === "Escape") {
      event.preventDefault()
      selectionMode = false
      onSelectionModeChange?.(false)
    }
  }

  function jump() {
    atEnd = true
    jumping = true
    // A jump that never reaches the end (the content shrank) stops counting after a second.
    clearTimeout(jumpTimer)
    jumpTimer = setTimeout(stopJump, 1000)
    away = false
    // auto takes the viewport's own scroll-behavior: smooth, or instant under reduced motion.
    toEnd("auto")
    viewport?.focus({ preventScroll: true })
  }
</script>

<div data-slot="message-list" class={cn(messageListRootClassName, className)} {...rest}>
  <!-- A scrolling region takes focus, so the keyboard can scroll it; its keys stop a jump and leave selection mode. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <div
    bind:this={viewport}
    data-slot="message-list-viewport"
    role="log"
    aria-label={label}
    tabindex="0"
    class={messageListViewportClassName}
    onscroll={onScroll}
    onwheel={stopJump}
    ontouchstart={stopJump}
    onkeydown={onKeydown}
  >
    <div bind:this={content} data-slot="message-list-content" class={messageListContentClassName}>
      {@render children?.()}
      {#if typing}
        <!-- Drawn only: the words go to the status region below, outside the log, so they are read once. -->
        <div data-slot="message-list-typing" data-initial={typingInitial.current || undefined} aria-hidden="true" class={messageListTypingClassName}>
          {#if typingAvatar || typingAvatars.length > 0}
            <!-- One person lines up with their messages in the avatar column; two or more overlap, three at most and "+N". -->
            <div data-slot="message-list-typing-avatar" class="flex min-w-8 shrink-0 justify-center">
              {#if typingAvatar}
                {@render typingAvatar()}
              {:else if typingAvatars.length > 1}
                <AvatarStack avatars={typingAvatars} max={3} />
              {:else}
                <Avatar {...typingAvatars[0]} />
              {/if}
            </div>
          {/if}
          <div class={messageListTypingMainClassName}>
            <div data-slot="message-list-typing-bubble" data-variant={typingVariant} class={messageListTypingBubbleClassName}>
              {#each messageListDotDelays as delay, index (index)}
                <span data-slot="message-list-dot" class={cn(messageListDotClassName, delay)}></span>
              {/each}
            </div>
            {#if typingNames.length > 0}
              <span data-slot="message-list-typing-text" class={messageListTypingTextClassName}>{typingWords}</span>
            {/if}
          </div>
        </div>
      {/if}
    </div>
  </div>
  <div data-slot="message-list-status" role="status" class="sr-only">{typing ? typingWords : ""}</div>
  <div data-slot="message-list-selection-status" role="status" class="sr-only">{selectionMode ? words.selected(picked.length) : ""}</div>
  <!-- Hidden: out of the tab order and the accessibility tree, and the pointer passes through. -->
  <div data-slot="message-list-jump" data-hidden={!away || undefined} aria-hidden={!away || undefined} class={messageListJumpClassName}>
    <Button size="sm" variant="secondary" iconOnly aria-label={words.jumpToLatest} tabindex={away ? undefined : -1} onclick={jump}>
      <IconArrowDown size={16} aria-hidden="true" />
    </Button>
  </div>
</div>
