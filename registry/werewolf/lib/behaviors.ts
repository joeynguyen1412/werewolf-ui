import * as React from "react"

export type BehaviorOrientation = "vertical" | "horizontal" | "both"
export type BehaviorDirection = "ltr" | "rtl"

export type MoveOptions = {
  orientation?: BehaviorOrientation
  loop?: boolean
  dir?: BehaviorDirection
  disabled?: (index: number) => boolean
  pageSize?: number
}

export type GridMoveOptions = {
  loop?: boolean
  dir?: BehaviorDirection
  disabled?: (index: number) => boolean
}

export type StepValueOptions = {
  min: number
  max: number
  step: number
  largeStep?: number
  dir?: BehaviorDirection
  orientation?: BehaviorOrientation
}

function direction(
  key: string,
  orientation: BehaviorOrientation,
  dir: BehaviorDirection,
): 1 | -1 | null {
  const horizontal = orientation !== "vertical"
  const vertical = orientation !== "horizontal"
  if (vertical && key === "ArrowDown") return 1
  if (vertical && key === "ArrowUp") return -1
  if (horizontal && key === "ArrowRight") return dir === "rtl" ? -1 : 1
  if (horizontal && key === "ArrowLeft") return dir === "rtl" ? 1 : -1
  return null
}

function firstEnabled(count: number, disabled?: (index: number) => boolean) {
  for (let index = 0; index < count; index += 1)
    if (!disabled?.(index)) return index
  return null
}

function lastEnabled(count: number, disabled?: (index: number) => boolean) {
  for (let index = count - 1; index >= 0; index -= 1)
    if (!disabled?.(index)) return index
  return null
}

function walk(
  from: number,
  count: number,
  step: 1 | -1,
  loop: boolean,
  disabled?: (index: number) => boolean,
) {
  let index = from
  for (let taken = 0; taken < count; taken += 1) {
    index += step
    if (index < 0 || index >= count) {
      if (!loop) return null
      index = (index + count) % count
    }
    if (!disabled?.(index)) return index
  }
  return null
}

export function moveIndex(
  current: number,
  count: number,
  key: string,
  options: MoveOptions = {},
): number | null {
  const {
    orientation = "vertical",
    loop = false,
    dir = "ltr",
    disabled,
    pageSize,
  } = options
  if (count <= 0) return null
  if (key === "Home") return firstEnabled(count, disabled) ?? current
  if (key === "End") return lastEnabled(count, disabled) ?? current
  if (key === "PageDown" || key === "PageUp") {
    if (pageSize === undefined) return null
    const target = Math.min(
      Math.max(current + (key === "PageDown" ? pageSize : -pageSize), 0),
      count - 1,
    )
    if (!disabled?.(target)) return target
    return (
      walk(target, count, key === "PageDown" ? -1 : 1, false, disabled) ??
      current
    )
  }
  const step = direction(key, orientation, dir)
  if (step === null) return null
  if (current < 0 || current >= count) {
    return (
      (step === 1
        ? firstEnabled(count, disabled)
        : lastEnabled(count, disabled)) ?? current
    )
  }
  return walk(current, count, step, loop, disabled) ?? current
}

export function moveGridIndex(
  current: number,
  count: number,
  columns: number,
  key: string,
  options: GridMoveOptions = {},
): number | null {
  const { loop = false, dir = "ltr", disabled } = options
  if (count <= 0 || columns <= 0) return null
  if (key === "Home") return firstEnabled(count, disabled) ?? current
  if (key === "End") return lastEnabled(count, disabled) ?? current
  const horizontal = direction(key, "horizontal", dir)
  const vertical = direction(key, "vertical", "ltr")
  if (horizontal === null && vertical === null) return null
  if (current < 0 || current >= count)
    return (horizontal ?? vertical) === 1
      ? (firstEnabled(count, disabled) ?? current)
      : (lastEnabled(count, disabled) ?? current)

  if (horizontal !== null)
    return walk(current, count, horizontal, loop, disabled) ?? current

  const step = vertical as 1 | -1
  const lastRowStart = Math.floor((count - 1) / columns) * columns
  let index = current
  for (let taken = 0; taken <= count; taken += 1) {
    const column = index % columns
    let next: number
    if (step === 1) {
      if (index + columns < count) next = index + columns
      else if (index < lastRowStart) next = count - 1
      else if (loop) next = column
      else return current
    } else if (index - columns >= 0) next = index - columns
    else if (loop) next = Math.min(lastRowStart + column, count - 1)
    else return current
    index = next
    if (!disabled?.(index)) return index
  }
  return current
}

export function stepValue(
  value: number,
  key: string,
  options: StepValueOptions,
): number | null {
  const {
    min,
    max,
    step,
    largeStep,
    dir = "ltr",
    orientation = "horizontal",
  } = options
  const clamp = (next: number) => Math.min(Math.max(next, min), max)
  if (key === "Home") return min
  if (key === "End") return max
  if (key === "PageUp" || key === "PageDown") {
    if (largeStep === undefined) return null
    return clamp(value + (key === "PageUp" ? largeStep : -largeStep))
  }
  const sign = direction(key, orientation, dir)
  if (sign === null) return null
  return clamp(value + sign * step)
}

export type RovingFocusOptions = {
  count: number
  orientation?: BehaviorOrientation
  loop?: boolean
  dir?: BehaviorDirection
  disabled?: (index: number) => boolean
  defaultIndex?: number
  onEscape?: (event: React.KeyboardEvent<HTMLElement>) => void
}

export function useRovingFocus({
  count,
  orientation = "horizontal",
  loop = true,
  dir = "ltr",
  disabled,
  defaultIndex = 0,
  onEscape,
}: RovingFocusOptions) {
  const [active, setActive] = React.useState(defaultIndex)
  const elements = React.useRef(new Map<number, HTMLElement>())
  const firstIndex = firstEnabled(count, disabled) ?? 0
  const activeIndex =
    active >= 0 && active < count && !disabled?.(active) ? active : firstIndex

  const getItemProps = (index: number) => ({
    tabIndex: index === activeIndex ? 0 : -1,
    ref: (element: HTMLElement | null) => {
      if (element) elements.current.set(index, element)
      else elements.current.delete(index)
    },
    onFocus: () => setActive(index),
    onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
      if (event.key === "Escape" && onEscape) {
        onEscape(event)
        return
      }
      const next = moveIndex(index, count, event.key, {
        orientation,
        loop,
        dir,
        disabled,
      })
      if (next === null) return
      event.preventDefault()
      setActive(next)
      elements.current.get(next)?.focus()
    },
  })

  return { activeIndex, setActiveIndex: setActive, getItemProps }
}

export type ListNavigationItem = { value: string }

export type ListNavigationOptions = {
  items: readonly ListNavigationItem[]
  highlighted: string | null | undefined
  onHighlight: (value: string) => void
  loop?: boolean
  orientation?: BehaviorOrientation
  homeEnd?: boolean
  getId?: (value: string) => string
}

export function useListNavigation({
  items,
  highlighted,
  onHighlight,
  loop = false,
  orientation = "vertical",
  homeEnd = true,
  getId,
}: ListNavigationOptions) {
  const baseId = React.useId()
  const idOf = (value: string) =>
    getId?.(value) ??
    `${baseId}_${items.findIndex((item) => item.value === value)}`
  const current = items.findIndex((item) => item.value === highlighted)

  const onKeyDown = (event: { key: string; preventDefault: () => void }) => {
    if (!homeEnd && (event.key === "Home" || event.key === "End")) return false
    const isNavigation =
      event.key === "Home" ||
      event.key === "End" ||
      direction(event.key, orientation, "ltr") !== null
    if (!isNavigation) return false
    event.preventDefault()
    const next = moveIndex(current, items.length, event.key, {
      orientation,
      loop,
    })
    if (next !== null && items[next]) onHighlight(items[next].value)
    return true
  }

  const getOptionProps = (
    value: string,
    state: { selected?: boolean } = {},
  ) => ({
    id: idOf(value),
    "aria-selected": state.selected ?? value === highlighted,
    "data-highlighted": value === highlighted ? "" : undefined,
  })

  return {
    onKeyDown,
    getOptionProps,
    activeDescendant:
      current === -1 || highlighted == null ? undefined : idOf(highlighted),
  }
}

export type TypeaheadOptions = {
  getLabel: (index: number) => string
  count: number
  onMatch: (index: number) => void
  timeout?: number
}

export function matchTypeahead(
  buffer: string,
  current: number,
  count: number,
  getLabel: (index: number) => string,
): number | null {
  if (!buffer || count <= 0) return null
  const query = buffer.toLowerCase()
  const cycling =
    query.length > 1 && [...query].every((character) => character === query[0])
  const needle = cycling ? query[0] : query
  const start =
    query.length === 1 || cycling ? current + 1 : Math.max(current, 0)
  for (let offset = 0; offset < count; offset += 1) {
    const index = (start + offset + count) % count
    if (getLabel(index).toLowerCase().startsWith(needle)) return index
  }
  return null
}

export function useTypeahead({
  getLabel,
  count,
  onMatch,
  timeout = 500,
}: TypeaheadOptions) {
  const state = React.useRef({ buffer: "", at: 0 })

  const onKeyDown = (
    event: {
      key: string
      ctrlKey?: boolean
      metaKey?: boolean
      altKey?: boolean
      preventDefault: () => void
    },
    current: number,
  ) => {
    if (
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.key.length !== 1
    )
      return false
    const now = Date.now()
    if (now - state.current.at > timeout) state.current.buffer = ""
    if (event.key === " " && state.current.buffer === "") return false
    state.current = { buffer: state.current.buffer + event.key, at: now }
    const match = matchTypeahead(
      state.current.buffer,
      current,
      count,
      getLabel,
    )
    if (match === null) return false
    event.preventDefault()
    onMatch(match)
    return true
  }

  const reset = () => {
    state.current = { buffer: "", at: 0 }
  }
  const active = () => state.current.buffer !== "" && Date.now() - state.current.at <= timeout

  return { onKeyDown, reset, active }
}
