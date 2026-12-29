// What the app around a ColorPicker passes in its scenarios. The unit suites and the browser scenes share it.
import type { ScenarioApp } from "./scenario-app"

type Props = Record<string, unknown>

/** The ColorPicker props the app holds. value and open are controlled only when the scenario mounts with them. */
export function colorPickerProps(held: Props, initial: Props) {
  const passed: Props = {}
  for (const key of [
    "value",
    "defaultValue",
    "open",
    "defaultOpen",
    "disabled",
    "invalid",
    "name",
    "swatches",
    "hexError",
    "variant",
  ]) {
    if (key in held && ((key !== "value" && key !== "open") || key in initial)) {
      passed[key] = held[key] ?? undefined
    }
  }
  return passed
}

/** Records a color change and optionally moves focus elsewhere when the scenario asks to test callback focus. */
export function handleColorChange(held: Props, app: ScenarioApp, value: string) {
  app.change("value", value)
  if (held.focusOnChange) document.getElementById("next")?.focus()
}
