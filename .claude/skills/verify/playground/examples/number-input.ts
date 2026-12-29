import { ChangeDetectionStrategy, Component, signal } from "@angular/core"
import { NumberInput } from "@/registry/werewolf/angular/ui/number-input"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

const win = window as unknown as {
  scenarioProps?: Record<string, unknown>
  scenarioApp?: ReturnType<typeof createScenarioApp>
  set?: (props: object) => void
}

@Component({
  selector: "ww-scene",
  imports: [NumberInput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (held().mounted !== false) {
      <div [attr.dir]="held().boxDir ?? null">
        <ww-number-input
          [value]="held().value"
          [min]="held().min"
          [max]="held().max"
          [step]="held().step ?? 1"
          [largeStep]="held().largeStep"
          [formatOptions]="held().formatOptions"
          [leadingText]="held().leadingText"
          [trailingText]="held().trailingText"
          [locale]="held().locale"
          [disabled]="held().disabled"
          [readonly]="held().readOnly"
          [clampOnBlur]="held().clampOnBlur ?? true"
          [showStepButtons]="held().showStepButtons ?? true"
          [scrub]="held().scrub"
          [name]="held().name"
          (valueChange)="app.change('value', $event, held().cap)"
        />
      </div>
    }
  `,
})
export default class Scene {
  protected readonly held = signal<Record<string, any>>({ value: 0, ...win.scenarioProps })
  protected readonly app = (win.scenarioApp ??= createScenarioApp(next => this.held.update(current => ({ ...current, ...next }))))

  constructor() {
    win.set = next => this.held.update(current => ({ ...current, ...next }))
  }
}
