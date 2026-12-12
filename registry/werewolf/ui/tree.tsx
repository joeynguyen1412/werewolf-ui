"use client"

import * as React from "react"
import { flushSync } from "react-dom"
import { IconCheck, IconChevronRight, IconMinus } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { labelledName, useAgentControl } from "@/registry/werewolf/lib/agent-control"
import { moveIndex, useTypeahead } from "@/registry/werewolf/lib/behaviors"
import { readDirection, useControllableState } from "@/registry/werewolf/lib/behaviors-state"
import { useSelection, type SelectionMode } from "@/registry/werewolf/lib/behaviors-selection"

type TreeSize = "sm" | "md"
type TreeName =
  | {
      "aria-label": string
    }
  | {
      "aria-labelledby": string
    }

export type TreeProps = Omit<React.ComponentPropsWithoutRef<"div">, "role" | "defaultValue" | "onChange" | "dir"> &
  TreeName & {
    /** none: items only expand and run onAction. single: one selected item. multiple: several, with Shift ranges. */
    selectionMode?: SelectionMode
    /** Selected item values. In single mode it holds at most one value. */
    value?: readonly string[]
    defaultValue?: readonly string[]
    onValueChange?: (value: string[]) => void
    /** Values of the open branches. */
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
  }

export type TreeItemProps = {
  value: string
  /** The visible name. Also the text typeahead matches, unless textValue is set. */
  label: React.ReactNode
  /** Text for typeahead when label is not plain text. */
  textValue?: string
  /** A 16px icon before the label, such as a folder or a file type. */
  icon?: React.ReactNode
  /** Content at the end of the row, such as a count or a Badge. */
  trailing?: React.ReactNode
  disabled?: boolean
  /** Nested TreeItems. An item with children is a branch that opens and closes. */
  children?: React.ReactNode
}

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
  "inline-flex size-4 shrink-0 items-center justify-center text-icon-secondary motion-safe:transition-transform duration-medium ease-standard rtl:-scale-x-100 data-expanded:rotate-90 rtl:data-expanded:-rotate-90"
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
  "starting:opacity-0 motion-safe:starting:h-0",
  "data-[state=closed]:animate-exit-collapse",
].join(" ")
export const treeIconClassName = "inline-flex shrink-0 items-center [&_svg]:text-icon-secondary data-selected:[&_svg]:text-icon-accent data-disabled:[&_svg]:text-icon-disabled"
export const treeLabelClassName = "min-w-0 flex-1 truncate"
export const treeTrailingClassName = "flex shrink-0 items-center gap-xs text-xs text-text-secondary"

// Keeps a closing branch mounted until its exit animation ends, so data-[state=closed]:animate-exit-collapse can play.
function usePresence(open: boolean, nodeRef: React.RefObject<HTMLElement | null>) {
  const [mounted, setMounted] = React.useState(open)
  if (open && !mounted) setMounted(true)

  React.useLayoutEffect(() => {
    if (open || !mounted) return
    const node = nodeRef.current
    const animation = node ? getComputedStyle(node).animationName : ""
    if (!node || !animation || animation === "none") {
      setMounted(false)
      return
    }
    const done = (event: AnimationEvent) => {
      if (event.target === node) setMounted(false)
    }
    node.addEventListener("animationend", done)
    node.addEventListener("animationcancel", done)
    return () => {
      node.removeEventListener("animationend", done)
      node.removeEventListener("animationcancel", done)
    }
  }, [open, mounted, nodeRef])

  return mounted
}

// The wrapper has no role, so the rows stay owned by the tree with their own aria-level. A closing branch is inert
// from its first frame: its rows leave the tab order and the accessibility tree while they shrink away.
function TreeBranch({ open, children }: { open: boolean; children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const mounted = usePresence(open, ref)
  const [settled, setSettled] = React.useState(false)
  if (!open && settled) setSettled(false)
  if (!mounted) return null
  return (
    <div
      ref={ref}
      data-slot="tree-group"
      data-state={open ? "open" : "closed"}
      data-settled={(open && settled) || undefined}
      inert={!open || undefined}
      className={treeGroupClassName}
      onTransitionEnd={(event) => {
        if (event.target === event.currentTarget && open) setSettled(true)
      }}
    >
      {children}
    </div>
  )
}

type TreeNode = {
  value: string
  props: TreeItemProps
  depth: number
  parent: string | null
  children: string[]
  /** Position among siblings, for aria-posinset. */
  position: number
  siblings: number
}

function textOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(textOf).join("")
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children)
  return ""
}

/** Reads nested TreeItems into one map in written order. */
export function collectTree(children: React.ReactNode): { nodes: Map<string, TreeNode>; roots: string[] } {
  const nodes = new Map<string, TreeNode>()
  const walk = (list: React.ReactNode, depth: number, parent: string | null): string[] => {
    const items = React.Children.toArray(list).filter(
      (child): child is React.ReactElement<TreeItemProps> => React.isValidElement<TreeItemProps>(child) && child.type === TreeItem
    )
    return items.map((item, position) => {
      const node: TreeNode = { value: item.props.value, props: item.props, depth, parent, children: [], position, siblings: items.length }
      nodes.set(node.value, node)
      node.children = walk(item.props.children, depth + 1, node.value)
      return node.value
    })
  }
  const roots = walk(children, 0, null)
  return { nodes, roots }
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
  const leaves = leavesOf(nodes, value).filter((leaf) => !nodes.get(leaf)!.props.disabled)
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
    if (node.props.disabled) return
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

function Tree({
  selectionMode = "single",
  value,
  defaultValue,
  onValueChange,
  expanded: expandedProp,
  defaultExpanded = [],
  onExpandedChange,
  checkboxes = false,
  onAction,
  size = "md",
  className,
  children,
  ...props
}: TreeProps) {
  const baseId = React.useId()
  const mode: SelectionMode = checkboxes ? "multiple" : selectionMode
  const { nodes, roots } = collectTree(children)
  const [expandedList, setExpanded] = useControllableState<readonly string[]>({
    value: expandedProp,
    defaultValue: defaultExpanded,
    onChange: onExpandedChange ? (next) => onExpandedChange([...next]) : undefined,
  })
  const expanded = new Set(expandedList)
  const visible = visibleValues(nodes, roots, expanded)
  const isDisabled = (item: string) => nodes.get(item)?.props.disabled === true
  const selection = useSelection({ mode, items: visible, value, defaultValue, onValueChange, isDisabled })
  const selectedSet = new Set(selection.selected)

  const [focused, setFocused] = React.useState<string | null>(null)
  const firstEnabled = visible.find((item) => !isDisabled(item)) ?? null
  const active = focused !== null && visible.includes(focused) && !isDisabled(focused) ? focused : (selection.selected.find((item) => visible.includes(item)) ?? firstEnabled)
  const rows = React.useRef(new Map<string, HTMLDivElement>())
  const idOf = (item: string) => `${baseId}_${[...nodes.keys()].indexOf(item)}`

  const focusItem = (item: string) => {
    setFocused(item)
    rows.current.get(item)?.focus()
  }
  const setOpen = (item: string, open: boolean) => {
    if (expanded.has(item) === open) return
    setExpanded(open ? [...expandedList, item] : expandedList.filter((entry) => entry !== item))
  }
  const press = (item: string, modifiers: { shiftKey?: boolean; metaKey?: boolean; ctrlKey?: boolean } = {}) => {
    if (isDisabled(item)) return
    if (checkboxes) selection.replace(toggleChecked(nodes, selection.selected, item))
    else selection.press(item, modifiers)
  }

  const treeRef = React.useRef<HTMLDivElement>(null)
  const labelOf = (item: string) => {
    const node = nodes.get(item)!
    return node.props.textValue ?? textOf(node.props.label)
  }
  // An item an agent names by value or by label. Like a person, it reaches only the rows on screen.
  const agentItem = (name: unknown) => {
    const key = String(name)
    const item = nodes.has(key) ? key : [...nodes.keys()].find((entry) => labelOf(entry) === key)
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
  useAgentControl({
    kind: "tree",
    name: () => (treeRef.current ? labelledName(treeRef.current) : "") || "tree",
    element: () => treeRef.current,
    state: () => ({
      selectionMode: mode,
      ...(checkboxes ? { checkboxes: true } : {}),
      value: [...selection.selected],
      expanded: [...expandedList],
      items: visible.map((item) => {
        const node = nodes.get(item)!
        return {
          value: item,
          label: labelOf(item),
          level: node.depth + 1,
          ...(node.children.length ? { expanded: expanded.has(item) } : {}),
          ...(checkboxes ? { checked: checkState(nodes, item, selectedSet) } : mode !== "none" ? { selected: selectedSet.has(item) } : {}),
          disabled: isDisabled(item),
        }
      }),
    }),
    actions: {
      expand: ({ value: name }) => {
        const item = agentBranch(name)
        flushSync(() => setOpen(item, true))
      },
      collapse: ({ value: name }) => {
        const item = agentBranch(name)
        flushSync(() => setOpen(item, false))
      },
      ...(mode === "none"
        ? {}
        : {
            select: ({ value: name }) => {
              const item = agentItem(name)
              if (!checkboxes) return flushSync(() => selection.select(item))
              if (checkState(nodes, item, selectedSet) !== true) flushSync(() => selection.replace(toggleChecked(nodes, selection.selected, item)))
            },
            deselect: ({ value: name }) => {
              const item = agentItem(name)
              if (!checkboxes) return flushSync(() => selection.deselect(item))
              const state = checkState(nodes, item, selectedSet)
              if (state === false) return
              // A mixed branch checks everything on the first toggle, so it takes two to clear it.
              const all = state === "mixed" ? toggleChecked(nodes, selection.selected, item) : selection.selected
              flushSync(() => selection.replace(toggleChecked(nodes, all, item)))
            },
          }),
      ...(onAction
        ? {
            activate: ({ value: name }) => {
              const item = agentItem(name)
              flushSync(() => {
                if (!checkboxes && mode !== "none") selection.select(item)
              })
              onAction(item)
            },
          }
        : {}),
    },
  })

  const typeahead = useTypeahead({
    count: visible.length,
    getLabel: (index) => {
      const node = nodes.get(visible[index])!
      return node.props.textValue ?? textOf(node.props.label)
    },
    onMatch: (index) => focusItem(visible[index]),
  })

  const onKeyDown = (item: string, event: React.KeyboardEvent<HTMLDivElement>) => {
    const node = nodes.get(item)!
    const index = visible.indexOf(item)
    const branch = node.children.length > 0
    const open = expanded.has(item)
    const rtl = readDirection(event.currentTarget) === "rtl"
    const key = rtl && event.key === "ArrowLeft" ? "ArrowRight" : rtl && event.key === "ArrowRight" ? "ArrowLeft" : event.key

    if (key === "ArrowRight") {
      event.preventDefault()
      if (branch && !open) setOpen(item, true)
      else if (branch) {
        const child = node.children.find((entry) => !isDisabled(entry))
        if (child) focusItem(child)
      }
      return
    }
    if (key === "ArrowLeft") {
      event.preventDefault()
      if (branch && open) setOpen(item, false)
      else if (node.parent) focusItem(node.parent)
      return
    }
    if (key === "Enter") {
      event.preventDefault()
      if (!checkboxes && mode !== "none") selection.select(item)
      onAction?.(item)
      return
    }
    if (key === " ") {
      event.preventDefault()
      press(item, { shiftKey: event.shiftKey })
      return
    }
    if (key === "*") {
      event.preventDefault()
      const siblings = node.parent ? nodes.get(node.parent)!.children : roots
      const branches = siblings.filter((entry) => nodes.get(entry)!.children.length && !expanded.has(entry))
      if (branches.length) setExpanded([...expandedList, ...branches])
      return
    }
    if (mode === "multiple" && !checkboxes && (event.ctrlKey || event.metaKey) && key.toLowerCase() === "a") {
      event.preventDefault()
      selection.selectAll()
      return
    }
    const next = moveIndex(index, visible.length, key, { orientation: "vertical", disabled: (entry) => isDisabled(visible[entry]) })
    if (next !== null) {
      event.preventDefault()
      if (next === index) return
      focusItem(visible[next])
      if (event.shiftKey && mode === "multiple" && !checkboxes) selection.extendTo(visible[next])
      return
    }
    typeahead.onKeyDown(event, index)
  }

  const renderRow = (item: string) => {
    const node = nodes.get(item)!
    const { label, icon, trailing, disabled } = node.props
    const branch = node.children.length > 0
    const open = expanded.has(item)
    const checked = checkboxes ? checkState(nodes, item, selectedSet) : undefined
    const selected = !checkboxes && mode !== "none" && selectedSet.has(item)
    return (
      <div
        key={item}
        ref={(element) => {
          if (element) rows.current.set(item, element)
          else rows.current.delete(item)
        }}
        id={idOf(item)}
        role="treeitem"
        aria-level={node.depth + 1}
        aria-setsize={node.siblings}
        aria-posinset={node.position + 1}
        aria-expanded={branch ? open : undefined}
        aria-selected={mode !== "none" && !checkboxes ? selected : undefined}
        aria-checked={checked}
        aria-disabled={disabled || undefined}
        tabIndex={item === active ? 0 : -1}
        data-slot="tree-item"
        data-value={item}
        data-selected={selected || undefined}
        data-disabled={disabled || undefined}
        className={cn(treeItemClassName, treeItemSizeClassNames[size])}
        // Each level steps in by spacing-lg, past the toggle of its parent.
        style={{ paddingInlineStart: `calc(var(--spacing-xs) + ${node.depth} * var(--spacing-lg))` }}
        onFocus={() => setFocused(item)}
        onKeyDown={(event) => onKeyDown(item, event)}
        onClick={(event) => {
          if (disabled) return
          press(item, event)
        }}
        onDoubleClick={() => {
          if (!disabled) onAction?.(item)
        }}
      >
        <span
          data-slot="tree-toggle"
          data-expanded={(branch && open) || undefined}
          aria-hidden="true"
          className={treeToggleClassName}
          onClick={(event) => {
            if (!branch || disabled) return
            event.stopPropagation()
            setOpen(item, !open)
            setFocused(item)
          }}
        >
          {branch && <IconChevronRight size={16} />}
        </span>
        <span data-slot="tree-content" className={treeContentClassName}>
          {checkboxes && (
            <span data-slot="tree-checkbox" data-checked={String(checked)} aria-hidden="true" className={treeCheckboxClassName}>
              {checked === true && <IconCheck size={16} />}
              {checked === "mixed" && <IconMinus size={16} />}
            </span>
          )}
          {icon && (
            <span data-slot="tree-icon" data-selected={selected || undefined} data-disabled={disabled || undefined} aria-hidden="true" className={treeIconClassName}>
              {icon}
            </span>
          )}
          <span data-slot="tree-label" className={treeLabelClassName}>
            {label}
          </span>
          {trailing && (
            <span data-slot="tree-trailing" className={treeTrailingClassName}>
              {trailing}
            </span>
          )}
        </span>
      </div>
    )
  }
  // Rows render in written order; the rows of each branch follow it inside a TreeBranch, which stays mounted while it closes.
  const renderLevel = (items: readonly string[]): React.ReactNode =>
    items.map((item) => {
      const children = nodes.get(item)!.children
      if (!children.length) return renderRow(item)
      return (
        <React.Fragment key={item}>
          {renderRow(item)}
          <TreeBranch open={expanded.has(item)}>{renderLevel(children)}</TreeBranch>
        </React.Fragment>
      )
    })

  return (
    <div
      ref={treeRef}
      role="tree"
      aria-multiselectable={mode === "multiple" || undefined}
      data-slot="tree"
      data-size={size}
      className={cn(treeClassName, className)}
      {...props}
    >
      {renderLevel(roots)}
    </div>
  )
}

/** One item of a Tree. It renders nothing on its own: the Tree reads it, with any nested TreeItems, into rows. */
function TreeItem(_props: TreeItemProps): React.ReactElement | null {
  return null
}

export { Tree, TreeItem }
