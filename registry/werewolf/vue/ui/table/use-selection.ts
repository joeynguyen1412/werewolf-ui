import { inject } from "vue"

import { tableSelectionKey } from "."

export function useTableSelection(part: string) {
  const selection = inject(tableSelectionKey, null)
  if (!selection) throw new Error(`${part} must be inside a TableSelection`)
  return selection
}
