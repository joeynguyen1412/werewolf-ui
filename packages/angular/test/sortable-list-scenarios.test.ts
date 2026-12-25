import { SortableList, SortableListItem } from "@/registry/werewolf/angular/ui/sortable-list"
import { angularPlays } from "../../../apps/docs/test/helpers/angular-scenarios"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { sortableStart } from "../../../apps/docs/test/helpers/sortable-app"
import { stubSortableLayout } from "../../../apps/docs/test/helpers/sortable-layout"
import data from "../../../apps/docs/test/sortable-list-scenarios.json"
import { mountScenarios } from "./helpers/scenarios"

const LIST = [SortableList, SortableListItem]
const heights = [48, 96, 144]
const rows = `@for (item of held.items; track item.value) {@switch (item.height) {
  ${heights.slice(1).map((height) => `@case (${height}) {<ww-sortable-list-item [value]="item.value" [label]="item.label" [disabled]="item.disabled" style="height: ${height}px" />}`).join("")}
  @default {<ww-sortable-list-item [value]="item.value" [label]="item.label" [disabled]="item.disabled" style="height: 48px" />}
}}`
const list = `@if (held.mounted !== false) {<ww-sortable-list label="Widgets" [disabled]="held.disabled" [value]="held.uncontrolled ? held.defaultValue : held.value" (valueChange)="app.change('value', $event)">${rows}</ww-sortable-list>}`
const start = { ...sortableStart, disabled: false, mounted: true, uncontrolled: false, defaultValue: undefined }

const scenarios = data as unknown as ScenarioData
scenarioTests({ ...scenarios, scenarios: scenarios.scenarios.filter(angularPlays) }, async ({ props }) => {
  const restore = stubSortableLayout()
  const field = mountScenarios(LIST, list, { ...start, ...props })
  return { ...field, destroy: () => { field.destroy(); restore() } }
})
