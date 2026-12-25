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
