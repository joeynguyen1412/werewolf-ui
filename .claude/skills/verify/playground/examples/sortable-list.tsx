import { useState } from "react"
import { SortableList, SortableListItem } from "@/registry/werewolf/ui/sortable-list"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"
import { sortableStart, type SortableHeld } from "../../../../../apps/docs/test/helpers/sortable-app"

export default function Scene() {
  const scene = window as unknown as { scenarioProps?: object; scenarioApp?: ReturnType<typeof createScenarioApp>; set: (props: object) => void }
  const [props, setProps] = useState<SortableHeld>({ ...sortableStart, ...scene.scenarioProps })
  scene.set = next => setProps(current => ({ ...current, ...next }))
  const app = (scene.scenarioApp ??= createScenarioApp(next => scene.set(next)))
  const { items = [], value, defaultValue, uncontrolled, disabled, mounted = true } = props
  return mounted ? (
    <SortableList label="Widgets" className="w-80" disabled={disabled} {...(uncontrolled ? { defaultValue } : { value })} onValueChange={next => app.change("value", next)}>
      {items.map(({ height = 48, field, ...item }) => (
        <SortableListItem key={item.value} {...item} style={{ height }}>
          {field ? <input aria-label={`Note ${item.label}`} /> : undefined}
        </SortableListItem>
      ))}
    </SortableList>
  ) : null
}
