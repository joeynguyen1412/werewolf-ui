import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/registry/werewolf/angular/ui/resizable-panels"
import { angularPlays } from "../../../apps/docs/test/helpers/angular-scenarios"
import { stubResizableLayout } from "../../../apps/docs/test/helpers/resizable-layout"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import data from "../../../apps/docs/test/resizable-panels-scenarios.json"
import { mountScenarios } from "./helpers/scenarios"

const PARTS = [ResizablePanelGroup, ResizablePanel, ResizableHandle]
const template = `<button type="button" id="before">Before</button>@if (held.mounted !== false) {<div [attr.dir]="held.boxDir ?? null" style="width: 400px; height: 200px;">@if (held.three) {<div wwResizablePanelGroup [orientation]="held.orientation ?? 'horizontal'" [keyboardStep]="held.keyboardStep ?? 5" (layout)="app.change('value', round($event))"><div wwResizablePanel [defaultSize]="25" [minSize]="15">First</div><div wwResizableHandle label="Resize first" [withHandle]="held.withHandle ?? false"></div><div wwResizablePanel [minSize]="20" [maxSize]="60">Second</div><div wwResizableHandle label="Resize second" [withHandle]="held.withHandle ?? false"></div><div wwResizablePanel [defaultSize]="25" [minSize]="15">Third</div></div>} @else if (held.nested) {<div wwResizablePanelGroup [orientation]="held.orientation ?? 'horizontal'" [keyboardStep]="held.keyboardStep ?? 5" (layout)="app.change('value', round($event))"><div wwResizablePanel [defaultSize]="40" [minSize]="20">Outer left</div><div wwResizableHandle label="Resize list" [withHandle]="held.withHandle ?? false"></div><div wwResizablePanel [minSize]="20"><div wwResizablePanelGroup orientation="horizontal" (layout)="app.change('inner', round($event))"><div wwResizablePanel [defaultSize]="30" [minSize]="15">Inner left</div><div wwResizableHandle label="Resize inner"></div><div wwResizablePanel [minSize]="15">Inner right</div></div></div></div>} @else {<div wwResizablePanelGroup [orientation]="held.orientation ?? 'horizontal'" [keyboardStep]="held.keyboardStep ?? 5" (layout)="app.change('value', round($event))"><div wwResizablePanel [defaultSize]="40" [minSize]="20">List</div><div wwResizableHandle label="Resize list" [withHandle]="held.withHandle ?? false"></div><div wwResizablePanel [minSize]="25">Detail</div></div>}</div>}`

const scenarios = data as ScenarioData
scenarioTests({ ...scenarios, scenarios: scenarios.scenarios.filter(angularPlays) }, ({ props }) => {
  const restore = stubResizableLayout()
  const field = mountScenarios(PARTS, template, { ...props }, { round: (sizes: number[]) => sizes.map((size) => Math.round(size)) })
  return {
    ...field,
    destroy: () => {
      field.destroy()
      restore()
    },
  }
})
