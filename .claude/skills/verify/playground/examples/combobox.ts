import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, signal } from "@angular/core"
import { Combobox, ComboboxGroup, ComboboxItem } from "@/registry/werewolf/angular/ui/combobox"
import data from "../../../../../apps/docs/test/combobox-scenarios.json"
import { grouped, hear, keepKeys, recordKey, type Item } from "../../../../../apps/docs/test/helpers/combobox-app"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

const win = window as unknown as {
  scenarioProps?: Record<string, unknown>
  scenarioApp?: ReturnType<typeof createScenarioApp>
  set?: (props: object) => void
}

@Component({
  selector: "ww-scene",
  imports: [Combobox, ComboboxGroup, ComboboxItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  // The page clock stands still and CSS time does not, so a list that leaves would leave at a different step each run.
  styles: ['[data-slot="combobox-content"] { animation: none !important }'],
  template: `
    <form (submit)="$event.preventDefault()" (keydown)="record($event)">
      <button type="reset">Reset</button>
      <div (keydown)="held().stopKeys && $event.stopPropagation()">
        @if (held().mounted !== false) {
          <ww-combobox
            aria-label="Fruit"
            emptyText="No fruit found."
            [disabled]="held().disabled"
            [name]="held().name"
            [value]="controlled.value ? (held().value ?? '') : (held().defaultValue ?? '')"
            (valueChange)="app.change('value', $event)"
            [open]="controlled.open ? held().open : (held().defaultOpen ?? false)"
            (openChange)="app.change('open', $event)"
            (keydown)="keep($event)"
            (click)="heard('click')"
            (input)="heard('input', $any($event.target).value)"
          >
            @for (item of items().loose; track item.value) {
              <ww-combobox-item [value]="item.value" [textValue]="item.text" [disabled]="item.disabled">{{ item.label }}</ww-combobox-item>
            }
            @for (group of items().groups; track group.heading) {
              <ww-combobox-group [heading]="group.heading">
                @for (item of group.items; track item.value) {
                  <ww-combobox-item [value]="item.value" [textValue]="item.text" [disabled]="item.disabled">{{ item.label }}</ww-combobox-item>
                }
              </ww-combobox-group>
            }
          </ww-combobox>
        }
      </div>
      <button type="button" id="next">Next</button>
      <p id="outside" style="margin-top: 320px">Outside</p>
    </form>
  `,
})
export default class Scene {
  private readonly initial = win.scenarioProps ?? {}
  protected readonly held = signal<Record<string, any>>(this.initial)
  protected readonly controlled = { value: "value" in this.initial, open: "open" in this.initial }
  protected readonly app = (win.scenarioApp ??= createScenarioApp(next => this.held.update(current => ({ ...current, ...next }))))
  protected readonly items = computed(() => grouped((this.held().items as Item[] | undefined) ?? data.items))

  constructor() {
    win.set = next => this.held.update(current => ({ ...current, ...next }))
  }

  protected keep(event: KeyboardEvent) {
    keepKeys(this.held(), event)
  }

  protected heard(prop: "click" | "input", value?: string) {
    hear(this.held(), this.app, prop, value)
  }

  protected record(event: KeyboardEvent) {
    recordKey(this.app, event)
  }
}
