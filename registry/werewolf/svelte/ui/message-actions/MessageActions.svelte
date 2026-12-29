<script lang="ts">
  import IconArrowBackUp from "@tabler/icons-svelte-runes/icons/arrow-back-up"
  import IconArrowForwardUp from "@tabler/icons-svelte-runes/icons/arrow-forward-up"
  import IconCheckbox from "@tabler/icons-svelte-runes/icons/checkbox"
  import IconMoodSmile from "@tabler/icons-svelte-runes/icons/mood-smile"
  import IconPin from "@tabler/icons-svelte-runes/icons/pin"
  import IconPinFilled from "@tabler/icons-svelte-runes/icons/pin-filled"
  import IconPlus from "@tabler/icons-svelte-runes/icons/plus"

  import { EMOJI_CATEGORIES, QUICK_REACTIONS } from "@/registry/werewolf/lib/emoji-data"
  import { cn } from "@/registry/werewolf/lib/utils"
  import { mergeProps } from "@/registry/werewolf/svelte/lib/props"
  import { Button } from "@/registry/werewolf/svelte/ui/button"
  import { EmojiPicker } from "@/registry/werewolf/svelte/ui/emoji-picker"
  import { Popover, PopoverContent, PopoverTrigger } from "@/registry/werewolf/svelte/ui/popover"
  import { Tooltip, TooltipGroup } from "@/registry/werewolf/svelte/ui/tooltip"
  import {
    defaultMessageActionsLabels,
    messageActionsPopoverClassName,
    messageActionsQuickClassName,
    messageActionsReactionClassName,
    messageActionsRootClassName,
    type MessageActionsProps,
  } from "."

  let {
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
    children,
    onfocusin,
    onkeydown,
    ...rest
  }: MessageActionsProps = $props()

  const NAMES = new Map(EMOJI_CATEGORIES.flatMap((category) => category.emojis.map((emoji) => [emoji.emoji, emoji.name] as const)))
  const words = $derived({ ...defaultMessageActionsLabels, ...labels })
  let root = $state<HTMLDivElement | null>(null)
  let open = $state(false)
  let expanded = $state(false)

  const buttons = () => [...(root?.querySelectorAll<HTMLButtonElement>("button") ?? [])].filter((button) => !button.disabled)

  // One tab stop: the button that last had focus, the first one at the start or once that one is gone.
  let current: HTMLButtonElement | null = null
  function rove(next: HTMLButtonElement | undefined) {
    current = next ?? null
    for (const button of buttons()) button.tabIndex = button === next ? 0 : -1
  }
  $effect(() => {
    // Read the props that add or remove buttons, so the tab stop is placed again when one changes.
    void [onReact, onReply, onForward, onPinnedChange, onSelect, children]
    const all = buttons()
    rove(current && all.includes(current) ? current : all[0])
  })

  function onOpenChange(next: boolean) {
    open = next
    if (!next) expanded = false
  }
  function react(emoji: string) {
    onReact?.(emoji)
    open = false
    expanded = false
  }

  function focusin(event: FocusEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    onfocusin?.(event)
    if (event.target instanceof HTMLButtonElement && root?.contains(event.target)) rove(event.target)
  }
  function keydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    onkeydown?.(event)
    const all = buttons()
    const index = all.indexOf(event.target as HTMLButtonElement)
    if (index < 0) return
    const rtl = (getComputedStyle(event.currentTarget).direction || event.currentTarget.closest('[dir="ltr"],[dir="rtl"]')?.getAttribute("dir")) === "rtl"
    const step = ({ ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 } as Record<string, number>)[event.key]
    const next = step !== undefined ? (index + step + all.length) % all.length : event.key === "Home" ? 0 : event.key === "End" ? all.length - 1 : -1
    if (next < 0) return
    event.preventDefault()
    all[next].focus()
  }
</script>

{#snippet action(label: string, onclick: () => void, Icon: typeof IconArrowBackUp)}
  <Tooltip content={label}>
    {#snippet child({ props })}
      <Button {...props} size="sm" variant="ghost" iconOnly aria-label={label} {onclick}><Icon size={16} aria-hidden="true" /></Button>
    {/snippet}
  </Tooltip>
{/snippet}

<TooltipGroup>
  <div bind:this={root} data-slot="message-actions" {...rest} role="toolbar" aria-label={words.toolbar} class={cn(messageActionsRootClassName, className)} onfocusin={focusin} onkeydown={keydown}>
    {#if onReact}
      <Popover {open} {onOpenChange}>
        <Tooltip content={words.react}>
          {#snippet child({ props: tooltipProps })}
            <PopoverTrigger>
              {#snippet child({ props: triggerProps })}
                <Button {...mergeProps(tooltipProps, triggerProps)} size="sm" variant="ghost" iconOnly aria-label={words.react}><IconMoodSmile size={16} aria-hidden="true" /></Button>
              {/snippet}
            </PopoverTrigger>
          {/snippet}
        </Tooltip>
        <PopoverContent data-slot="message-actions-popover" side="top" align="center" class={messageActionsPopoverClassName}>
          {#if expanded}
            <EmojiPicker autofocus frequent={frequentEmoji ?? quickReactions} labels={labels?.emojiPicker} onEmojiSelect={react} />
          {:else}
            <div data-slot="message-actions-quick" role="group" aria-label={words.quickReactions} class={messageActionsQuickClassName}>
              {#each quickReactions as emoji (emoji)}
                <button type="button" data-slot="message-actions-reaction" aria-label={NAMES.get(emoji) ?? emoji} class={messageActionsReactionClassName} onclick={() => react(emoji)}>
                  {emoji}
                </button>
              {/each}
              <Button size="sm" variant="ghost" iconOnly aria-label={words.moreReactions} onclick={() => (expanded = true)}><IconPlus size={16} aria-hidden="true" /></Button>
            </div>
          {/if}
        </PopoverContent>
      </Popover>
    {/if}
    {#if onReply}{@render action(words.reply, onReply, IconArrowBackUp)}{/if}
    {#if onForward}{@render action(words.forward, onForward, IconArrowForwardUp)}{/if}
    {#if onPinnedChange}
      <Tooltip content={words.pin}>
        {#snippet child({ props })}
          <Button {...props} size="sm" variant="ghost" iconOnly aria-label={words.pin} aria-pressed={pinned} onclick={() => onPinnedChange?.(!pinned)}>
            <!-- Both pins stay mounted in one cell and cross-fade, so the mark changes in place (DESIGN.md 11). -->
            <span aria-hidden="true" class="grid *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard">
              <IconPin size={16} class={cn(pinned && "opacity-0")} />
              <IconPinFilled size={16} class={cn(!pinned && "opacity-0")} />
            </span>
          </Button>
        {/snippet}
      </Tooltip>
    {/if}
    {#if onSelect}{@render action(words.select, onSelect, IconCheckbox)}{/if}
    {@render children?.()}
  </div>
</TooltipGroup>
