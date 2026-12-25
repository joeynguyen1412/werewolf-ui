// What the app around a Combobox passes in its scenarios. The unit suites and the browser scenes share it, so it imports
// nothing but types.
import type { ScenarioApp } from "./scenario-app"

export type Item = { value: string; label: string; text?: string; disabled?: boolean; group?: string }
type Props = Record<string, unknown>

/** The Combobox props the app holds. value and open are controlled only when the scenario mounts with them. */
export function comboboxProps(held: Props, initial: Props) {
  const passed: Props = {}
  for (const key of ["value", "defaultValue", "open", "defaultOpen", "disabled", "name"]) {
    if (key in held && (key in initial || key === "disabled")) passed[key] = held[key] ?? undefined
  }
  return passed
}

/** The options as written: those under no heading first, then each group. */
export function grouped(items: Item[]) {
  const headings = [...new Set(items.flatMap(item => (item.group ? [item.group] : [])))]
  return {
    loose: items.filter(item => !item.group),
    groups: headings.map(heading => ({ heading, items: items.filter(item => item.group === heading) })),
  }
}

/** The app's own onKeyDown on the field: keeps the keys the scenario lists in keep. */
export function keepKeys(held: Props, event: { key: string; preventDefault: () => void }) {
  if ((held.keep as string[] | undefined)?.includes(event.key)) event.preventDefault()
}

/** The app's own click and input handlers on the field, when the scenario mounts with listen. */
export function hear(held: Props, app: ScenarioApp, prop: "click" | "input", value = "heard") {
  if (held.listen) app.change(prop, value)
}

/** On the form around the field: whether the component kept Enter or Escape or left it to the page. */
export function recordKey(app: ScenarioApp, event: { key: string; defaultPrevented: boolean }) {
  if (event.key === "Enter" || event.key === "Escape") app.change(event.key, event.defaultPrevented ? "kept" : "left")
}
