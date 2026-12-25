import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, TemplateRef, booleanAttribute, computed, contentChild, input, model } from "@angular/core"
import IconCircleCheckFilled from "@tabler/icons-angular/icons/IconCircleCheckFilled"
import IconCircleDashed from "@tabler/icons-angular/icons/IconCircleDashed"

import { isTemplate, type Content } from "@/registry/werewolf/angular/lib/content"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { MarkSwap } from "@/registry/werewolf/angular/lib/mark-swap"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { Checkbox } from "@/registry/werewolf/angular/ui/checkbox"
import { Progress } from "@/registry/werewolf/angular/ui/progress"
import { cn } from "@/registry/werewolf/lib/utils"

export type ChecklistLabels = {
  done?: string
  notDone?: string
}

// Token bindings mirror components/checklist.spec.json. A header (title, description and progress) over a list of
// tasks split by quiet lines. A finished task keeps its place and steps its label down to secondary text.
export const checklistRootClassName = "flex min-w-0 flex-col gap-lg font-sans"

export const checklistHeaderClassName = "flex flex-col gap-md"

export const checklistTitleClassName = "text-md font-medium text-text-primary"

export const checklistDescriptionClassName = "text-sm text-text-secondary"

export const checklistListClassName = "flex list-none flex-col p-0"

export const checklistItemClassName = "flex items-center gap-md border-t border-border py-md first:border-t-0 first:pt-0 last:pb-0"

// The checkbox or status icon sits in a box one line tall, so it lines up with the label's first line.
export const checklistControlClassName = "flex h-lh shrink-0 items-center text-sm"

// The status icon of a read-only task. The control carries data-completed too, so these classes stay on it and never
// reach an icon inside the task's action.
export const checklistIconClassName = "[&_svg]:text-icon-secondary data-completed:[&_svg]:text-text-success"

export const checklistLabelClassName =
  "text-sm font-medium text-text-primary transition-[color] duration-fast ease-standard in-data-completed:text-text-secondary"

export const checklistItemDescriptionClassName = "text-sm text-text-secondary"

// The control and the text sit together, the control on the first line; the action centers on the whole row.
export const checklistMainClassName = "flex min-w-0 flex-1 items-start gap-md"

export const checklistActionClassName = "ms-auto flex shrink-0 items-center"

export const defaultChecklistLabels: Required<ChecklistLabels> = { done: "done", notDone: "not done" }

export const defaultProgressText = (done: number, total: number) => `${done} of ${total} done`

export type ChecklistItem = {
  id: string
  label: string
  description?: string
  disabled?: boolean
  /** What helps finish the task: "Invite people". The `#action` template draws it, while the task is not done. */
  action?: string
}

/**
 * Tasks to finish, with how far along they are: `<ww-checklist title="Set up your workspace" [items]="tasks" [(value)]="done" />`.
 * A task with an `action` shows it until it is done, as an `<ng-template #action let-item>` draws it: a small Button with
 * `item.action` on it.
 */
@Component({
  selector: "ww-checklist",
  imports: [Checkbox, Icon, MarkSwap, NgTemplateOutlet, Progress, Rest],
  template: `
    <ng-template #headingText>@let heading = titleTemplate() ?? title();@if (isTemplate(heading)) {<ng-container [ngTemplateOutlet]="heading" />} @else {{{ heading }}}</ng-template>
    <section data-slot="checklist" [attr.aria-labelledby]="titleId" [class]="classes()" [wwRest]="rest">
      <div data-slot="checklist-header" [class]="headerClasses">
        <div class="flex flex-col gap-xs">
          @switch (headingLevel()) {
            @case (2) {<h2 [id]="titleId" data-slot="checklist-title" [class]="titleClasses"><ng-container [ngTemplateOutlet]="headingText" /></h2>}
            @case (4) {<h4 [id]="titleId" data-slot="checklist-title" [class]="titleClasses"><ng-container [ngTemplateOutlet]="headingText" /></h4>}
            @default {<h3 [id]="titleId" data-slot="checklist-title" [class]="titleClasses"><ng-container [ngTemplateOutlet]="headingText" /></h3>}
          }
          @let more = descriptionTemplate() ?? description();
          @if (more) {<p data-slot="checklist-description" [class]="descriptionClasses">@if (isTemplate(more)) {<ng-container [ngTemplateOutlet]="more" />} @else {{{ more }}}</p>}
        </div>
        @if (showProgress() && items().length) {<ww-progress size="sm" [value]="count()" [max]="items().length" [label]="progressLabel()" />}
      </div>
      <ul data-slot="checklist-list" [class]="listClasses">
        @for (item of items(); track item.id) {
          @let finished = done().has(item.id);
          @let controlId = baseId + '_' + item.id;
          <li data-slot="checklist-item" [attr.data-completed]="finished || null" [class]="itemClasses">
            <div [class]="mainClasses">
              <span data-slot="checklist-control" [attr.data-completed]="finished || null" [class]="controlClasses()">
                @if (readonly()) {
                  <span [wwMarkSwap]="finished ? 'done' : 'open'"><ng-template let-mark><svg [wwIcon]="mark === 'done' ? IconCircleCheckFilled : IconCircleDashed" size="16" aria-hidden="true"></svg></ng-template></span>
                } @else {
                  <ww-checkbox
                    [id]="controlId"
                    [checked]="finished"
                    [disabled]="item.disabled"
                    [aria-describedby]="item.description ? controlId + '_description' : null"
                    (checkedChange)="toggle(item.id, $event)"
                  />
                }
              </span>
              <span class="flex min-w-0 flex-1 flex-col gap-2xs">
                @if (readonly()) {
                  <span data-slot="checklist-label" [class]="labelClasses">{{ item.label }}<span class="sr-only">, {{ finished ? words().done : words().notDone }}</span></span>
                } @else {
                  <label data-slot="checklist-label" [attr.for]="controlId" [class]="pressableLabelClasses">{{ item.label }}</label>
                }
                @if (item.description) {<span data-slot="checklist-item-description" [id]="controlId + '_description'" [class]="itemDescriptionClasses">{{ item.description }}</span>}
              </span>
            </div>
            @if (action(); as action) {
              @if (item.action && !finished) {<span data-slot="checklist-action" [class]="actionClasses"><ng-container [ngTemplateOutlet]="action" [ngTemplateOutletContext]="{ $implicit: item }" /></span>}
            }
          </li>
        }
      </ul>
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Checklist extends Part {
  /** The ids of the finished tasks, in the order of items: bind them with [(value)]. */
  readonly value = model<readonly string[]>([])
  readonly items = input.required<readonly ChecklistItem[]>()
  /** The heading. An <ng-template #title> takes richer content. */
  readonly title = input<Content>()
  readonly description = input<Content>()
  /** Completion comes from the app: each task shows a status icon instead of a checkbox. */
  readonly readonly = input(false, { transform: booleanAttribute })
  readonly showProgress = input(true, { transform: booleanAttribute })
  /** The text above the bar. Default "{done} of {total} done". */
  readonly progressText = input(defaultProgressText)
  readonly headingLevel = input<2 | 3 | 4>(3)
  readonly labels = input<ChecklistLabels>()
  /** The heading. An <ng-template #title> takes richer content. */
  readonly titleTemplate = contentChild("title", { read: TemplateRef, descendants: false })
  readonly descriptionTemplate = contentChild("description", { read: TemplateRef, descendants: false })
  /** Draws the action of a task. */
  readonly action = contentChild<TemplateRef<{ $implicit: ChecklistItem }>>("action", { descendants: false })

  protected readonly titleId = useId("checklist-title")
  protected readonly baseId = useId("checklist-task")
  protected readonly done = computed(() => new Set(this.value()))
  protected readonly count = computed(() => this.items().filter((item) => this.done().has(item.id)).length)
  protected readonly progressLabel = computed(() => this.progressText()(this.count(), this.items().length))
  protected readonly words = computed(() => ({ ...defaultChecklistLabels, ...this.labels() }))
  protected readonly classes = computed(() => cn(checklistRootClassName, this.class()))
  protected readonly controlClasses = computed(() => cn(checklistControlClassName, this.readonly() && checklistIconClassName))
  protected readonly headerClasses = checklistHeaderClassName
  protected readonly titleClasses = checklistTitleClassName
  protected readonly descriptionClasses = checklistDescriptionClassName
  protected readonly listClasses = checklistListClassName
  protected readonly itemClasses = checklistItemClassName
  protected readonly mainClasses = checklistMainClassName
  protected readonly labelClasses = checklistLabelClassName
  protected readonly pressableLabelClasses = cn(checklistLabelClassName, "cursor-pointer")
  protected readonly itemDescriptionClasses = checklistItemDescriptionClassName
  protected readonly actionClasses = checklistActionClassName
  protected readonly isTemplate = isTemplate
  protected readonly IconCircleCheckFilled = IconCircleCheckFilled
  protected readonly IconCircleDashed = IconCircleDashed

  protected toggle(id: string, checked: boolean) {
    // The value follows the item order, because it must read the same whatever order the tasks were ticked in.
    const done = this.done()
    this.value.set(this.items().map((item) => item.id).filter((other) => (other === id ? checked : done.has(other))))
  }
}
