<script lang="ts">
  import type { Snippet } from "svelte"
  import IconAlertTriangle from "@tabler/icons-svelte-runes/icons/alert-triangle"
  import IconChevronRight from "@tabler/icons-svelte-runes/icons/chevron-right"
  import IconCircleCheck from "@tabler/icons-svelte-runes/icons/circle-check"

  import { cn } from "@/registry/werewolf/lib/utils"
  import MarkSwap from "@/registry/werewolf/svelte/lib/mark-swap.svelte"
  import { useInitial, usePresence } from "@/registry/werewolf/svelte/lib/presence.svelte"
  import { Spinner } from "@/registry/werewolf/svelte/ui/spinner"
  import {
    defaultToolCallLabels,
    toolCallBodyClassName,
    toolCallChevronClassName,
    toolCallContentClassName,
    toolCallDurationClassName,
    toolCallHeaderBaseClassName,
    toolCallLabelClassName,
    toolCallPayloadClassName,
    toolCallPayloadErrorClassName,
    toolCallRootClassName,
    toolCallStatusClassNames,
    toolCallTitleClassName,
    toolCallToolClassName,
    toolCallTriggerClassName,
    type ToolCallProps,
  } from "."

  let {
    title,
    tool,
    status = "success",
    duration,
    input,
    output,
    children,
    open = $bindable(),
    defaultOpen = false,
    onOpenChange,
    labels,
    class: className,
    ...rest
  }: ToolCallProps = $props()

  // svelte-ignore state_referenced_locally
  let own = $state(defaultOpen)
  const expandable = $derived(Boolean(input) || Boolean(output) || Boolean(children))
  const isOpen = $derived(expandable && (open ?? own))
  const initial = useInitial(() => isOpen)
  const presence = usePresence(() => isOpen)
  const openState = $derived(isOpen ? "open" : "closed")
  const uid = $props.id()
  const triggerId = `${uid}-trigger`
  const contentId = `${uid}-content`
  const words = $derived({ ...defaultToolCallLabels, ...labels })

  function toggle() {
    const next = !(open ?? own)
    own = next
    open = next
    onOpenChange?.(next)
  }
</script>

{#snippet text(content: string | Snippet | undefined)}
  {#if typeof content === "function"}{@render content()}{:else}{content}{/if}
{/snippet}

{#snippet header()}
  <span data-slot="tool-call-status" data-status={status} class={toolCallStatusClassNames[status]}>
    <MarkSwap mark={status}>
      {#snippet children(mark)}
        {#if mark === "running"}
          <Spinner size="sm" tone="current" label={words.running} />
        {:else if mark === "error"}
          <IconAlertTriangle size={16} aria-hidden="true" />
        {:else}
          <IconCircleCheck size={16} aria-hidden="true" />
        {/if}
      {/snippet}
    </MarkSwap>
    {#if status !== "running"}<span class="sr-only">{words[status]}</span>{/if}
  </span>
  <span class="flex min-w-0 flex-1 items-baseline gap-sm">
    <span data-slot="tool-call-title" class={toolCallTitleClassName}>{@render text(title)}</span>
    {#if tool}<span data-slot="tool-call-tool" class={toolCallToolClassName}>{tool}</span>{/if}
  </span>
  {#if duration || expandable}
    <span class="ms-auto flex shrink-0 items-center gap-sm">
      {#if duration}<span data-slot="tool-call-duration" class={toolCallDurationClassName}>{duration}</span>{/if}
      {#if expandable}
        <span data-slot="tool-call-chevron" data-state={openState} aria-hidden="true" class={toolCallChevronClassName}><IconChevronRight size={16} aria-hidden="true" /></span>
      {/if}
    </span>
  {/if}
{/snippet}

<div {...rest} data-slot="tool-call" data-status={status} data-state={expandable ? openState : undefined} class={cn(toolCallRootClassName, className)}>
  {#if expandable}
    <button
      id={triggerId}
      type="button"
      data-slot="tool-call-header"
      data-state={openState}
      aria-expanded={isOpen}
      aria-controls={contentId}
      class={toolCallTriggerClassName}
      onclick={toggle}>{@render header()}</button
    >
  {:else}
    <div data-slot="tool-call-header" class={toolCallHeaderBaseClassName}>{@render header()}</div>
  {/if}
  <!-- Stays on the page until its closing animation ends. -->
  {#if expandable && presence.present}
    <div
      {@attach presence.attach}
      id={contentId}
      role="region"
      aria-labelledby={triggerId}
      data-slot="tool-call-content"
      data-state={openState}
      data-initial={initial.current || undefined}
      class={toolCallContentClassName}
    >
      <div data-slot="tool-call-body" class={toolCallBodyClassName}>
        {#if input}
          <div data-slot="tool-call-section" class="flex flex-col gap-xs">
            <span data-slot="tool-call-label" class={toolCallLabelClassName}>{words.input}</span>
            <div data-slot="tool-call-payload" class={toolCallPayloadClassName}>{@render text(input)}</div>
          </div>
        {/if}
        {#if output}
          <div data-slot="tool-call-section" class="flex flex-col gap-xs">
            <span data-slot="tool-call-label" class={toolCallLabelClassName}>{words.output}</span>
            <div data-slot="tool-call-payload" data-status={status === "error" ? "error" : undefined} class={cn(toolCallPayloadClassName, status === "error" && toolCallPayloadErrorClassName)}>
              {@render text(output)}
            </div>
          </div>
        {/if}
        {#if children}<div data-slot="tool-call-custom" class="min-w-0 text-sm text-text-secondary">{@render children()}</div>{/if}
      </div>
    </div>
  {/if}
</div>
