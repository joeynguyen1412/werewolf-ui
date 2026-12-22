import { getContext } from "svelte"

import { fieldKey, type FieldContext, type FieldPart } from "."

/**
 * Whether a FieldDescription or FieldError has text, read from the element that holds its children, since a snippet
 * can't be read before it renders. It starts true, so a message rendered on the server shows before the page runs. While
 * it has text, the part registers with its Field, which links it to the control.
 */
export function useFieldText(part: FieldPart) {
  const field = getContext<FieldContext | undefined>(fieldKey)
  if (!field) throw new Error(`Field${part === "error" ? "Error" : "Description"} must be inside a Field`)
  let holder = $state<HTMLElement | null>(null)
  let shown = $state(true)

  $effect(() => {
    const element = holder
    if (!element) return
    const update = () => (shown = (element.textContent ?? "").trim() !== "")
    update()
    const observer = new MutationObserver(update)
    observer.observe(element, { characterData: true, childList: true, subtree: true })
    return () => observer.disconnect()
  })
  $effect(() => {
    if (shown) return field.register(part)
  })

  return {
    field,
    get shown() {
      return shown
    },
    /** Pass to the element that holds the children: bind it with {@attach}. */
    hold: (element: HTMLElement) => {
      holder = element
      return () => {
        if (holder === element) holder = null
      }
    },
  }
}
