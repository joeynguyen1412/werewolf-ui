<script lang="ts">
  import { getContext, onDestroy, type Snippet } from "svelte"
  import IconChevronRight from "@tabler/icons-svelte-runes/icons/chevron-right"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { Checkbox } from "@/registry/werewolf/svelte/ui/checkbox"
  import { Separator } from "@/registry/werewolf/svelte/ui/separator"
  import ListSwipeRow from "./ListSwipeRow.svelte"
  import {
    listCardRowClassName,
    listChevronClassName,
    listGroupedEdgeClassName,
    listItemClassName,
    listItemInteractiveClassName,
    listKey,
    listLeadingClassName,
    listMainClassName,
    listSupportingClassName,
    listTitleClassName,
    listTrailingClassName,
    type ListContext,
    type ListItemProps,
  } from "."

  let {
    leading,
    title,
    supporting,
    trailing,
    href,
    onPress,
    selected = $bindable(),
    onSelectedChange,
    disabled = false,
    chevron = false,
    leadingActions,
    trailingActions,
    class: className,
    ...rest
  }: ListItemProps = $props()

  const list = getContext<ListContext | undefined>(listKey)
  let element = $state<HTMLLIElement | null>(null)
  const row = list?.register(() => element)
  onDestroy(() => row?.unregister())

  let own = $state(false)
  const isSelected = $derived(selected ?? own)
  function setSelected(next: boolean) {
    // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
    own = false
    selected = next
    onSelectedChange?.(next)
  }
  const selectionMode = $derived(list?.selectionMode ?? false)
  const titleId = $props.id()
  const interactive = $derived(!disabled && (selectionMode || href !== undefined || onPress !== undefined))
  const hasSwipeActions = $derived(!selectionMode && ((leadingActions?.length ?? 0) > 0 || (trailingActions?.length ?? 0) > 0))
  const kind = $derived(selectionMode ? "select" : href !== undefined && !disabled ? "link" : onPress !== undefined && href === undefined ? "button" : "static")
  const classes = $derived(cn(listItemClassName, interactive && listItemInteractiveClassName, disabled && "cursor-not-allowed", className))
  const common = $derived({
    "data-slot": "list-item",
    "data-selected": isSelected ? "" : undefined,
    "data-disabled": disabled ? "" : undefined,
    "aria-current": !selectionMode && isSelected ? ("true" as const) : undefined,
    class: classes,
  })
</script>

{#snippet text(content: string | Snippet | undefined)}
  {#if typeof content === "function"}{@render content()}{:else}{content}{/if}
{/snippet}

{#snippet content()}
  {#if selectionMode}
    <!-- The box reports its own press, so the row must not toggle a second time. -->
    <Checkbox checked={isSelected} {disabled} aria-labelledby={titleId} onCheckedChange={(checked) => setSelected(checked === true)} onclick={(event: MouseEvent) => event.stopPropagation()} />
  {/if}
  {#if leading}<span data-slot="list-leading" class={listLeadingClassName}>{@render leading()}</span>{/if}
  <span data-slot="list-main" class={listMainClassName}>
    <span id={titleId} data-slot="list-title" class={listTitleClassName}>{@render text(title)}</span>
    {#if supporting !== undefined}<span data-slot="list-supporting" class={listSupportingClassName}>{@render text(supporting)}</span>{/if}
  </span>
  {#if trailing !== undefined}<span data-slot="list-trailing" class={listTrailingClassName}>{@render text(trailing)}</span>{/if}
  {#if chevron && !selectionMode}<IconChevronRight data-slot="list-chevron" aria-hidden="true" size={16} class={listChevronClassName} />{/if}
{/snippet}

{#snippet item()}
  {#if kind === "select"}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div {...rest} {...common} onclick={() => !disabled && setSelected(!isSelected)}>{@render content()}</div>
  {:else if kind === "link"}
    <a {...rest} {...common} {href}>{@render content()}</a>
  {:else if kind === "button"}
    <button {...rest} {...common} type="button" {disabled} onclick={(event) => onPress?.(event)}>{@render content()}</button>
  {:else}
    <div {...rest} {...common} aria-disabled={disabled || undefined}>{@render content()}</div>
  {/if}
{/snippet}

{#snippet swipe()}
  {#if hasSwipeActions}
    <ListSwipeRow {leadingActions} {trailingActions} {disabled}>{@render item()}</ListSwipeRow>
  {:else}
    {@render item()}
  {/if}
{/snippet}

<!-- Inside a List each row sits in its own list item; in a grouped list a Separator draws the line above every row but the first. -->
{#if list && row}
  <li bind:this={element} data-slot="list-row" class={cn("flex min-w-0 flex-col", list.variant === "cards" ? listCardRowClassName : listGroupedEdgeClassName)}>
    {#if list.variant === "grouped" && !row.first}<Separator />{/if}
    {@render swipe()}
  </li>
{:else}
  {@render swipe()}
{/if}
