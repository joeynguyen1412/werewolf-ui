<script lang="ts">
  import { onMount, type Snippet } from "svelte"
  import IconArrowBackUp from "@tabler/icons-svelte-runes/icons/arrow-back-up"
  import IconPlayerStop from "@tabler/icons-svelte-runes/icons/player-stop"
  import IconSend from "@tabler/icons-svelte-runes/icons/send"
  import IconX from "@tabler/icons-svelte-runes/icons/x"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { fieldControl, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import Reveal from "@/registry/werewolf/svelte/lib/reveal.svelte"
  import MarkSwap from "@/registry/werewolf/svelte/lib/mark-swap.svelte"
  import { Button } from "@/registry/werewolf/svelte/ui/button"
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

  let {
    label,
    value = $bindable(),
    defaultValue = "",
    onValueChange,
    onSubmit,
    placeholder,
    canSubmit,
    pending = false,
    onStop,
    disabled = false,
    maxRows = 8,
    submitOnEnter = true,
    actions,
    attachments,
    replyTo,
    onCancelReply,
    onTypingChange,
    typingTimeout = 3000,
    name,
    autofocus,
    labels,
    class: className,
    ...rest
  }: ComposerProps = $props()

  // svelte-ignore state_referenced_locally
  let own = $state(defaultValue)
  const text = $derived(value ?? own)
  const uid = $props.id()
  const replyId = `${uid}-reply`
  const words = $derived({ ...defaultComposerLabels, ...labels })
  const sendable = $derived(!disabled && !pending && (canSubmit ?? text.trim().length > 0))
  const stoppable = $derived(pending && onStop !== undefined && !disabled)

  let textarea: HTMLTextAreaElement | null = $state(null)
  useAgentControl(() => fieldControl(() => textarea, { kind: "composer", extra: () => ({ canSend: sendable, ...(pending ? { pending: true } : {}) }) }))
  let attachmentsBox: HTMLElement | null = $state(null)

  // Typing is reported once when it starts and once when it stops, never on every key.
  let typing = false
  let typingTimer: ReturnType<typeof setTimeout> | undefined
  function stopTyping() {
    clearTimeout(typingTimer)
    if (!typing) return
    typing = false
    onTypingChange?.(false)
  }
  function keepTyping(next: string) {
    if (!next.trim()) return stopTyping()
    if (!typing) {
      typing = true
      onTypingChange?.(true)
    }
    clearTimeout(typingTimer)
    typingTimer = setTimeout(stopTyping, typingTimeout)
  }

  function setText(next: string) {
    // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
    own = ""
    value = next
    onValueChange?.(next)
  }

  // Grows the field to its text, up to maxRows lines, then lets it scroll.
  function fit() {
    const el = textarea
    if (!el) return
    const lineHeight = Number.parseFloat(getComputedStyle(el).lineHeight)
    el.style.height = "auto"
    if (!Number.isFinite(lineHeight)) return
    const max = lineHeight * maxRows
    el.style.height = `${Math.min(el.scrollHeight, max)}px`
    el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden"
  }
  $effect(() => {
    void text
    void maxRows
    fit()
  })

  // A new width rewraps the text, so the height is measured again.
  onMount(() => {
    const el = textarea
    if (!el || typeof ResizeObserver === "undefined") return stopTyping
    let width = el.clientWidth
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width) return
      width = el.clientWidth
      fit()
    })
    observer.observe(el)
    return () => {
      observer.disconnect()
      stopTyping()
    }
  })

  function send() {
    if (!sendable) return
    const sent = text
    stopTyping()
    setText("")
    onSubmit?.(sent)
    textarea?.focus()
  }

  function cancelReply() {
    textarea?.focus()
    onCancelReply?.()
  }

  function onButtonClick(event: MouseEvent) {
    if (!stoppable) return
    // onStop can turn this into the submit button before the click ends; the press must not send.
    event.preventDefault()
    onStop?.()
  }

  function onInput(event: Event & { currentTarget: HTMLTextAreaElement }) {
    const next = event.currentTarget.value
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
    if (disabled || attachmentsBox?.contains(target) || target.closest("button, a, input, textarea, select")) return
    event.preventDefault()
    textarea?.focus()
  }

  function onFormSubmit(event: SubmitEvent) {
    event.preventDefault()
    send()
  }
</script>

{#snippet content(part: string | Snippet | undefined)}{#if typeof part === "function"}{@render part()}{:else}{part}{/if}{/snippet}

<form
  data-slot="composer"
  data-disabled={disabled || undefined}
  data-pending={pending || undefined}
  class={cn(composerRootClassName, className)}
  onpointerdown={onPointerdown}
  onsubmit={onFormSubmit}
  {...rest}
>
  <Reveal open={replyTo !== undefined} class={composerRevealClassName}>
    <div data-slot="composer-reply" class={composerReplyClassName}>
      <IconArrowBackUp size={16} aria-hidden="true" class="shrink-0" />
      <span id={replyId} class="flex min-w-0 flex-1 flex-col">
        <span data-slot="composer-reply-author" class={composerReplyAuthorClassName}
          ><span class="sr-only">{`${words.replyingTo} `}</span>{@render content(replyTo?.author)}</span
        >
        <span data-slot="composer-reply-text" class={composerReplyTextClassName}>{@render content(replyTo?.text)}</span>
      </span>
      {#if onCancelReply}
        <Button size="sm" variant="ghost" iconOnly aria-label={words.cancelReply} onclick={cancelReply}>
          <IconX size={16} aria-hidden="true" />
        </Button>
      {/if}
    </div>
  </Reveal>
  <Reveal open={attachments !== undefined} class={composerRevealClassName}>
    <div bind:this={attachmentsBox} data-slot="composer-attachments" class={composerAttachmentsClassName}>{@render attachments?.()}</div>
  </Reveal>
  <!-- The field says which message it answers. -->
  <!-- svelte-ignore a11y_autofocus -->
  <!-- defaultValue follows the value, so a form reset leaves the text in step with what is submitted. -->
  <textarea
    bind:this={textarea}
    data-slot="composer-input"
    aria-label={label}
    aria-describedby={replyTo ? replyId : undefined}
    {name}
    rows={1}
    value={text}
    defaultValue={text}
    {placeholder}
    {disabled}
    {autofocus}
    enterkeyhint={submitOnEnter ? "send" : "enter"}
    class={composerInputClassName}
    oninput={onInput}
    onblur={stopTyping}
    onkeydown={onKeydown}
  ></textarea>
  <div data-slot="composer-toolbar" class={composerToolbarClassName}>
    <div data-slot="composer-actions" class={composerActionsClassName}>{@render actions?.()}</div>
    <!-- One button for both, so focus stays on it. aria-disabled, not disabled: it keeps its place in the tab order
         while there is nothing to send. -->
    <Button
      type={stoppable ? "button" : "submit"}
      size="sm"
      variant={stoppable ? "secondary" : "solid"}
      iconOnly
      aria-label={stoppable ? words.stop : words.send}
      aria-disabled={(!stoppable && !sendable) || undefined}
      {disabled}
      onclick={onButtonClick}
    >
      <MarkSwap mark={stoppable ? "stop" : "send"}>
        {#snippet children(mark)}
          {#if mark === "stop"}<IconPlayerStop size={16} aria-hidden="true" />{:else}<IconSend size={16} aria-hidden="true" />{/if}
        {/snippet}
      </MarkSwap>
    </Button>
  </div>
</form>
