export type RovingOptions = {
  /** The items the keys move between, inside the group: `[role=tab]`. Disabled items are skipped. */
  items: string
  orientation?: "horizontal" | "vertical" | "both"
  /** Past the last item comes the first again. */
  loop?: boolean
  dir?: "ltr" | "rtl"
}

/**
 * One Tab stop for a group of items (tabs, radios, toggles), moved through with the arrow keys, Home and End. Call it
 * from the group's keydown; it moves focus and returns the item it moved to, or null when the key is not one of them.
 * Items of a group nested inside this one are left alone.
 */
export function rovingKeydown(event: KeyboardEvent, group: HTMLElement, { items, orientation = "horizontal", loop = true, dir }: RovingOptions): HTMLElement | null {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return null
  const target = event.target as HTMLElement
  const list = [...group.querySelectorAll<HTMLElement>(items)].filter(
    (item) => !item.hasAttribute("disabled") && item.getAttribute("aria-disabled") !== "true" && item.closest(`[data-roving-group]`) === group,
  )
  const index = list.indexOf(target)
  if (index < 0) return null
  const rtl = (dir ?? getComputedStyle(group).direction) === "rtl"
  const next = rtl ? "ArrowLeft" : "ArrowRight"
  const previous = rtl ? "ArrowRight" : "ArrowLeft"
  const forward = (orientation !== "vertical" && event.key === next) || (orientation !== "horizontal" && event.key === "ArrowDown")
  const back = (orientation !== "vertical" && event.key === previous) || (orientation !== "horizontal" && event.key === "ArrowUp")
  let to = -1
  if (forward) to = index + 1 < list.length ? index + 1 : loop ? 0 : index
  else if (back) to = index > 0 ? index - 1 : loop ? list.length - 1 : index
  else if (event.key === "Home") to = 0
  else if (event.key === "End") to = list.length - 1
  if (to < 0) return null
  event.preventDefault()
  list[to].focus()
  return list[to]
}
