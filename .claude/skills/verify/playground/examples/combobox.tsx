import { useState } from "react"
import { Combobox, ComboboxGroup, ComboboxItem } from "@/registry/werewolf/ui/combobox"
import data from "../../../../../apps/docs/test/combobox-scenarios.json"
import { comboboxProps, grouped, hear, keepKeys, recordKey, type Item } from "../../../../../apps/docs/test/helpers/combobox-app"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

const option = ({ value, label, text, disabled }: Item) => (
  <ComboboxItem key={value} value={value} textValue={text} disabled={disabled}>
    {label}
  </ComboboxItem>
)

export default function Scene() {
  const scene = window as unknown as { scenarioProps?: Record<string, unknown>; scenarioApp?: ReturnType<typeof createScenarioApp>; set: (props: object) => void }
  const [initial] = useState(() => scene.scenarioProps ?? {})
  const [held, setHeld] = useState<Record<string, unknown>>(initial)
  scene.set = next => setHeld(current => ({ ...current, ...next }))
  const app = (scene.scenarioApp ??= createScenarioApp(next => scene.set(next)))
  const { loose, groups } = grouped((held.items as Item[] | undefined) ?? data.items)
  return (
    <form onSubmit={event => event.preventDefault()} onKeyDown={event => recordKey(app, event)}>
      {/* The page clock stands still and CSS time does not, so a list that leaves would leave at a different step each run. */}
      <style>{'[data-slot="combobox-content"] { animation: none !important }'}</style>
      <button type="reset">Reset</button>
      <div onKeyDown={event => held.stopKeys === true && event.stopPropagation()}>
      {held.mounted !== false && (
        <Combobox
          aria-label="Fruit"
          emptyText="No fruit found."
          {...comboboxProps(held, initial)}
          onValueChange={value => app.change("value", value)}
          onOpenChange={open => app.change("open", open)}
          onKeyDown={event => keepKeys(held, event)}
          // Only when asked for, so every other scenario mounts the component without them.
          {...(held.listen === true && {
            onClick: () => hear(held, app, "click"),
            onInput: (event: { currentTarget: HTMLInputElement }) => hear(held, app, "input", event.currentTarget.value),
          })}
        >
          {loose.map(option)}
          {groups.map(group => (
            <ComboboxGroup key={group.heading} heading={group.heading}>
              {group.items.map(option)}
            </ComboboxGroup>
          ))}
        </Combobox>
      )}
      </div>
      <button type="button" id="next">Next</button>
      <p id="outside" style={{ marginTop: 320 }}>Outside</p>
    </form>
  )
}
