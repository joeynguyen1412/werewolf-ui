import { useState } from "react"
import { RichTextEditor, type RichTextToolbarItem } from "@/registry/werewolf/ui/rich-text-editor"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

type SceneProps = {
  value?: string
  defaultValue?: string
  placeholder?: string
  toolbar?: RichTextToolbarItem[] | false
  disabled?: boolean
  readOnly?: boolean
  maxLength?: number
  showCount?: boolean
  mounted?: boolean
  sendOnEnter?: boolean
}

export default function Scene() {
  const scene = window as unknown as { scenarioProps?: SceneProps; scenarioApp?: ReturnType<typeof createScenarioApp>; set: (props: object) => void }
  const [initial] = useState(() => scene.scenarioProps ?? {})
  const [held, setHeld] = useState<SceneProps>(initial)
  const [sent, setSent] = useState(0)
  scene.set = (next) => setHeld((current) => ({ ...current, ...next }))
  const app = (scene.scenarioApp ??= createScenarioApp((next) => scene.set(next)))
  const controlled = "value" in initial

  return (
    <form onSubmit={(event) => event.preventDefault()}>
      {held.mounted !== false && (
        <RichTextEditor
          aria-label="Notes"
          {...(controlled ? { value: held.value ?? "" } : { defaultValue: held.defaultValue })}
          placeholder={held.placeholder}
          toolbar={held.toolbar}
          disabled={held.disabled}
          readOnly={held.readOnly}
          maxLength={held.maxLength}
          showCount={held.showCount}
          onValueChange={(html) => app.change("value", html)}
          onKeyDown={(event) => {
            if (held.sendOnEnter && event.key === "Enter" && !event.nativeEvent.isComposing && event.keyCode !== 229) {
              event.preventDefault()
              setSent((count) => count + 1)
              app.change("send", sent + 1)
            }
          }}
        />
      )}
      <output id="sent-count">{sent}</output>
      <button type="button" id="next">Next</button>
    </form>
  )
}
