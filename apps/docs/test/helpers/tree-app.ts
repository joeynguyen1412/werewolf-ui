// What the app around a Tree passes in its scenarios. The unit suites and the browser scenes share it, so it imports
// nothing.

export type TreeItemData = {
  value: string
  label: string
  textValue?: string
  trailing?: string
  disabled?: boolean
  children?: TreeItemData[]
}

type Props = Record<string, unknown>

/** The Tree props the app holds. value and expanded are controlled only when the scenario mounts with them. */
export function treeProps(held: Props, initial: Props) {
  const passed: Props = {}
  for (const key of ["selectionMode", "checkboxes", "size", "defaultValue", "defaultExpanded"]) {
    if (key in held) passed[key] = held[key]
  }
  for (const key of ["value", "expanded"]) {
    if (key in held && key in initial) passed[key] = held[key]
  }
  return passed
}

/** jsdom does not inherit CSS `direction` from `[dir]`; mirror Chromium's `getComputedStyle(el).direction`. */
export function stubTreeDirection(): () => void {
  const style = window.getComputedStyle.bind(window)
  const original = window.getComputedStyle
  window.getComputedStyle = ((element: Element, pseudo?: string | null) => {
    const computed = style(element, pseudo)
    const dir = element.closest?.('[dir="rtl"], [dir="ltr"]')?.getAttribute("dir")
    if (!dir || computed.direction === dir) return computed
    return new Proxy(computed, {
      get(target, prop) {
        if (prop === "direction") return dir
        const value = Reflect.get(target, prop)
        return typeof value === "function" ? value.bind(target) : value
      },
    })
  }) as typeof window.getComputedStyle
  return () => {
    window.getComputedStyle = original
  }
}
