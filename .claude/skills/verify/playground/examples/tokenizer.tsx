import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/registry/werewolf/ui/dialog"
import { Tokenizer, type TokenizerProps } from "@/registry/werewolf/ui/tokenizer"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

type SceneProps = Omit<TokenizerProps, "onValueChange"> & {
  mounted?: boolean
  inDialog?: boolean
  dialogOpen?: boolean
}

export default function Scene() {
  const scene = window as unknown as { scenarioProps?: SceneProps; scenarioApp?: ReturnType<typeof createScenarioApp>; set: (props: object) => void }
  const [initial] = useState(() => scene.scenarioProps ?? {})
  const [held, setHeld] = useState<SceneProps>(initial)
  const [submits, setSubmits] = useState<string[][]>([])
  scene.set = (next) => setHeld((current) => ({ ...current, ...next }))
  const app = (scene.scenarioApp ??= createScenarioApp((next) => scene.set(next)))
  const controlled = "value" in initial
  const { mounted: _m, inDialog, dialogOpen, value, defaultValue, ...rest } = held

  const field = held.mounted !== false && (
    <Tokenizer
      aria-label="Tags"
      {...rest}
      {...(controlled ? { value: value ?? [] } : { defaultValue })}
      onValueChange={(next) => app.change("value", next)}
    />
  )

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const tags = new FormData(event.currentTarget).getAll(held.name ?? "tags").map(String)
        setSubmits((prev) => [...prev, tags])
      }}
    >
      <button type="button" id="prev">Prev</button>
      {inDialog ? (
        <Dialog open={dialogOpen ?? true} onOpenChange={(open) => scene.set({ dialogOpen: open })}>
          <DialogContent>
            <DialogTitle>Tags</DialogTitle>
            <DialogDescription>Edit tags</DialogDescription>
            {field}
          </DialogContent>
        </Dialog>
      ) : (
        field
      )}
      <button type="button" id="next">Next</button>
      <button type="submit" id="submit">Submit</button>
      <output id="submits">{JSON.stringify(submits)}</output>
      <p id="outside" style={{ marginTop: 120 }}>Outside</p>
    </form>
  )
}
