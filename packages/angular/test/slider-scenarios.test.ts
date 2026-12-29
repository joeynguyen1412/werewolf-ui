import { Slider } from "@/registry/werewolf/angular/ui/slider"
import { angularPlays } from "../../../apps/docs/test/helpers/angular-scenarios"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { stubSliderLayout } from "../../../apps/docs/test/helpers/slider-layout"
import data from "../../../apps/docs/test/slider-scenarios.json"
import { mountScenarios } from "./helpers/scenarios"

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver

const template = `<span id="slider-label">Range</span>
<button id="prev" type="button">Prev</button>
@if (held.mounted !== false) {
  <div [attr.dir]="held.boxDir ?? null" [style.width]="held.orientation === 'vertical' ? null : '200px'" [style.height]="held.orientation === 'vertical' ? '200px' : null">
    <ww-slider
      [value]="held.value"
      [min]="held.min ?? 0"
      [max]="held.max ?? 100"
      [step]="held.step"
      [orientation]="held.orientation ?? 'horizontal'"
      [disabled]="held.disabled ?? false"
      [inverted]="held.inverted ?? false"
      [minStepsBetweenThumbs]="held.minStepsBetweenThumbs ?? 0"
      [name]="held.name"
      [dir]="held.dir"
      [thumbLabels]="held.thumbLabels"
      [variant]="held.variant ?? 'default'"
      [label]="held.label"
      [marks]="held.marks ?? []"
      [showValue]="held.showValue ?? false"
      [formatValue]="held.formatValue"
      [attr.aria-label]="held.ariaLabelledby ? null : 'Volume'"
      [attr.aria-labelledby]="held.ariaLabelledby ?? null"
      (valueChange)="app.change('value', $event)"
    />
  </div>
}
<button id="next" type="button">Next</button>`

const all = data as ScenarioData
scenarioTests({ ...all, scenarios: all.scenarios.filter(angularPlays) }, ({ props }) => {
  const restore = stubSliderLayout()
  const field = mountScenarios([Slider], template, { value: [50], ...props })
  return { ...field, destroy: () => { field.destroy(); restore() } }
})
