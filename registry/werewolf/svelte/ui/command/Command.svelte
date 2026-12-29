<script lang="ts">
  import { getContext, onDestroy, setContext, tick, untrack } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { setFieldValue, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { comboboxEmptyClassName, comboboxListClassName, orderedParts } from "@/registry/werewolf/svelte/ui/combobox"
  import { selectLabelClassName } from "@/registry/werewolf/svelte/ui/select"
  import CommandShortcut from "./CommandShortcut.svelte"
  import {
    COMMAND_LIST_VIEWPORT,
    COMMAND_ROW_ESTIMATE,
    COMMAND_VIRTUAL_THRESHOLD,
    commandClassName,
    commandDialogKey,
    commandInputClassName,
    commandItemClassName,
    commandKey,
    commandSeparatorClassName,
    commandShortcutClassName,
    commandVirtualRowClassName,
    commandVirtualSeparatorClassName,
    filterEntries,
    optionId,
    optionsIn,
    rowsOf,
    virtualLayout,
    visibleRange,
    type CommandContext,
    type CommandDialogContext,
    type CommandProps,
    type Entry,
    type Option,
    type Row,
    type RowGroup,
  } from "."

  let {
    label,
    placeholder = "Search actions…",
    emptyText = "No results found.",
    search = $bindable(),
    defaultSearch = "",
    onSearchChange,
    loop = true,
    class: className,
    onkeydown,
    children,
    ...rest
  }: CommandProps = $props()

  const dialog = getContext<CommandDialogContext | undefined>(commandDialogKey)
  // The items, groups and separators, in the order their parts stand.
  const parts = orderedParts<Entry>()
  setContext<CommandContext>(commandKey, { register: parts.register, moved: parts.moved })

  const listId = $props.id()
  // svelte-ignore state_referenced_locally
  let ownSearch = $state(defaultSearch)
  const query = $derived(search ?? ownSearch)
  let highlighted = $state<string>()
  let prevQuery = untrack(() => query)
  $effect.pre(() => {
    // Once the app holds the value, the own copy lets go of it, so setting it back to undefined clears the control.
    if (search !== undefined) ownSearch = ""
    if (query !== prevQuery) {
      prevQuery = query
      highlighted = undefined
    }
  })
  let input = $state<HTMLInputElement>()
  let list = $state<HTMLUListElement>()
  let composing = false
  $effect(() => {
    if (dialog) dialog.input = input
  })

  const entries = $derived(filterEntries(parts.list, query))
  const options = $derived(optionsIn(entries))
  const enabled = $derived(options.filter((option) => !option.disabled))
  const activeValue = $derived(enabled.some((option) => option.value === highlighted) ? highlighted : enabled[0]?.value)
  const activeId = $derived(activeValue === undefined ? undefined : optionId(listId, activeValue))
  const virtual = $derived(options.length > COMMAND_VIRTUAL_THRESHOLD)

  // The highlighted option scrolls into view while the field has focus.
  $effect(() => {
    const id = activeId
    if (!id) return
    tick().then(() => {
      const field = input
      if (field && field.ownerDocument.activeElement === field) field.ownerDocument.getElementById(id)?.scrollIntoView?.({ block: "nearest" })
    })
  })

  // The virtual list: the scroll offset and viewport of the list, and the measured row heights by key.
  let scroll = $state.raw({ offset: 0, viewport: COMMAND_LIST_VIEWPORT })
  const measured = new Map<string, number>()
  let version = $state(0)
  const read = () => {
    const element = list
    if (!element) return
    const viewport = element.clientHeight || COMMAND_LIST_VIEWPORT
    if (scroll.offset !== element.scrollTop || scroll.viewport !== viewport) scroll = { offset: element.scrollTop, viewport }
  }
  $effect(() => {
    const element = list
    if (!element) return
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(read)
    element.addEventListener("scroll", read, { passive: true })
    observer?.observe(element)
    read()
    return () => {
      element.removeEventListener("scroll", read)
      observer?.disconnect()
    }
  })
  let rowObserver: ResizeObserver | undefined
  onDestroy(() => rowObserver?.disconnect())

  const rows = $derived(virtual ? rowsOf(entries) : [])
  const layout = $derived.by(() => {
    void version
    return virtualLayout(rows.length, (index) => measured.get(rows[index].key) ?? COMMAND_ROW_ESTIMATE[rows[index].kind])
  })
  const setsize = $derived(rows.reduce((total, row) => total + (row.kind === "option" ? 1 : 0), 0))

  function measureRow(element: Element) {
    const index = Number(element.getAttribute("data-index"))
    const row = rows[index]
    if (!row) return
    const size = element.getBoundingClientRect().height
    // A row with no box yet (not laid out) keeps its estimate.
    if (!(size > 0)) return
    const previous = measured.get(row.key) ?? layout.sizes[index]
    if (measured.has(row.key) && size === previous) return
    measured.set(row.key, size)
    const container = list
    // A row above the view that grows would push the visible rows down; scroll by the same amount so they stay put.
    if (container && layout.starts[index] < container.scrollTop && size !== previous) container.scrollTop += size - previous
    version += 1
  }
  const measure = (element: HTMLElement) => {
    measureRow(element)
    if (typeof ResizeObserver === "undefined") return
    rowObserver ??= new ResizeObserver((observed) => observed.forEach((entry) => measureRow(entry.target)))
    rowObserver.observe(element)
    return () => rowObserver?.unobserve(element)
  }

  // Above the threshold only the rows in and near view are in the page, plus the highlighted option wherever it is, so
  // aria-activedescendant always names an element. The mounted options of a group sit in a role="group" named by its
  // heading, and that heading stays mounted with them even when it is scrolled out of view.
  const runs = $derived.by(() => {
    if (!virtual) return []
    const range = visibleRange(layout, scroll.offset, scroll.viewport, 4)
    const shown: number[] = []
    if (range) for (let index = range.start; index <= range.end; index += 1) shown.push(index)
    const activeRow = rows.findIndex((row) => row.kind === "option" && row.option.value === activeValue)
    if (activeRow !== -1 && !shown.includes(activeRow)) shown.push(activeRow)
    shown.sort((a, b) => a - b)
    const groupOf = (row: Row) => (row.kind === "separator" ? undefined : row.group)
    const found: { group?: RowGroup; places: number[] }[] = []
    for (const index of shown) {
      const group = groupOf(rows[index])
      const last = found.at(-1)
      if (group && last?.group === group) last.places.push(index)
      else found.push({ group, places: [index] })
    }
    return found
  })

  const optionAt = (index: number) => rows[index] as Extract<Row, { kind: "option" }>

  function changeSearch(next: string) {
    ownSearch = next
    search = next
    onSearchChange?.(next)
    if (input && input.value !== query) input.value = query
  }
  function activate(option: Option) {
    if (option.disabled || composing) return
    option.onSelect?.(option.value)
    dialog?.close()
  }

  // The bridge lists the options a person sees for the current search; select takes any option, as Enter on a search
  // for it would.
  useAgentControl(() => ({
    kind: "command",
    element: () => input ?? null,
    state: () => ({
      search: query,
      options: options.map((option) => ({ value: option.value, label: option.text, disabled: Boolean(option.disabled) })),
    }),
    actions: {
      search: ({ value }) => {
        if (input) setFieldValue(input, String(value ?? ""))
      },
      select: ({ value }) => {
        const option = optionsIn(parts.list).find((item) => item.value === String(value))
        if (!option) throw new Error(`No option ${String(value)}.`)
        if (option.disabled) throw new Error(`${String(value)} is disabled.`)
        activate(option)
      },
    },
  }))

  function handleKeydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    onkeydown?.(event)
    if (event.target !== input) return
    if (composing || event.isComposing || event.keyCode === 229 || event.defaultPrevented) return
    const index = enabled.findIndex((option) => option.value === activeValue)
    const key = event.key
    if (key === "ArrowDown" || key === "ArrowUp" || key === "Home" || key === "End") {
      event.preventDefault()
      if (!enabled.length) return
      let next: number
      if (key === "Home") next = 0
      else if (key === "End") next = enabled.length - 1
      else if (index === -1) next = key === "ArrowDown" ? 0 : enabled.length - 1
      else {
        next = index + (key === "ArrowDown" ? 1 : -1)
        if (next < 0 || next >= enabled.length) next = loop ? (next + enabled.length) % enabled.length : index
      }
      highlighted = enabled[next].value
      return
    }
    if (key === "Enter") {
      event.preventDefault()
      const option = enabled.find((item) => item.value === activeValue)
      if (option) activate(option)
    }
  }
</script>

{#snippet optionRow(option: Option, place?: { index: number; start: number; posinset: number })}
  <!-- Keeps focus in the field, so typing goes on. The keys that move between options go to the field. -->
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <li
    id={optionId(listId, option.value)}
    role="option"
    data-slot="command-item"
    aria-selected={option.value === activeValue}
    aria-disabled={option.disabled || undefined}
    data-disabled={option.disabled ? "" : undefined}
    data-highlighted={option.value === activeValue ? "" : undefined}
    class={cn(commandItemClassName, place && commandVirtualRowClassName)}
    data-index={place?.index}
    style={place ? `top: ${place.start}px` : undefined}
    aria-posinset={place?.posinset}
    aria-setsize={place ? setsize : undefined}
    onpointermove={() => {
      if (!option.disabled) highlighted = option.value
    }}
    onclick={() => activate(option)}
    {@attach place && measure}
  >
    {#if option.leadingIcon}<span aria-hidden="true">{@render option.leadingIcon()}</span>{/if}
    <span class="min-w-0 truncate">{#if option.label}{@render option.label()}{:else}{option.text}{/if}</span>{#if option.shortcut}
      <span data-slot="command-shortcut-container" class={cn(commandShortcutClassName, "inline-flex items-center")}>
        {#if typeof option.shortcut === "string"}<CommandShortcut>{option.shortcut}</CommandShortcut>{:else}{@render option.shortcut()}{/if}
      </span>
    {/if}
  </li>
{/snippet}

{#snippet heading(index: number, group: RowGroup, id?: string)}
  <li
    {id}
    role="presentation"
    aria-hidden="true"
    data-index={index}
    style={`top: ${layout.starts[index]}px`}
    data-slot="command-label"
    class={cn(selectLabelClassName, commandVirtualRowClassName)}
    {@attach measure}
  >
    {group.heading}
  </li>
{/snippet}

{#snippet virtualOption(index: number)}
  {@render optionRow(optionAt(index).option, { index, start: layout.starts[index], posinset: optionAt(index).posinset })}
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div data-slot="command" {...rest} class={cn(commandClassName, className)} onkeydown={handleKeydown}>
  <span hidden {@attach parts.host}>{@render children?.()}</span>
  <input
    bind:this={input}
    data-slot="command-input"
    role="combobox"
    aria-label={label}
    aria-expanded="true"
    aria-controls={listId}
    aria-autocomplete="list"
    aria-activedescendant={activeId}
    autocomplete="off"
    {placeholder}
    class={commandInputClassName}
    value={query}
    oncompositionstart={() => (composing = true)}
    oncompositionend={() => (composing = false)}
    oninput={(event) => changeSearch(event.currentTarget.value)}
  />
  {#if virtual}
    <ul bind:this={list} id={listId} role="listbox" aria-label={label} data-slot="command-list" data-virtual="" class={cn(comboboxListClassName, "relative")} onmousedown={(event) => event.preventDefault()}>
      <li role="presentation" aria-hidden="true" data-slot="command-spacer" style={`height: ${layout.total}px`}></li>
      {#each runs as run (run.group ? `group ${run.group.entry}` : `rows ${run.places[0]}`)}
        {#if !run.group}
          {#each run.places as index (rows[index].key)}
            {#if rows[index].kind === "option"}
              {@render virtualOption(index)}
            {:else}
              <li role="presentation" aria-hidden="true" data-index={index} style={`top: ${layout.starts[index]}px`} class={cn(commandVirtualRowClassName, commandVirtualSeparatorClassName)} {@attach measure}>
                <div data-slot="command-separator" class={commandSeparatorClassName}></div>
              </li>
            {/if}
          {/each}
        {:else if !run.places.some((index) => rows[index].kind === "option")}
          {@render heading(run.group.labelRow, run.group)}
        {:else}
          <li role="presentation">
            <ul role="group" aria-labelledby={`${listId}_group_${run.group.entry}`} data-slot="command-group">
              {@render heading(run.group.labelRow, run.group, `${listId}_group_${run.group.entry}`)}
              {#each run.places.filter((index) => rows[index].kind === "option") as index (rows[index].key)}{@render virtualOption(index)}{/each}
            </ul>
          </li>
        {/if}
      {/each}
    </ul>
  {:else}
    <ul bind:this={list} id={listId} role="listbox" aria-label={label} data-slot="command-list" class={comboboxListClassName} onmousedown={(event) => event.preventDefault()}>
      {#each entries as entry, index (entry.kind === "item" ? `item ${entry.option.value}` : `${entry.kind} ${index}`)}
        {#if entry.kind === "item"}
          {@render optionRow(entry.option)}
        {:else if entry.kind === "separator"}
          <li role="presentation" aria-hidden="true" data-slot="command-separator" class={commandSeparatorClassName}></li>
        {:else}
          <li role="presentation">
            <ul role="group" aria-label={entry.heading} data-slot="command-group">
              <li role="presentation" aria-hidden="true" data-slot="command-label" class={selectLabelClassName}>{entry.heading}</li>
              {#each entry.options as option (option.value)}{@render optionRow(option)}{/each}
            </ul>
          </li>
        {/if}
      {/each}
    </ul>
  {/if}
  {#if options.length === 0}<p data-slot="command-empty" role="status" class={comboboxEmptyClassName}>{emptyText}</p>{/if}
</div>
