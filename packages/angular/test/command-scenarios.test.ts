import { afterEach } from "vitest"

import { Command, CommandDialog, CommandGroup, CommandItem, CommandSeparator } from "@/registry/werewolf/angular/ui/command"
import data from "../../../apps/docs/test/command-scenarios.json"
import { grouped, keepKeys, recordKey, type CommandItemData } from "../../../apps/docs/test/helpers/command-app"
import { angularPlays } from "../../../apps/docs/test/helpers/angular-scenarios"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { mountScenarios } from "./helpers/scenarios"

afterEach(() => {
  document.body.innerHTML = ""
})

const option = `<ww-command-item [value]="item.value" [textValue]="item.text" [keywords]="item.keywords" [shortcut]="item.shortcut" [disabled]="item.disabled ?? false" (select)="app.change('value', $event)">{{ item.label }}</ww-command-item>`
const command = `<ww-command label="Actions" emptyText="No results found." [loop]="held.loop ?? true"
  [search]="controlled.search ? (held.search ?? '') : (held.defaultSearch ?? '')" (searchChange)="app.change('search', $event)"
  (keydown)="keep($event)">
  @for (item of items().loose; track item.value) {${option}}
  @for (group of items().groups; track group.heading; let i = $index) {
    @if (i > 0) {<ww-command-separator />}
    <ww-command-group [heading]="group.heading">@for (item of group.items; track item.value) {${option}}</ww-command-group>
  }
</ww-command>`
const template = `<div (keydown)="record($event)">
  @if (held.dialog) {
    <button type="button" id="opener" (click)="openDialog()">Open</button>
    <ww-command-dialog title="Workspace actions" [open]="controlled.open ? !!held.open : (held.defaultOpen ?? false)" (openChange)="app.change('open', $event)">
      <ng-template>${command}</ng-template>
    </ww-command-dialog>
  } @else {
    ${command}
  }
  <button type="button" id="next">Next</button>
  <p id="outside">Outside</p>
</div>`

const all = data as unknown as ScenarioData
scenarioTests({ ...all, scenarios: all.scenarios.filter(angularPlays) }, ({ props = {} }) => {
  let cached: [CommandItemData[], ReturnType<typeof grouped>] | undefined
  const mounted = mountScenarios([Command, CommandDialog, CommandGroup, CommandItem, CommandSeparator], template, props, {
    controlled: { search: "search" in props, open: "open" in props },
    items(this: { held: Record<string, unknown> }) {
      const list = (this.held.items as CommandItemData[] | undefined) ?? data.items
      if (cached?.[0] !== list) cached = [list, grouped(list)]
      return cached[1]
    },
    openDialog() {
      mounted.set({ open: true })
    },
    keep(this: { held: Record<string, unknown> }, event: KeyboardEvent) {
      keepKeys(this.held, event)
    },
    record: (event: KeyboardEvent) => recordKey(mounted.app, event),
  })
  return mounted
})
