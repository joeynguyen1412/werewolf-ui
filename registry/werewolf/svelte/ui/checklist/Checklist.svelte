<script lang="ts">
  import type { Snippet } from "svelte"
  import IconCircleCheckFilled from "@tabler/icons-svelte-runes/icons/circle-check-filled"
  import IconCircleDashed from "@tabler/icons-svelte-runes/icons/circle-dashed"

  import { cn } from "@/registry/werewolf/lib/utils"
  import MarkSwap from "@/registry/werewolf/svelte/lib/mark-swap.svelte"
  import { Checkbox } from "@/registry/werewolf/svelte/ui/checkbox"
  import { Progress } from "@/registry/werewolf/svelte/ui/progress"
  import {
    checklistActionClassName,
    checklistControlClassName,
    checklistDescriptionClassName,
    checklistHeaderClassName,
    checklistIconClassName,
    checklistItemClassName,
    checklistItemDescriptionClassName,
    checklistLabelClassName,
    checklistListClassName,
    checklistMainClassName,
    checklistRootClassName,
    checklistTitleClassName,
    defaultChecklistLabels,
    defaultProgressText,
    type ChecklistProps,
  } from "."

  let {
    title,
    description,
    items,
    value = $bindable(),
    defaultValue,
    onValueChange,
    readOnly = false,
    showProgress = true,
    progressText,
    headingLevel = 3,
    labels,
    class: className,
    ...rest
  }: ChecklistProps = $props()

  const uid = $props.id()
  const titleId = `${uid}-title`
  const baseId = `${uid}-task`
  // svelte-ignore state_referenced_locally
  let own = $state<readonly string[]>(defaultValue ?? [])
  const done = $derived(new Set(value ?? own))
  const count = $derived(items.filter((item) => done.has(item.id)).length)
  const progressLabel = $derived((progressText ?? defaultProgressText)(count, items.length))
  const words = $derived({ ...defaultChecklistLabels, ...labels })

  function toggle(id: string, checked: boolean) {
    // The value follows the item order, because it must read the same whatever order the tasks were ticked in.
    const next = items.map((item) => item.id).filter((itemId) => (itemId === id ? checked : done.has(itemId)))
    // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
    own = []
    value = next
    onValueChange?.(next)
  }
</script>

{#snippet text(content: string | Snippet)}
  {#if typeof content === "function"}{@render content()}{:else}{content}{/if}
{/snippet}

<section data-slot="checklist" aria-labelledby={titleId} class={cn(checklistRootClassName, className)} {...rest}>
  <div data-slot="checklist-header" class={checklistHeaderClassName}>
    <div class="flex flex-col gap-xs">
      <svelte:element this={`h${headingLevel}`} id={titleId} data-slot="checklist-title" class={checklistTitleClassName}>{@render text(title)}</svelte:element>
      {#if description}
        <p data-slot="checklist-description" class={checklistDescriptionClassName}>{@render text(description)}</p>
      {/if}
    </div>
    {#if showProgress && items.length > 0}
      <Progress size="sm" value={count} max={items.length} label={progressLabel} />
    {/if}
  </div>
  <ul data-slot="checklist-list" class={checklistListClassName}>
    {#each items as item (item.id)}
      <li data-slot="checklist-item" data-completed={done.has(item.id) || undefined} class={checklistItemClassName}>
        <div class={checklistMainClassName}>
          <span data-slot="checklist-control" data-completed={done.has(item.id) || undefined} class={cn(checklistControlClassName, readOnly && checklistIconClassName)}>
            {#if readOnly}
              <MarkSwap mark={done.has(item.id) ? "done" : "open"}>
                {#snippet children(mark)}
                  {#if mark === "done"}<IconCircleCheckFilled size={16} aria-hidden="true" />{:else}<IconCircleDashed size={16} aria-hidden="true" />{/if}
                {/snippet}
              </MarkSwap>
            {:else}
              <Checkbox
                id={`${baseId}_${item.id}`}
                checked={done.has(item.id)}
                disabled={item.disabled}
                aria-describedby={item.description ? `${baseId}_${item.id}_description` : undefined}
                onCheckedChange={(checked) => toggle(item.id, checked === true)}
              />
            {/if}
          </span>
          <span class="flex min-w-0 flex-1 flex-col gap-2xs">
            {#if readOnly}
              <span data-slot="checklist-label" class={checklistLabelClassName}
                >{item.label}<span class="sr-only">, {done.has(item.id) ? words.done : words.notDone}</span></span
              >
            {:else}
              <label for={`${baseId}_${item.id}`} data-slot="checklist-label" class={cn(checklistLabelClassName, "cursor-pointer")}>{item.label}</label>
            {/if}
            {#if item.description}
              <span id={`${baseId}_${item.id}_description`} data-slot="checklist-item-description" class={checklistItemDescriptionClassName}>{item.description}</span>
            {/if}
          </span>
        </div>
        {#if item.action && !done.has(item.id)}
          <span data-slot="checklist-action" class={checklistActionClassName}>{@render item.action()}</span>
        {/if}
      </li>
    {/each}
  </ul>
</section>
