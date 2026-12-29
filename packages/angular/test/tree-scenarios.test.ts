import { afterEach } from "vitest"

import { Tree, TreeItem } from "@/registry/werewolf/angular/ui/tree"
import data from "../../../apps/docs/test/tree-scenarios.json"
import { angularPlays } from "../../../apps/docs/test/helpers/angular-scenarios"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { stubTreeDirection, type TreeItemData } from "../../../apps/docs/test/helpers/tree-app"
import { mountScenarios } from "./helpers/scenarios"

afterEach(() => {
  document.body.innerHTML = ""
})

const template = `<div>
  <button type="button" id="prev">Prev</button>
  <ww-tree
    aria-label="Files"
    [selectionMode]="held.selectionMode ?? 'single'"
    [checkboxes]="held.checkboxes ?? false"
    [size]="held.size ?? 'md'"
    [value]="controlled.value ? held.value : held.defaultValue"
    (valueChange)="app.change('value', $event)"
    [expanded]="controlled.expanded ? held.expanded : held.defaultExpanded"
    (expandedChange)="app.change('expanded', $event)"
    (action)="app.change('action', $event)"
  >
    @for (item of items(); track item.value) {
      <ww-tree-item [value]="item.value" [label]="item.label" [textValue]="item.textValue" [trailing]="item.trailing" [disabled]="item.disabled ?? false">
        @for (child of item.children ?? []; track child.value) {
          <ww-tree-item [value]="child.value" [label]="child.label" [textValue]="child.textValue" [trailing]="child.trailing" [disabled]="child.disabled ?? false">
            @for (grand of child.children ?? []; track grand.value) {
              <ww-tree-item [value]="grand.value" [label]="grand.label" [textValue]="grand.textValue" [trailing]="grand.trailing" [disabled]="grand.disabled ?? false" />
            }
          </ww-tree-item>
        }
      </ww-tree-item>
    }
  </ww-tree>
  <button type="button" id="next">Next</button>
  <p id="outside">Outside</p>
</div>`

const all = data as unknown as ScenarioData
scenarioTests({ ...all, scenarios: all.scenarios.filter(angularPlays) }, ({ props = {} }) => {
  const restore = stubTreeDirection()
  const mounted = mountScenarios([Tree, TreeItem], template, props, {
    controlled: { value: "value" in props, expanded: "expanded" in props },
    items(this: { held: Record<string, unknown> }) {
      return (this.held.items as TreeItemData[] | undefined) ?? data.items
    },
  })
  return { ...mounted, destroy: () => { mounted.destroy(); restore() } }
})
