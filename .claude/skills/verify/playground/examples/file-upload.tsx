import { useState } from "react"
import { FileUpload, type FileUploadItem } from "@/registry/werewolf/ui/file-upload"
import { fileUploadProps, handleFileUploadChange } from "../../../../../apps/docs/test/helpers/file-upload-app"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

export default function Scene() {
  const scene = window as unknown as { scenarioProps?: Record<string, unknown>; scenarioApp?: ReturnType<typeof createScenarioApp>; set: (props: object) => void }
  const [initial] = useState(() => scene.scenarioProps ?? {})
  const [held, setHeld] = useState<Record<string, unknown>>(initial)
  scene.set = (next) => setHeld((current) => ({ ...current, ...next }))
  const app = (scene.scenarioApp ??= createScenarioApp((next) => scene.set(next)))
  return (
    <form onSubmit={(event) => event.preventDefault()} className="max-w-lg">
      {held.mounted !== false && (
        <FileUpload
          {...fileUploadProps(held, initial)}
          onValueChange={(items: FileUploadItem[]) => handleFileUploadChange(app, items)}
          onFilesAdd={(items: FileUploadItem[]) => app.change("filesAdd", items.map((item) => item.name))}
          onRemove={(item: FileUploadItem) => app.change("remove", item.id)}
          onRetry={held.onRetry ? (item: FileUploadItem) => app.change("retry", item.id) : undefined}
        />
      )}
      <button type="button" id="next">
        Next
      </button>
      <p id="outside" style={{ marginTop: 120 }}>
        Outside
      </p>
    </form>
  )
}
