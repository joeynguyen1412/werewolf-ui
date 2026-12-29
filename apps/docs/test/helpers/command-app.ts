// What the app around a Command or CommandDialog passes in its scenarios. The unit suites and the browser scenes share
// it, so it imports nothing but types.
import type { ScenarioApp } from "./scenario-app"

export type CommandItemData = {
  value: string
  label: string
  text?: string
  keywords?: string[]
  shortcut?: string
  disabled?: boolean
  group?: string
}
type Props = Record<string, unknown>

/** The Command props the app holds. search is controlled only when the scenario mounts with it. */
export function commandProps(held: Props, initial: Props) {
  const passed: Props = {}
  for (const key of ["search", "defaultSearch", "loop"]) {
    if (key in held && (key in initial || key === "loop")) passed[key] = held[key] ?? undefined
  }
  return passed
}

/** The CommandDialog props the app holds. open is controlled only when the scenario mounts with it. */
export function dialogProps(held: Props, initial: Props) {
  const passed: Props = {}
  for (const key of ["open", "defaultOpen"]) {
    if (key in held && key in initial) passed[key] = held[key] ?? undefined
  }
  return passed
}

/** The items as written: those under no heading first, then each group. */
export function grouped(items: CommandItemData[]) {
  const headings = [...new Set(items.flatMap(item => (item.group ? [item.group] : [])))]
  return {
    loose: items.filter(item => !item.group),
    groups: headings.map(heading => ({ heading, items: items.filter(item => item.group === heading) })),
  }
}

/** The app's own onKeyDown on Command: keeps the keys the scenario lists in keep. */
export function keepKeys(held: Props, event: { key: string; preventDefault: () => void }) {
  if ((held.keep as string[] | undefined)?.includes(event.key)) event.preventDefault()
}

/** On the container around Command: whether Command kept Enter or Escape or left it to the owner. */
export function recordKey(app: ScenarioApp, event: { key: string; defaultPrevented: boolean }) {
  if (event.key === "Enter" || event.key === "Escape") app.change(event.key, event.defaultPrevented ? "kept" : "left")
}
