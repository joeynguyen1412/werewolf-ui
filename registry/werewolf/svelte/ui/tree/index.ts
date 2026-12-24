import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"

export { default as Tree } from "./Tree.svelte"
export { default as TreeItem } from "./TreeItem.svelte"

export type TreeSize = "sm" | "md"
export type SelectionMode = "none" | "single" | "multiple"

export type TreeProps = Omit<HTMLAttributes<HTMLDivElement>, "role" | "class" | "children" | "dir"> & {
  /** none: items only expand and run onAction. single: one selected item. multiple: several, with Shift ranges. */
  selectionMode?: SelectionMode
  /** Selected item values: bind it with bind:value, or pass it with onValueChange. In single mode it holds at most one value. */
  value?: readonly string[]
  defaultValue?: readonly string[]
  onValueChange?: (value: string[]) => void
  /** Values of the open branches: bind it with bind:expanded, or pass it with onExpandedChange. */
  expanded?: readonly string[]
  defaultExpanded?: readonly string[]
  onExpandedChange?: (expanded: string[]) => void
  /**
   * A check box on every item, for multiple selection. A branch is checked when all items under it are, and mixed when
   * some are; checking it checks everything under it.
   */
  checkboxes?: boolean
  /** Enter or a double click on an item, such as opening a file. */
  onAction?: (value: string) => void
  size?: TreeSize
  class?: ClassValue
  /** TreeItem parts. */
  children?: Snippet
}

export type TreeItemProps = {
  value: string
  /** The visible name. Also the text typeahead matches, unless textValue is set. */
  label: string | Snippet
  /** Text for typeahead when label is not plain text. */
  textValue?: string
  /** A 16px icon before the label, such as a folder or a file type. */
  icon?: Snippet
  /** Content at the end of the row, such as a count or a Badge. */
  trailing?: string | Snippet
  disabled?: boolean
  /** Nested TreeItems. An item with children is a branch that opens and closes. */
  children?: Snippet
}

/** What a TreeItem lists of itself, with the items nested in it, in the order they are drawn. */
export type TreeEntry = {
  value: string
  label: string | Snippet
  text: string
  icon?: Snippet
  trailing?: string | Snippet
  disabled: boolean
  children: TreeEntry[]
}
/** Where a TreeItem lists itself: the Tree, or the TreeItem it is nested in. */
export type TreeLevelContext = { register: (entry: () => TreeEntry, marker: () => Element | undefined) => () => void; moved: () => number }
export const treeLevelKey = Symbol("TreeLevel")

// Token bindings mirror components/tree.spec.json. Rows are flat siblings indented by spacing-lg per level, so the focus
// ring and the selected fill cover one row and never the rows under it. A selected row takes the muted accent pair.
export const treeClassName = "flex min-w-0 flex-col gap-2xs font-sans outline-hidden"
export const treeItemClassName = [
  "relative flex min-w-0 cursor-default select-none items-center gap-xs rounded-element pe-sm text-sm text-text-primary",
  "outline-hidden transition-control duration-fast ease-standard hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "data-selected:bg-accent-muted data-selected:text-text-on-muted",
  "data-disabled:pointer-events-none data-disabled:text-text-disabled data-disabled:[&_svg]:text-icon-disabled",
].join(" ")
export const treeItemSizeClassNames: Record<TreeSize, string> = {
  sm: "min-h-(--size-element-sm)",
  md: "min-h-(--size-element-md)",
}
export const treeToggleClassName =
  "inline-flex size-4 shrink-0 items-center justify-center text-icon-secondary transition-none motion-safe:transition-transform duration-medium ease-standard rtl:-scale-x-100 data-expanded:rotate-90 rtl:data-expanded:-rotate-90"
export const treeCheckboxClassName = [
  "inline-flex size-4 shrink-0 items-center justify-center rounded-inner border border-border-control bg-background-sunken shadow-inset",
  "transition-control duration-fast ease-standard [&_svg]:text-icon-on-accent",
  "data-[checked=true]:border-transparent data-[checked=true]:bg-accent data-[checked=true]:inset-shadow-none data-[checked=true]:glow-accent data-[checked=mixed]:border-transparent data-[checked=mixed]:bg-accent data-[checked=mixed]:inset-shadow-none data-[checked=mixed]:glow-accent",
  "in-data-disabled:border-transparent in-data-disabled:bg-background-disabled in-data-disabled:shadow-none in-data-disabled:inset-shadow-none",
].join(" ")
export const treeContentClassName = "flex min-w-0 flex-1 items-center gap-xs"
// The rows under an open branch sit in one generic wrapper that grows and shrinks like Collapsible, so the rows below
// move with it. It clips only while it moves: once open and settled it stops clipping, so a row's focus ring shows.
export const treeGroupClassName = [
  "flex min-w-0 flex-col gap-2xs overflow-hidden data-settled:overflow-visible",
  "[interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter",
  "not-data-initial:starting:opacity-0 motion-safe:not-data-initial:starting:h-0",
  "data-[state=closed]:animate-exit-collapse",
].join(" ")
export const treeIconClassName = "inline-flex shrink-0 items-center [&_svg]:text-icon-secondary data-selected:[&_svg]:text-icon-accent data-disabled:[&_svg]:text-icon-disabled"
export const treeLabelClassName = "min-w-0 flex-1 truncate"
export const treeTrailingClassName = "flex shrink-0 items-center gap-xs text-xs text-text-secondary"

export type TreeNode = {
  value: string
  label: string | Snippet
  text: string
  icon?: Snippet
  trailing?: string | Snippet
  disabled: boolean
  depth: number
  parent: string | null
  children: string[]
  /** Position among siblings, for aria-posinset. */
  position: number
  siblings: number
}

/** The listed items as one map in written order, parents before their children. */
export function collectTree(entries: TreeEntry[]): { nodes: Map<string, TreeNode>; roots: string[] } {
  const nodes = new Map<string, TreeNode>()
  const walk = (list: TreeEntry[], depth: number, parent: string | null): string[] =>
    list.map((entry, position) => {
      const node: TreeNode = { ...entry, depth, parent, children: [], position, siblings: list.length }
      nodes.set(node.value, node)
      node.children = walk(entry.children, depth + 1, node.value)
      return node.value
    })
  return { nodes, roots: walk(entries, 0, null) }
}

/** The rows on screen: every root, and the children of each open branch, depth first. */
export function visibleValues(nodes: Map<string, TreeNode>, roots: readonly string[], expanded: ReadonlySet<string>): string[] {
  const out: string[] = []
  const walk = (values: readonly string[]) => {
    for (const value of values) {
      out.push(value)
      const node = nodes.get(value)!
      if (node.children.length && expanded.has(value)) walk(node.children)
    }
  }
  walk(roots)
  return out
}

function leavesOf(nodes: Map<string, TreeNode>, value: string): string[] {
  const node = nodes.get(value)
  if (!node) return []
  if (!node.children.length) return [value]
  return node.children.flatMap((child) => leavesOf(nodes, child))
}

/** Check state of an item: a leaf is on or off, a branch is on when all its leaves are, mixed when some are. */
export function checkState(nodes: Map<string, TreeNode>, value: string, selected: ReadonlySet<string>): boolean | "mixed" {
  const leaves = leavesOf(nodes, value).filter((leaf) => !nodes.get(leaf)!.disabled)
  if (!leaves.length) return selected.has(value)
  const on = leaves.filter((leaf) => selected.has(leaf)).length
  return on === 0 ? false : on === leaves.length ? true : "mixed"
}

/** Checks or unchecks an item and everything under it, then marks each branch whose leaves are all checked. */
export function toggleChecked(nodes: Map<string, TreeNode>, selected: readonly string[], value: string): string[] {
  const set = new Set(selected)
  const turnOn = checkState(nodes, value, set) !== true
  const mark = (target: string) => {
    const node = nodes.get(target)!
    if (node.disabled) return
    if (turnOn) set.add(target)
    else set.delete(target)
    node.children.forEach(mark)
  }
  mark(value)
  for (const [key, node] of nodes) {
    if (!node.children.length) continue
    if (checkState(nodes, key, set) === true) set.add(key)
    else set.delete(key)
  }
  return [...nodes.keys()].filter((key) => set.has(key))
}

/** The values from `anchor` to `target`, inclusive, in the order of `items`. An unknown anchor selects only the target. */
export function selectRange(items: readonly string[], anchor: string | null, target: string): string[] {
  const end = items.indexOf(target)
  if (end === -1) return []
  const start = anchor === null ? -1 : items.indexOf(anchor)
  if (start === -1) return [target]
  const [low, high] = start <= end ? [start, end] : [end, start]
  return items.slice(low, high + 1)
}

/**
 * The next selection after a press on `target`. Single mode replaces the selection. Multiple mode toggles the target;
 * with Shift it selects the range from the anchor, added to the current selection when Ctrl or Cmd is held too.
 */
export function nextSelection(
  selected: readonly string[],
  target: string,
  { mode, items, anchor, modifiers = {} }: { mode: SelectionMode; items: readonly string[]; anchor: string | null; modifiers?: { shiftKey?: boolean; metaKey?: boolean; ctrlKey?: boolean } },
): string[] {
  if (mode === "none") return [...selected]
  if (mode === "single") return selected.length === 1 && selected[0] === target ? [] : [target]
  if (modifiers.shiftKey) {
    const range = selectRange(items, anchor, target)
    if (!(modifiers.metaKey || modifiers.ctrlKey)) return range
    const merged = new Set([...selected, ...range])
    return items.filter((item) => merged.has(item))
  }
  if (selected.includes(target)) return selected.filter((value) => value !== target)
  const merged = new Set([...selected, target])
  return items.filter((item) => merged.has(item))
}

/** Up and Down move one enabled row, Home and End go to the first and last; anything else is not a move. */
export function moveRow(current: number, count: number, key: string, disabled: (index: number) => boolean): number | null {
  if (count <= 0) return null
  const enabled = [...Array(count).keys()].filter((index) => !disabled(index))
  if (key === "Home") return enabled[0] ?? current
  if (key === "End") return enabled.at(-1) ?? current
  const step = key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : 0
  if (!step) return null
  if (current < 0 || current >= count) return (step === 1 ? enabled[0] : enabled.at(-1)) ?? current
  for (let index = current + step; index >= 0 && index < count; index += step) if (!disabled(index)) return index
  return current
}

/** The row whose label starts with what was typed, after the current one; one letter typed again cycles. */
export function matchTypeahead(buffer: string, current: number, count: number, getLabel: (index: number) => string): number | null {
  if (!buffer || count <= 0) return null
  const query = buffer.toLowerCase()
  const cycling = query.length > 1 && [...query].every((character) => character === query[0])
  const needle = cycling ? query[0] : query
  const start = query.length === 1 || cycling ? current + 1 : Math.max(current, 0)
  for (let offset = 0; offset < count; offset += 1) {
    const index = (start + offset + count) % count
    if (getLabel(index).toLowerCase().startsWith(needle)) return index
  }
  return null
}
