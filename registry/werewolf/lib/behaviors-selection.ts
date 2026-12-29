import * as React from "react"

import { useControllableState } from "@/registry/werewolf/lib/behaviors-state"

export type SelectionMode = "none" | "single" | "multiple"

export type SelectionModifiers = { shiftKey?: boolean; metaKey?: boolean; ctrlKey?: boolean }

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
  {
    mode,
    items,
    anchor,
    modifiers = {},
    required = false,
  }: { mode: SelectionMode; items: readonly string[]; anchor: string | null; modifiers?: SelectionModifiers; required?: boolean }
): string[] {
  if (mode === "none") return [...selected]
  if (mode === "single") {
    if (selected.length === 1 && selected[0] === target) return required ? [target] : []
    return [target]
  }
  if (modifiers.shiftKey) {
    const range = selectRange(items, anchor, target)
    if (!(modifiers.metaKey || modifiers.ctrlKey)) return range
    const merged = new Set([...selected, ...range])
    return items.filter((item) => merged.has(item))
  }
  if (selected.includes(target)) {
    if (required && selected.length === 1) return [...selected]
    return selected.filter((value) => value !== target)
  }
  const merged = new Set([...selected, target])
  return items.filter((item) => merged.has(item))
}

export type SelectionOptions = {
  mode?: SelectionMode
  /** Selectable values in display order. Range selection and select all follow this order. */
  items: readonly string[]
  value?: readonly string[]
  defaultValue?: readonly string[]
  onValueChange?: (value: string[]) => void
  /** Keeps at least one value selected. */
  required?: boolean
  isDisabled?: (value: string) => boolean
  /** Maps a hidden anchor (such as a node inside a collapsed branch) to a visible fallback. */
  resolveAnchor?: (value: string) => string | null
}

/**
 * Selection state for lists, trees and grids: single or multiple, Shift ranges from an anchor, Ctrl or Cmd to add to a
 * range, select all and clear. Works controlled (`value`) or not (`defaultValue`).
 */
export function useSelection({
  mode = "single",
  items,
  value,
  defaultValue = [],
  onValueChange,
  required = false,
  isDisabled,
  resolveAnchor,
}: SelectionOptions) {
  const [selected, setSelected] = useControllableState<readonly string[]>({
    value,
    defaultValue,
    onChange: onValueChange ? (next) => onValueChange([...next]) : undefined,
  })
  const anchor = React.useRef<string | null>(null)
  const enabled = isDisabled ? items.filter((item) => !isDisabled(item)) : items
  const set = new Set(selected)

  const commit = (next: string[]) => {
    const same = next.length === selected.length && next.every((item, index) => item === selected[index])
    if (!same) setSelected(next)
  }

  const anchorFor = (target: string, fallback: string | null = null) => {
    const raw = anchor.current ?? selected[selected.length - 1] ?? fallback
    const resolved = raw !== null && !enabled.includes(raw) && resolveAnchor ? resolveAnchor(raw) : raw
    anchor.current = resolved ?? target
    return resolved
  }

  const press = (target: string, modifiers: SelectionModifiers = {}) => {
    if (mode === "none" || isDisabled?.(target)) return
    const currentAnchor = modifiers.shiftKey ? anchorFor(target) : anchor.current
    commit(nextSelection(selected, target, { mode, items: enabled, anchor: currentAnchor, modifiers, required }))
    if (!modifiers.shiftKey) anchor.current = target
  }

  return {
    selected: selected as readonly string[],
    isSelected: (target: string) => set.has(target),
    /** A click or Space on an item. Reads Shift, Ctrl and Cmd from the event. */
    press,
    select: (target: string) => {
      if (mode === "none" || isDisabled?.(target)) return
      anchor.current = target
      commit(mode === "single" ? [target] : enabled.filter((item) => item === target || set.has(item)))
    },
    deselect: (target: string) => {
      if (required && selected.length === 1 && selected[0] === target) return
      commit(selected.filter((item) => item !== target))
    },
    /** Shift with an arrow key: extends the range from the anchor to `target`. */
    extendTo: (target: string, fallback?: string) => {
      if (mode !== "multiple") return press(target)
      commit(selectRange(enabled, anchorFor(target, fallback), target))
    },
    selectAll: () => {
      if (mode === "multiple") commit([...enabled])
    },
    clear: () => {
      if (!required) commit([])
      anchor.current = null
    },
    replace: (next: readonly string[]) => commit([...next]),
  }
}
