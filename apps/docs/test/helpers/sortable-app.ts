// The list every SortableList scenario starts from. The unit suites and the browser scenes share it.
export type SortableRow = { value: string; label: string; disabled?: boolean; height?: number; field?: boolean }

export type SortableHeld = {
  items?: SortableRow[]
  value?: string[]
  defaultValue?: string[]
  uncontrolled?: boolean
  disabled?: boolean
  mounted?: boolean
}

export const sortableStart = {
  items: ["Alpha", "Beta", "Gamma", "Delta"].map((label, index) => ({ value: "abcd"[index], label })) as SortableRow[],
  value: ["a", "b", "c", "d"],
}

/** Sends Escape to the page and says whether something took it for itself. */
export function escapeTaken(): boolean {
  const event = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })
  document.body.dispatchEvent(event)
  return event.defaultPrevented
}

export const press = (target: Element, type: "pointerdown" | "keydown", key?: string) =>
  target.dispatchEvent(type === "keydown" ? new KeyboardEvent(type, { key, bubbles: true, cancelable: true }) : new MouseEvent(type, { bubbles: true, button: 0 }))
