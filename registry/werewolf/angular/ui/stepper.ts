import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, computed, effect, input, numberAttribute, untracked } from "@angular/core"
import { outputFromObservable } from "@angular/core/rxjs-interop"
import IconAlertTriangle from "@tabler/icons-angular/icons/IconAlertTriangle"
import IconCheck from "@tabler/icons-angular/icons/IconCheck"
import { Subject } from "rxjs"

import { isTemplate } from "@/registry/werewolf/angular/lib/content"
import { Icon, type ItemIcon } from "@/registry/werewolf/angular/lib/icon"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

export type StepStatus = "completed" | "current" | "upcoming" | "error"
export type StepperStep = {
  id: string
  label: string
  description?: string
  status?: "error"
  /** The step's own icon in place of its number: a Tabler icon, or a template. */
  icon?: ItemIcon
}

export type StepperOrientation = "horizontal" | "vertical"

export type StepperSize = "sm" | "md" | "lg"

export type StepperStatusLabels = {
  completed?: string
  current?: string
  upcoming?: string
  error?: string
  goBack?: string
}

export const stepperRootClassName = "flex list-none p-0 font-sans"

export const stepperRootOrientationClassNames = {
  horizontal: "w-full flex-row items-start",
  vertical: "flex-col",
} as const

// The step positions its connector. Horizontal steps are equal columns; min-content keeps whole words, so a column only
// grows past its share when its longest word needs the room.
export const stepperStepClassNames = {
  horizontal: "relative flex min-w-min flex-1 flex-col items-center",
  vertical: "relative flex min-w-0",
} as const

// Space under a vertical step, which its connector runs through to the next indicator. The last step has none.
export const stepperStepSpacingClassNames: Record<StepperSize, string> = {
  sm: "pb-xl",
  md: "pb-2xl",
  lg: "pb-3xl",
}

// The step carries the state attributes and its only icons are the indicator's, so it colors them. Each status adds
// only its own state class: an error on the current step stays an error.
export const stepperIconBaseClassName = "[&_svg]:text-text-gray"

export const stepperIconClassNames: Record<StepStatus, string> = {
  upcoming: stepperIconBaseClassName,
  completed: `${stepperIconBaseClassName} data-completed:[&_svg]:text-icon-on-accent`,
  current: `${stepperIconBaseClassName} data-current:[&_svg]:text-icon-on-accent`,
  error: `${stepperIconBaseClassName} data-error:[&_svg]:text-text-danger`,
}

// The indicator, label and description as one block. A completed step renders it as a button.
export const stepperContentClassNames = {
  horizontal: "flex max-w-full flex-col items-center px-xs text-center",
  vertical: "flex min-w-0 items-start text-start",
} as const

export const stepperContentGapClassNames: Record<StepperOrientation, Record<StepperSize, string>> = {
  horizontal: { sm: "gap-xs", md: "gap-sm", lg: "gap-sm" },
  vertical: { sm: "gap-sm", md: "gap-md", lg: "gap-lg" },
}

// A horizontal step is never narrower than this, so the line between two indicators stays at least 32px long when the
// Stepper only gets its min-content width.
export const stepperHorizontalContentMinWidthClassNames: Record<StepperSize, string> = {
  sm: "min-w-16",
  md: "min-w-20",
  lg: "min-w-24",
}

// Hover and press land on the accent circle, not on a box around the text. The transparent ::before extends the
// button to size-target-min on touch.
export const stepperActionClassName = [
  "relative rounded-element outline-hidden",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "hover:*:data-[slot=stepper-indicator]:overlay-hover-on-accent active:*:data-[slot=stepper-indicator]:overlay-pressed-on-accent",
  "focus-visible:focus-ring",
  "before:absolute before:inset-x-0 before:top-1/2 before:min-h-(--size-target-min) before:-translate-y-1/2",
].join(" ")

export const stepperIndicatorBaseClassName =
  "flex shrink-0 items-center justify-center rounded-full bg-background-gray font-medium text-text-gray tabular-nums transition-control duration-fast ease-standard"

export const stepperIndicatorClassNames: Record<StepStatus, string> = {
  upcoming: stepperIndicatorBaseClassName,
  completed: `${stepperIndicatorBaseClassName} in-data-completed:bg-accent in-data-completed:text-text-on-accent`,
  current: `${stepperIndicatorBaseClassName} in-data-current:bg-accent in-data-current:text-text-on-accent`,
  error: `${stepperIndicatorBaseClassName} in-data-error:bg-background-danger in-data-error:text-text-danger`,
}

// The indicator sizes every icon inside it, a step's own icon included: 12, 16 and 20px.
export const stepperIndicatorSizeClassNames: Record<StepperSize, string> = {
  sm: "size-6 text-xs [&_svg]:size-icon-sm",
  md: "size-8 text-sm [&_svg]:size-icon-md",
  lg: "size-10 text-md [&_svg]:size-icon-lg",
}

export const stepperIconSize: Record<StepperSize, number> = { sm: 12, md: 16, lg: 20 }

// A new mark (the check, the warning, the number) fades in while the circle changes color, instead of swapping in one
// frame. Each mark is keyed, so a change of status mounts it again and its starting style applies.
export const stepperMarkClassName = "transition-opacity duration-fast ease-standard starting:opacity-0"

export const stepperLabelClassNames: Record<StepStatus, string> = {
  upcoming: "text-text-secondary",
  completed: "text-text-secondary in-data-completed:text-text-primary",
  current: "text-text-secondary in-data-current:text-text-primary in-data-current:font-medium",
  error: "text-text-secondary in-data-error:text-text-danger",
}

export const stepperLabelSizeClassNames: Record<StepperSize, string> = {
  sm: "text-sm",
  md: "text-md",
  lg: "text-lg",
}

// A vertical label is at least as tall as the indicator, so a one-line label sits on the indicator's center line.
export const stepperVerticalLabelSizeClassNames: Record<StepperSize, string> = {
  sm: "min-h-6",
  md: "min-h-8",
  lg: "min-h-10",
}

export const stepperDescriptionClassName = "text-text-tertiary"

export const stepperDescriptionSizeClassNames: Record<StepperSize, string> = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-md",
}

export const stepperConnectorBaseClassName = "pointer-events-none absolute rounded-full bg-background-gray transition-control duration-fast ease-standard"

// The line after a step turns accent once that step is complete.
export const stepperConnectorClassName = `${stepperConnectorBaseClassName} in-data-completed:bg-accent`

// A gray cover over the line that shrinks toward the line's far end once the line turns accent, so the accent runs
// along it in the direction of travel (duration-seat ease-seat, like a Progress fill), and grows back when the user
// returns. Under reduced motion it jumps and the line only changes color.
export const stepperConnectorCoverBaseClassName =
  "pointer-events-none absolute inset-0 rounded-[inherit] bg-background-gray transition-none motion-safe:transition-[scale] duration-seat ease-seat"

export const stepperConnectorCoverClassNames: Record<StepperOrientation, string> = {
  horizontal: `${stepperConnectorCoverBaseClassName} origin-right rtl:origin-left in-data-filled:scale-x-0`,
  vertical: `${stepperConnectorCoverBaseClassName} origin-bottom in-data-filled:scale-y-0`,
}

// Between two horizontal steps the line is two halves. Filling, the half after a step runs first and the half before
// the next step follows it; emptying, the order reverses. A transition takes the delay of the state it moves to.
export const stepperCoverDelayClassNames = {
  after: "delay-(--duration-seat) in-data-filled:delay-0",
  before: "in-data-filled:delay-(--duration-seat)",
} as const

// Emptying, the line keeps its accent until its cover has grown back over it, so the gray never shows ahead of the
// cover. Filling, it turns accent at once, under the cover.
export const stepperConnectorDelayClassNames = {
  after: "delay-[calc(var(--duration-seat)*2)] data-filled:delay-0",
  before: "delay-(--duration-seat) data-filled:delay-0",
  vertical: "delay-(--duration-seat) data-filled:delay-0",
} as const

// Connectors sit outside the step's button, so its focus ring never crosses them, and keep a gap from each indicator
// (spacing-xs, -sm, -md by size). Horizontal: each step draws the half line on each side of its indicator, and the
// halves of neighbouring steps meet at their shared edge, whatever the width of each column. Only the end at an
// indicator is round: the end at the shared edge is square, so the two halves read as one line with no notch where
// they meet. Vertical: the line starts under the indicator and runs through the step's bottom space, to just above
// the next indicator.
export const stepperHorizontalConnectorClassNames: Record<StepperSize, { before: string; after: string }> = {
  sm: { before: "top-3 start-0 end-[calc(50%+var(--spacing-lg))]", after: "top-3 start-[calc(50%+var(--spacing-lg))] end-0" },
  md: { before: "top-4 start-0 end-[calc(50%+var(--spacing-xl))]", after: "top-4 start-[calc(50%+var(--spacing-xl))] end-0" },
  lg: { before: "top-5 start-0 end-[calc(50%+var(--spacing-2xl))]", after: "top-5 start-[calc(50%+var(--spacing-2xl))] end-0" },
}

// start: the indicator's center. top: the indicator's size plus the gap.
export const stepperVerticalConnectorClassNames: Record<StepperSize, string> = {
  sm: "start-3 top-7 bottom-xs",
  md: "start-4 top-10 bottom-sm",
  lg: "start-5 top-13 bottom-md",
}

export const defaultStepperStatusLabels: Required<StepperStatusLabels> = {
  completed: "completed",
  current: "current step",
  upcoming: "not reached",
  error: "has an error",
  goBack: "go back to this step",
}

export function stepperStatusFor(step: StepperStep, index: number, current: number): StepStatus {
  if (step.status === "error") return "error"
  if (index < current) return "completed"
  if (index === current) return "current"
  return "upcoming"
}

/** Where a person is in a task with a few steps: `<ww-stepper [steps]="steps" [current]="1" (stepSelect)="goToStep($event)" />`. */
@Component({
  selector: "ww-stepper",
  imports: [Icon, NgTemplateOutlet, Rest],
  template: `
    <ng-template #content let-step let-index="index" let-status="status">
      <!-- Hidden from screen readers: the list gives the position and the label says the state in words. -->
      <span data-slot="stepper-indicator" aria-hidden="true" [class]="indicatorClasses(status)">
        @if (status === "completed") {
          <svg [wwIcon]="IconCheck" [size]="iconSize()" [class]="markClasses"></svg>
        } @else if (status === "error") {
          <svg [wwIcon]="IconAlertTriangle" [size]="iconSize()" [class]="markClasses"></svg>
        } @else if (isTemplate(step.icon)) {
          <ng-container [ngTemplateOutlet]="step.icon" />
        } @else if (step.icon) {
          <svg [wwIcon]="step.icon" [size]="iconSize()"></svg>
        } @else {
          <span [class]="markClasses">{{ index + 1 }}</span>
        }
      </span>
      <span [class]="textClasses()">
        <span data-slot="stepper-label" [class]="labelClasses(status)">{{ step.label }}<span class="sr-only">, {{ stateOf(status) }}</span></span>
        @if (step.description) {<span data-slot="stepper-description" [class]="descriptionClasses()">{{ step.description }}</span>}
      </span>
    </ng-template>
    <ol data-slot="stepper" [attr.data-orientation]="orientation()" [class]="classes()" [wwRest]="rest">
      @for (step of steps(); track step.id) {
        @let status = statuses()[$index];
        @let context = { $implicit: step, index: $index, status };
        <li
          data-slot="stepper-step"
          [attr.data-completed]="status === 'completed' || null"
          [attr.data-current]="$index === current() || null"
          [attr.data-error]="status === 'error' || null"
          [attr.aria-current]="$index === current() ? 'step' : null"
          [class]="stepClasses(status, $last)"
        >
          @if (status === "completed") {
            <button type="button" data-slot="stepper-back-button" [class]="backClasses()" (click)="picks.next($index)"><ng-container [ngTemplateOutlet]="content" [ngTemplateOutletContext]="context" /></button>
          } @else {
            <div [class]="contentClasses()"><ng-container [ngTemplateOutlet]="content" [ngTemplateOutletContext]="context" /></div>
          }
          <!-- The half line before the indicator belongs to the previous step, so it follows that step's state. -->
          @if (horizontal() && !$first) {
            <span data-slot="stepper-connector" aria-hidden="true" [attr.data-filled]="statuses()[$index - 1] === 'completed' || null" [class]="connectorClasses('before', statuses()[$index - 1])">
              <span data-slot="stepper-connector-cover" [class]="coverClasses.before"></span>
            </span>
          }
          @if (!$last) {
            <span data-slot="stepper-connector" aria-hidden="true" [attr.data-filled]="status === 'completed' || null" [class]="connectorClasses(horizontal() ? 'after' : 'vertical', status)">
              <span data-slot="stepper-connector-cover" [class]="horizontal() ? coverClasses.after : coverClasses.vertical"></span>
            </span>
          }
        </li>
      }
    </ol>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Stepper extends Part {
  readonly steps = input.required<readonly StepperStep[]>()
  /** The index of the current step. */
  readonly current = input.required({ transform: numberAttribute })
  readonly orientation = input<StepperOrientation>("horizontal")
  readonly size = input<StepperSize>("md")
  readonly statusLabels = input<StepperStatusLabels>()
  protected readonly picks = new Subject<number>()
  /** A completed step was pressed, to go back to it. Listen to it once a step is completed. */
  readonly stepSelect = outputFromObservable(this.picks)

  protected readonly statuses = computed(() => this.steps().map((step, index) => stepperStatusFor(step, index, this.current())))
  private readonly words = computed(() => ({ ...defaultStepperStatusLabels, ...this.statusLabels() }))
  protected readonly horizontal = computed(() => this.orientation() === "horizontal")
  protected readonly iconSize = computed(() => stepperIconSize[this.size()])
  protected readonly classes = computed(() => cn(stepperRootClassName, stepperRootOrientationClassNames[this.orientation()], this.class()))
  protected readonly contentClasses = computed(() =>
    cn(stepperContentClassNames[this.orientation()], stepperContentGapClassNames[this.orientation()][this.size()], this.horizontal() && stepperHorizontalContentMinWidthClassNames[this.size()]),
  )
  protected readonly backClasses = computed(() => cn(this.contentClasses(), stepperActionClassName))
  protected readonly textClasses = computed(() => cn("flex min-w-0 flex-col", this.horizontal() && "max-w-full items-center"))
  protected readonly descriptionClasses = computed(() => cn(stepperDescriptionClassName, stepperDescriptionSizeClassNames[this.size()], this.horizontal() && "max-w-full wrap-break-word"))
  protected readonly markClasses = stepperMarkClassName
  protected readonly coverClasses = {
    before: cn(stepperConnectorCoverClassNames.horizontal, stepperCoverDelayClassNames.before),
    after: cn(stepperConnectorCoverClassNames.horizontal, stepperCoverDelayClassNames.after),
    vertical: stepperConnectorCoverClassNames.vertical,
  }
  protected readonly isTemplate = isTemplate
  protected readonly IconAlertTriangle = IconAlertTriangle
  protected readonly IconCheck = IconCheck

  constructor() {
    super()
    effect(() => {
      const [steps, current, statuses] = [this.steps(), this.current(), this.statuses()]
      untracked(() => {
        if (!steps.length) throw new RangeError("Stepper requires at least one step")
        if (!Number.isInteger(current) || current < 0 || current >= steps.length) throw new RangeError("Stepper current must be an index in steps")
        if (statuses.includes("completed") && !this.picks.observed) throw new TypeError("Stepper requires a (stepSelect) listener when a completed step is present")
      })
    })
  }

  /** The state in words, and what a press on a completed step does. */
  protected stateOf(status: StepStatus) {
    const words = this.words()
    return status === "completed" ? `${words.completed}, ${words.goBack}` : words[status]
  }
  protected indicatorClasses(status: StepStatus) {
    return cn(stepperIndicatorClassNames[status], stepperIndicatorSizeClassNames[this.size()])
  }
  protected labelClasses(status: StepStatus) {
    return cn(
      stepperLabelClassNames[status],
      stepperLabelSizeClassNames[this.size()],
      this.horizontal() ? "max-w-full wrap-break-word" : cn("flex items-center", stepperVerticalLabelSizeClassNames[this.size()]),
    )
  }
  protected stepClasses(status: StepStatus, last: boolean) {
    return cn(stepperStepClassNames[this.orientation()], stepperIconClassNames[status], !this.horizontal() && !last && stepperStepSpacingClassNames[this.size()])
  }
  protected connectorClasses(place: "before" | "after" | "vertical", status: StepStatus) {
    const size = this.size()
    if (place === "vertical") return cn(stepperConnectorClassName, "w-0.5 -translate-x-1/2 rtl:translate-x-1/2", stepperVerticalConnectorClassNames[size], stepperConnectorDelayClassNames.vertical)
    return cn(
      place === "before" ? stepperConnectorBaseClassName : stepperConnectorClassName,
      "h-0.5 -translate-y-1/2",
      stepperHorizontalConnectorClassNames[size][place],
      stepperConnectorDelayClassNames[place],
      place === "before" && status === "completed" && "bg-accent",
    )
  }
}
