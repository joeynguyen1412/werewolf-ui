<script lang="ts">
  import { getContext, tick } from "svelte"
  import { createAttachmentKey } from "svelte/attachments"

  import { cn } from "@/registry/werewolf/lib/utils"
  import Reveal from "@/registry/werewolf/svelte/lib/reveal.svelte"
  import { Button } from "@/registry/werewolf/svelte/ui/button"
  import {
    tableSelectionActionsClassName,
    tableSelectionBarClassName,
    tableSelectionCountClassName,
    tableSelectionCountText,
    tableSelectionKey,
    tableSelectionNamesClassName,
    tableSelectionRevealClassName,
    tableSelectionSummaryClassName,
    type TableSelectionBarProps,
    type TableSelectionContext,
  } from "."

  // Shows only while a row is picked: the count, the names in the order they were picked, then Select all, the app's
  // actions (children) and Clear selection. Focus moves before a button it pressed goes away.
  let { max = 3, class: className, children }: TableSelectionBarProps = $props()
  const selection = getContext<TableSelectionContext | undefined>(tableSelectionKey)
  if (!selection) throw new Error("TableSelectionBar must be inside a TableSelection")
  let clearButton: HTMLElement | null = null
  const clearRef = {
    [createAttachmentKey()]: (element: HTMLElement) => {
      clearButton = element
      return () => {
        if (clearButton === element) clearButton = null
      }
    },
  }

  const names = $derived(selection.value.flatMap((v) => (selection.rows.has(v) ? [selection.rows.get(v)!] : [])))
  const shown = $derived(names.slice(0, max))
  const more = $derived(selection.value.length - shown.length)
  const allPicked = $derived([...selection.rows.keys()].every((v) => selection.value.includes(v)))

  async function selectAll() {
    const value = selection!.value
    selection!.setValue([...value, ...[...selection!.rows.keys()].filter((v) => !value.includes(v))])
    await tick()
    clearButton?.focus()
  }
  async function clear() {
    selection!.setValue([])
    await tick()
    selection!.selectAll?.focus()
  }
</script>

<!-- Rows register once they mount, so the server and the first render show no bar. -->
{#if selection.rows.size > 0}
  <Reveal open={selection.value.length > 0} class={tableSelectionRevealClassName}>
    <div data-slot="table-selection-bar" class={cn(tableSelectionBarClassName, className)}>
      <div class={tableSelectionSummaryClassName}>
        <p class={tableSelectionCountClassName}>{tableSelectionCountText(selection.value.length, selection.rows.size)}</p>
        <p data-slot="table-selection-names" class={tableSelectionNamesClassName}>
          <span data-slot="table-selection-list" class="truncate">{shown.join(", ")}</span>
          {#if more > 0}<span data-slot="table-selection-more" class="shrink-0">+{more}<span class="sr-only"> more</span></span>{/if}
        </p>
      </div>
      <div class={tableSelectionActionsClassName}>
        {#if !allPicked}<Button variant="ghost" size="sm" onclick={selectAll}>Select all</Button>{/if}
        {@render children?.()}
        <Button {...clearRef} variant="ghost" size="sm" onclick={clear}>Clear selection</Button>
      </div>
    </div>
  </Reveal>
{/if}
