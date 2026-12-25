import { afterEach } from "vitest"

import { Combobox, ComboboxGroup, ComboboxItem } from "@/registry/werewolf/angular/ui/combobox"
import data from "../../../apps/docs/test/combobox-scenarios.json"
import { grouped, hear, keepKeys, recordKey, type Item } from "../../../apps/docs/test/helpers/combobox-app"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { appRefuses, mountScenarios } from "./helpers/scenarios"

afterEach(() => {
  document.body.innerHTML = ""
})

const option = `<ww-combobox-item [value]="item.value" [textValue]="item.text" [disabled]="item.disabled">{{ item.label }}</ww-combobox-item>`
const template = `<form (submit)="$event.preventDefault()" (keydown)="record($event)">
  <button type="reset">Reset</button>
  <div (keydown)="held.stopKeys && $event.stopPropagation()">
  @if (held.mounted !== false) {
    <ww-combobox aria-label="Fruit" emptyText="No fruit found." [disabled]="held.disabled" [name]="held.name"
      [value]="controlled.value ? (held.value ?? '') : (held.defaultValue ?? '')" (valueChange)="app.change('value', $event)"
      [open]="controlled.open ? held.open : (held.defaultOpen ?? false)" (openChange)="app.change('open', $event)"
      (keydown)="keep($event)" (click)="heard('click')" (input)="heard('input', $event.target.value)">
      @for (item of items().loose; track item.value) {${option}}
      @for (group of items().groups; track group.heading) {
        <ww-combobox-group [heading]="group.heading">@for (item of group.items; track item.value) {${option}}</ww-combobox-group>
      }
    </ww-combobox>
  }
  </div>
  <button type="button" id="next">Next</button>
  <p id="outside">Outside</p>
</form>`

// Angular has no defaultValue or defaultOpen: a binding that never changes starts the model and writes nothing after.
// An Angular model reports a change of its value, so picking the picked option again asks nothing of the app.
const modelSilent = "picking the picked option again reports it"
const all = data as unknown as ScenarioData
scenarioTests({ ...all, scenarios: all.scenarios.filter((scenario) => !appRefuses(scenario) && scenario.name !== modelSilent) }, ({ props = {} }) => {
  let cached: [Item[], ReturnType<typeof grouped>] | undefined
  const mounted = mountScenarios([Combobox, ComboboxGroup, ComboboxItem], template, props, {
    controlled: { value: "value" in props, open: "open" in props },
    items(this: { held: Record<string, unknown> }) {
      const list = (this.held.items as Item[] | undefined) ?? data.items
      if (cached?.[0] !== list) cached = [list, grouped(list)]
      return cached[1]
    },
    keep(this: { held: Record<string, unknown> }, event: KeyboardEvent) {
      keepKeys(this.held, event)
    },
    heard(this: { held: Record<string, unknown> }, prop: "click" | "input", value?: string) {
      hear(this.held, mounted.app, prop, value)
    },
    record: (event: KeyboardEvent) => recordKey(mounted.app, event),
  })
  return mounted
})
