import { Carousel, CarouselSlide } from "@/registry/werewolf/angular/ui/carousel"
import { angularPlays } from "../../../apps/docs/test/helpers/angular-scenarios"
import { stubCarouselLayout } from "../../../apps/docs/test/helpers/carousel-layout"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import data from "../../../apps/docs/test/carousel-scenarios.json"
import { mountScenarios } from "./helpers/scenarios"

const template = `<button id="before" type="button">Before</button>
@if (held.mounted !== false) {
  <div data-carousel-box="" [attr.dir]="held.boxDir ?? null" [style.width.px]="held.width ?? 400">
    <ww-carousel
      label="Places"
      [index]="controlled ? held.index : ownIndex"
      [loop]="held.loop ?? true"
      [showStepButtons]="held.showStepButtons ?? true"
      (indexChange)="onIndex($event)"
    >
      @for (name of (held.slides ?? ['One', 'Two', 'Three']); track name; let i = $index) {
        <ng-template wwCarouselSlide>
          <div>
            <span>{{ name }}</span>
            <button type="button" [id]="'slide-' + i + '-btn'" (click)="app.change('slideAction', i)">Action {{ name }}</button>
            @if (i === 0) {
              <input id="slide-0-input" aria-label="Slide 1 note" value="abc" />
            }
          </div>
        </ng-template>
      }
    </ww-carousel>
  </div>
}
<button id="after" type="button">After</button>`

const all = data as ScenarioData
scenarioTests({ ...all, scenarios: all.scenarios.filter(angularPlays) }, ({ props: initial = {} }) => {
  const restore = stubCarouselLayout()
  const controlled = "index" in initial
  const fields: Record<string, unknown> = {
    controlled,
    ownIndex: (initial.defaultIndex as number | undefined) ?? 0,
    onIndex(value: number) {
      if (!controlled) fields["ownIndex"] = value
      mounted.app.change("index", value)
    },
  }
  const mounted = mountScenarios([Carousel, CarouselSlide], template, { ...initial }, fields)
  return { ...mounted, destroy: () => { mounted.destroy(); restore() } }
})
