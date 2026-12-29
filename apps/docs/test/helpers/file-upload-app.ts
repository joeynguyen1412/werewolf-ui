// What the app around a FileUpload passes in its scenarios. The unit suites and the browser scenes share it.
import type { FileUploadItem } from "@/registry/werewolf/ui/file-upload"
import type { ScenarioApp } from "./scenario-app"

type Props = Record<string, unknown>

/** The FileUpload props the app holds. `value` is controlled only when the scenario mounts with it. */
export function fileUploadProps(held: Props, initial: Props) {
  const passed: Props = {}
  for (const key of [
    "value",
    "defaultValue",
    "accept",
    "maxSize",
    "maxFiles",
    "multiple",
    "disabled",
    "invalid",
    "error",
    "hint",
    "size",
    "name",
    "inputId",
    "labels",
  ]) {
    if (key in held && (key !== "value" || key in initial)) {
      passed[key] = held[key] ?? undefined
    }
  }
  return passed
}

export function handleFileUploadChange(app: ScenarioApp, items: FileUploadItem[]) {
  app.change("value", items)
  app.change("ids", items.map((item) => item.id))
}
