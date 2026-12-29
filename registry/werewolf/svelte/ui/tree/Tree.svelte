<script lang="ts">
  import { setContext, type Snippet } from "svelte"
  import IconCheck from "@tabler/icons-svelte-runes/icons/check"
  import IconChevronRight from "@tabler/icons-svelte-runes/icons/chevron-right"
  import IconMinus from "@tabler/icons-svelte-runes/icons/minus"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { labelledName, useAgentControl, type AgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { orderedParts } from "@/registry/werewolf/svelte/ui/combobox"
  import TreeBranch from "./TreeBranch.svelte"
  import {
    checkState,
    collectTree,
    matchTypeahead,
    moveRow,
    nextSelection,
    selectRange,
    toggleChecked,
    treeCheckboxClassName,
    treeClassName,
    treeContentClassName,
    treeIconClassName,
    treeItemClassName,
    treeItemSizeClassNames,
    treeLabelClassName,
    treeLevelKey,
    treeToggleClassName,
    treeTrailingClassName,
    visibleValues,
    type SelectionMode,
    type TreeEntry,
    type TreeLevelContext,
    type TreeProps,
  } from "."

  let {
    selectionMode = "single",
    value = $bindable(),
    defaultValue = [],
    onValueChange,
    expanded = $bindable(),
    defaultExpanded = [],
    onExpandedChange,
    checkboxes = false,
    onAction,
    size = "md",
    class: className,
    children,
    ...rest
  }: TreeProps = $props()

  // The items, in the order their parts stand.
  const parts = orderedParts<TreeEntry>()
  setContext<TreeLevelContext>(treeLevelKey, { register: parts.register, moved: parts.moved })

  const baseId = $props.id()
  const mode = $derived<SelectionMode>(checkboxes ? "multiple" : selectionMode)

  // svelte-ignore state_referenced_locally
  let ownSelected = $state.raw<readonly string[]>(defaultValue)
  const selected = $derived(value ?? ownSelected)
  function setSelected(next: string[]) {
    const same = next.length === selected.length && next.every((item, index) => item === selected[index])
    if (same) return
    // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
    ownSelected = []
    value = next
    onValueChange?.(next)
  }
  // svelte-ignore state_referenced_locally
  let ownExpanded = $state.raw<readonly string[]>(defaultExpanded)
  const expandedList = $derived(expanded ?? ownExpanded)
  function setExpanded(next: string[]) {
    // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
    ownExpanded = []
    expanded = next
    onExpandedChange?.(next)
  }

  let focused = $state<string | null>(null)
  const rows = new Map<string, HTMLElement>()
  let anchor: string | null = null
  let typeahead = { buffer: "", at: 0 }

  const tree = $derived(collectTree(parts.list))
  const nodes = $derived(tree.nodes)
  const roots = $derived(tree.roots)
  const open = $derived(new Set(expandedList))
  const visible = $derived(visibleValues(nodes, roots, open))
  const visibleSet = $derived(new Set(visible))
  const isDisabled = (item: string) => nodes.get(item)?.disabled === true
  const enabled = $derived(visible.filter((item) => !isDisabled(item)))
  const selectedSet = $derived(new Set(selected))
  const active = $derived(
    focused !== null && visibleSet.has(focused) && !isDisabled(focused) ? focused : (enabled.find((item) => selectedSet.has(item)) ?? enabled[0] ?? null),
  )
  const keys = $derived([...nodes.keys()])
  const idOf = (item: string) => `${baseId}_${keys.indexOf(item)}`
  const labelOf = (item: string) => nodes.get(item)!.text

  function focusItem(item: string) {
    focused = item
    rows.get(item)?.focus()
  }
  function setOpen(item: string, next: boolean) {
    if (open.has(item) === next) return
    setExpanded(next ? [...expandedList, item] : expandedList.filter((entry) => entry !== item))
  }
  function resolveAnchor(item: string | null) {
    let current = item
    while (current !== null) {
      if (visibleSet.has(current)) return isDisabled(current) ? null : current
      current = nodes.get(current)?.parent ?? null
    }
    return null
  }
  function anchorFor(target: string, fallback: string | null = null) {
    const resolved = resolveAnchor(anchor ?? selected.at(-1) ?? fallback)
    anchor = resolved ?? target
    return resolved
  }
  function press(item: string, modifiers: { shiftKey?: boolean; metaKey?: boolean; ctrlKey?: boolean } = {}) {
    if (isDisabled(item)) return
    if (checkboxes) return setSelected(toggleChecked(nodes, selected, item))
    if (mode === "none") return
    const currentAnchor = modifiers.shiftKey ? anchorFor(item) : anchor
    setSelected(nextSelection(selected, item, { mode, items: enabled, anchor: currentAnchor, modifiers }))
    if (!modifiers.shiftKey) anchor = item
  }
  function select(item: string) {
    if (mode === "none" || isDisabled(item)) return
    anchor = item
    setSelected(mode === "single" ? [item] : enabled.filter((entry) => entry === item || selectedSet.has(entry)))
  }
  function extendTo(item: string, fallback?: string) {
    setSelected(selectRange(enabled, anchorFor(item, fallback), item))
  }

  function onKeydown(item: string, event: KeyboardEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    const node = nodes.get(item)!
    const index = visible.indexOf(item)
    const branch = node.children.length > 0
    const isOpen = open.has(item)
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
    const key = rtl && event.key === "ArrowLeft" ? "ArrowRight" : rtl && event.key === "ArrowRight" ? "ArrowLeft" : event.key

    if (key === "ArrowRight") {
      event.preventDefault()
      if (branch && !isOpen) setOpen(item, true)
      else if (branch) {
        const child = node.children.find((entry) => !isDisabled(entry))
        if (child) focusItem(child)
      }
      return
    }
    if (key === "ArrowLeft") {
      event.preventDefault()
      if (branch && isOpen) setOpen(item, false)
      else if (node.parent) focusItem(node.parent)
      return
    }
    if (key === "Enter") {
      event.preventDefault()
      if (!checkboxes && mode !== "none") select(item)
      onAction?.(item)
      return
    }
    if (key === " ") {
      event.preventDefault()
      const now = Date.now()
      if (!event.shiftKey && typeahead.buffer !== "" && now - typeahead.at <= 500) {
        typeahead = { buffer: typeahead.buffer + " ", at: now }
        const match = matchTypeahead(typeahead.buffer, index, visible.length, (entry) => labelOf(visible[entry]))
        if (match !== null) focusItem(visible[match])
      } else {
        press(item, { shiftKey: event.shiftKey })
      }
      return
    }
    if (key === "*") {
      event.preventDefault()
      const siblings = node.parent ? nodes.get(node.parent)!.children : roots
      const branches = siblings.filter((entry) => nodes.get(entry)!.children.length && !open.has(entry) && !isDisabled(entry))
      if (branches.length) setExpanded([...expandedList, ...branches])
      return
    }
    if (mode === "multiple" && !checkboxes && (event.ctrlKey || event.metaKey) && key.toLowerCase() === "a") {
      event.preventDefault()
      setSelected([...enabled])
      return
    }
    const next = moveRow(index, visible.length, key, (entry) => isDisabled(visible[entry]))
    if (next !== null) {
      event.preventDefault()
      if (next === index) return
      focusItem(visible[next])
      if (event.shiftKey && mode === "multiple" && !checkboxes) extendTo(visible[next], item)
      return
    }
    if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return
    const now = Date.now()
    if (now - typeahead.at > 500) typeahead.buffer = ""
    if (event.key === " " && typeahead.buffer === "") return
    typeahead = { buffer: typeahead.buffer + event.key, at: now }
    const match = matchTypeahead(typeahead.buffer, index, visible.length, (entry) => labelOf(visible[entry]))
    if (match === null) return
    event.preventDefault()
    focusItem(visible[match])
  }

  let root = $state<HTMLDivElement | null>(null)
  // An item an agent names by value or by label. Like a person, it reaches only the rows on screen.
  const agentItem = (name: unknown) => {
    const key = String(name)
    const item = nodes.has(key) ? key : keys.find((entry) => labelOf(entry) === key)
    if (item === undefined) throw new Error(`No item ${key}.`)
    if (!visible.includes(item)) throw new Error(`${key} is in a closed branch. Expand the branch first.`)
    if (isDisabled(item)) throw new Error(`${key} is disabled.`)
    return item
  }
  const agentBranch = (name: unknown) => {
    const item = agentItem(name)
    if (!nodes.get(item)!.children.length) throw new Error(`${String(name)} has no items under it.`)
    return item
  }
  useAgentControl(
    (): AgentControl => ({
      kind: "tree",
      name: () => (root ? labelledName(root) : "") || "tree",
      element: () => root,
      state: () => ({
        selectionMode: mode,
        ...(checkboxes ? { checkboxes: true } : {}),
        value: [...selected],
        expanded: [...expandedList],
        items: visible.map((item) => {
          const node = nodes.get(item)!
          return {
            value: item,
            label: labelOf(item),
            level: node.depth + 1,
            ...(node.children.length ? { expanded: open.has(item) } : {}),
            ...(checkboxes ? { checked: checkState(nodes, item, selectedSet) } : mode !== "none" ? { selected: selectedSet.has(item) } : {}),
            disabled: isDisabled(item),
          }
        }),
      }),
      actions: {
        expand: ({ value: name }) => setOpen(agentBranch(name), true),
        collapse: ({ value: name }) => setOpen(agentBranch(name), false),
        ...(mode === "none"
          ? {}
          : {
              select: ({ value: name }) => {
                const item = agentItem(name)
                if (!checkboxes) return select(item)
                if (checkState(nodes, item, selectedSet) !== true) setSelected(toggleChecked(nodes, selected, item))
              },
              deselect: ({ value: name }) => {
                const item = agentItem(name)
                if (!checkboxes) return setSelected(selected.filter((entry) => entry !== item))
                const state = checkState(nodes, item, selectedSet)
                if (state === false) return
                // A mixed branch checks everything on the first toggle, so it takes two to clear it.
                const all = state === "mixed" ? toggleChecked(nodes, selected, item) : selected
                setSelected(toggleChecked(nodes, all, item))
              },
            }),
        ...(onAction
          ? {
              activate: ({ value: name }) => {
                const item = agentItem(name)
                if (!checkboxes && mode !== "none") select(item)
                onAction?.(item)
              },
            }
          : {}),
      },
    }),
  )

  // What one row shows, from the item's place in the tree and the selection.
  function view(item: string) {
    const node = nodes.get(item)!
    const isSelected = !checkboxes && mode !== "none" && selectedSet.has(item)
    return { item, node, branch: node.children.length > 0, isOpen: open.has(item), checked: checkboxes ? checkState(nodes, item, selectedSet) : undefined, isSelected }
  }

  const row = (item: string) => (element: HTMLElement) => {
    rows.set(item, element)
    return () => {
      if (rows.get(item) === element) rows.delete(item)
    }
  }
</script>

{#snippet text(content: string | Snippet)}{#if typeof content === "function"}{@render content()}{:else}{content}{/if}{/snippet}

{#snippet treeRow(r: ReturnType<typeof view>)}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <div
    id={idOf(r.item)}
    role="treeitem"
    aria-level={r.node.depth + 1}
    aria-setsize={r.node.siblings}
    aria-posinset={r.node.position + 1}
    aria-expanded={r.branch ? r.isOpen : undefined}
    aria-selected={mode !== "none" && !checkboxes ? r.isSelected : undefined}
    aria-checked={r.checked}
    aria-disabled={r.node.disabled || undefined}
    tabindex={r.item === active ? 0 : -1}
    data-slot="tree-item"
    data-value={r.item}
    data-selected={r.isSelected || undefined}
    data-disabled={r.node.disabled || undefined}
    class={cn(treeItemClassName, treeItemSizeClassNames[size])}
    style={`padding-inline-start: calc(var(--spacing-xs) + ${r.node.depth} * var(--spacing-lg))`}
    onfocus={() => (focused = r.item)}
    onkeydown={(event) => onKeydown(r.item, event)}
    onclick={(event) => {
      if (!r.node.disabled) press(r.item, event)
    }}
    ondblclick={() => {
      if (!r.node.disabled) onAction?.(r.item)
    }}
    {@attach row(r.item)}
  >
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <span
      data-slot="tree-toggle"
      data-expanded={(r.branch && r.isOpen) || undefined}
      aria-hidden="true"
      class={treeToggleClassName}
      onclick={(event) => {
        if (!r.branch || r.node.disabled) return
        event.stopPropagation()
        setOpen(r.item, !r.isOpen)
        focused = r.item
      }}
    >
      {#if r.branch}<IconChevronRight size={16} />{/if}
    </span>
    <span data-slot="tree-content" class={treeContentClassName}>
      {#if checkboxes}
        <span data-slot="tree-checkbox" data-checked={String(r.checked)} aria-hidden="true" class={treeCheckboxClassName}>
          {#if r.checked === true}<IconCheck size={16} />{:else if r.checked === "mixed"}<IconMinus size={16} />{/if}
        </span>
      {/if}
      {#if r.node.icon}
        <span data-slot="tree-icon" data-selected={r.isSelected || undefined} data-disabled={r.node.disabled || undefined} aria-hidden="true" class={treeIconClassName}>{@render r.node.icon()}</span>
      {/if}
      <span data-slot="tree-label" class={treeLabelClassName}>{@render text(r.node.label)}</span>
      {#if r.node.trailing}<span data-slot="tree-trailing" class={treeTrailingClassName}>{@render text(r.node.trailing)}</span>{/if}
    </span>
  </div>
{/snippet}

<!-- Rows render in written order; the rows of each branch follow it inside a TreeBranch, which stays mounted while it closes. -->
{#snippet level(items: readonly string[])}
  {#each items as item (item)}
    {@render treeRow(view(item))}
    {#if nodes.get(item)!.children.length}
      <TreeBranch open={open.has(item)}>{@render level(nodes.get(item)!.children)}</TreeBranch>
    {/if}
  {/each}
{/snippet}

<div data-slot="tree" {...rest} bind:this={root} role="tree" aria-multiselectable={mode === "multiple" || undefined} data-size={size} class={cn(treeClassName, className)}>
  <span hidden {@attach parts.host}>{@render children?.()}</span>
  {@render level(roots)}
</div>
