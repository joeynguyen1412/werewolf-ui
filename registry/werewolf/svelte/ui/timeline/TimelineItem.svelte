<script lang="ts">
  import { getContext, untrack, type Snippet } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import {
    DEFAULT_STATUS_LABELS,
    bodySpacingClassNames,
    horizontalItemMinWidthClassNames,
    timelineBodyClassName,
    timelineConnectorClassNames,
    timelineContentSizeClassNames,
    timelineDescriptionClassName,
    timelineDescriptionSizeClassNames,
    timelineDotBaseClassName,
    timelineDotClassNames,
    timelineDotSizeClassNames,
    timelineHeaderClassNames,
    timelineIconBaseClassName,
    timelineIconClassNames,
    timelineIconSizeClassNames,
    timelineItemClassNames,
    timelineItemGapClassNames,
    timelineKey,
    timelineMarkerBoxClassName,
    timelineMarkerBoxSizeClassNames,
    timelineRailClassNames,
    timelineTimeClassName,
    timelineTimeSizeClassNames,
    timelineTitleClassName,
    timelineTitleSizeClassNames,
    verticalHeaderSizeClassNames,
    type TimelineContext,
    type TimelineItemProps,
  } from "."

  let { status = "default", title, time, dateTime, description, icon, avatar, current, last: lastProp, class: className, children, ...rest }: TimelineItemProps = $props()
  const timeline = getContext<TimelineContext | undefined>(timelineKey)
  const orientation = $derived(timeline?.orientation ?? "vertical")
  const size = $derived(timeline?.size ?? "md")
  const labels = $derived(timeline?.labels ?? DEFAULT_STATUS_LABELS)
  const vertical = $derived(orientation === "vertical")
  const marker = $derived(avatar ? "avatar" : icon ? "icon" : "dot")

  // Once on the page, an item with nothing after it in the list is the last one.
  let element = $state<HTMLLIElement | null>(null)
  $effect(() => (timeline ? untrack(() => timeline.register()) : undefined))
  const found = $derived.by(() => {
    void timeline?.version
    return element ? element.nextElementSibling === null : false
  })
  const last = $derived(lastProp ?? found)
</script>

{#snippet text(content: string | Snippet | undefined)}
  {#if typeof content === "function"}{@render content()}{:else}{content}{/if}
{/snippet}

<li
  bind:this={element}
  {...rest}
  data-slot="timeline-item"
  data-status={status}
  data-marker={marker}
  data-current={current || undefined}
  data-last={last || undefined}
  aria-current={current ? "step" : undefined}
  class={cn(timelineItemClassNames[orientation], timelineItemGapClassNames[size], !vertical && horizontalItemMinWidthClassNames[size], className)}
>
  <div data-slot="timeline-rail" aria-hidden="true" class={timelineRailClassNames[orientation]}>
    <span data-slot="timeline-marker" class={cn(timelineMarkerBoxClassName, timelineMarkerBoxSizeClassNames[size])}>
      {#if avatar}
        {@render avatar()}
      {:else if icon}
        <span class={cn(timelineIconBaseClassName, timelineIconClassNames[status], timelineIconSizeClassNames[size])}>{@render icon()}</span>
      {:else}
        <span class={cn(timelineDotBaseClassName, timelineDotClassNames[status], timelineDotSizeClassNames[size])}></span>
      {/if}
    </span>
    {#if !last}<span data-slot="timeline-connector" class={timelineConnectorClassNames[orientation]}></span>{/if}
  </div>
  <div data-slot="timeline-body" class={cn(timelineBodyClassName, !last && bodySpacingClassNames[orientation][size])}>
    {#if title || time}
      <div data-slot="timeline-header" class={cn(timelineHeaderClassNames[orientation], vertical && verticalHeaderSizeClassNames[size])}>
        {#if title}<span data-slot="timeline-title" class={cn(timelineTitleClassName, timelineTitleSizeClassNames[size])}>{@render text(title)}</span>{/if}
        {#if time}
          {#if dateTime}
            <time data-slot="timeline-time" datetime={dateTime} class={cn(timelineTimeClassName, timelineTimeSizeClassNames[size])}>{@render text(time)}</time>
          {:else}
            <span data-slot="timeline-time" class={cn(timelineTimeClassName, timelineTimeSizeClassNames[size])}>{@render text(time)}</span>
          {/if}
        {/if}
      </div>
    {/if}
    <!-- After the title and time, and there even when there is no title. -->
    {#if status !== "default"}<span data-slot="timeline-status" class="sr-only">{labels[status]}</span>{/if}
    {#if description}
      <p data-slot="timeline-description" class={cn("m-0", timelineDescriptionClassName, timelineDescriptionSizeClassNames[size])}>{@render text(description)}</p>
    {/if}
    {#if children}<div data-slot="timeline-content" class={cn("min-w-0", timelineContentSizeClassNames[size])}>{@render children()}</div>{/if}
  </div>
</li>
