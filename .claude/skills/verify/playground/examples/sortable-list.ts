import { ChangeDetectionStrategy, Component, signal } from "@angular/core"
import { SortableList, SortableListItem } from "@/registry/werewolf/angular/ui/sortable-list"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"
import { sortableStart, type SortableHeld } from "../../../../../apps/docs/test/helpers/sortable-app"

const win = window as unknown as {
  scenarioProps?: object
  scenarioApp?: ReturnType<typeof createScenarioApp>
  set?: (props: object) => void
}

@Component({
  selector: "ww-scene",
  imports: [SortableList, SortableListItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (props().mounted !== false) {
      <ww-sortable-list
        label="Widgets"
        class="w-80"
        [disabled]="props().disabled"
        [value]="(props().uncontrolled ? props().defaultValue : props().value) ?? []"
        (valueChange)="app.change('value', $event)"
      >
        @for (item of props().items ?? []; track item.value) {
          @if (item.field) {
            <ww-sortable-list-item [value]="item.value" [label]="item.label" [disabled]="item.disabled" style="height: 48px"><ng-template><input [attr.aria-label]="'Note ' + item.label" /></ng-template></ww-sortable-list-item>
          } @else {
            @switch (item.height) {
              @case (96) {<ww-sortable-list-item [value]="item.value" [label]="item.label" [disabled]="item.disabled" style="height: 96px" />}
              @case (144) {<ww-sortable-list-item [value]="item.value" [label]="item.label" [disabled]="item.disabled" style="height: 144px" />}
              @default {<ww-sortable-list-item [value]="item.value" [label]="item.label" [disabled]="item.disabled" style="height: 48px" />}
            }
          }
        }
      </ww-sortable-list>
    }
  `,
})
export default class Scene {
  protected readonly props = signal<SortableHeld>({ ...sortableStart, ...win.scenarioProps })
  protected readonly app = (win.scenarioApp ??= createScenarioApp(next => this.props.update(current => ({ ...current, ...next }))))

  constructor() {
    win.set = next => this.props.update(current => ({ ...current, ...next }))
  }
}
