import * as React from "react"
import { IconAlertTriangle, IconCheck } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"

type StepStatus = "completed" | "current" | "upcoming" | "error"
type StepperOrientation = "horizontal" | "vertical"
type StepperSize = "sm" | "md" | "lg"

export type StepperStep = {
  id: string
  label: string
  description?: string
  status?: "error"
  icon?: React.ReactNode
}

export type StepperStatusLabels = {
  completed?: string
  current?: string
  upcoming?: string
  error?: string
  goBack?: string
}

type StepperBaseProps = Omit<React.ComponentPropsWithoutRef<"ol">, "children"> & {
  steps: readonly StepperStep[]
  orientation?: StepperOrientation
  size?: StepperSize
  statusLabels?: StepperStatusLabels
}

type StepperSelectionProps<Current extends number> = Current extends 0
  ? { current: Current; onStepSelect?: (index: number) => void }
  : { current: Current; onStepSelect: (index: number) => void }

export type StepperProps<Current extends number = number> = StepperBaseProps & StepperSelectionProps<Current>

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
const stepIconBaseClassName = "[&_svg]:text-text-gray"

export const stepperIconClassNames: Record<StepStatus, string> = {
  upcoming: stepIconBaseClassName,
  completed: `${stepIconBaseClassName} data-completed:[&_svg]:text-icon-on-accent`,
  current: `${stepIconBaseClassName} data-current:[&_svg]:text-icon-on-accent`,
  error: `${stepIconBaseClassName} data-error:[&_svg]:text-text-danger`,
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
const horizontalContentMinWidthClassNames: Record<StepperSize, string> = {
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

const indicatorBaseClassName =
  "flex shrink-0 items-center justify-center rounded-full bg-background-gray font-medium text-text-gray tabular-nums transition-control duration-fast ease-standard"

export const stepperIndicatorClassNames: Record<StepStatus, string> = {
  upcoming: indicatorBaseClassName,
  completed: `${indicatorBaseClassName} in-data-completed:bg-accent in-data-completed:text-text-on-accent`,
  current: `${indicatorBaseClassName} in-data-current:bg-accent in-data-current:text-text-on-accent`,
  error: `${indicatorBaseClassName} in-data-error:bg-background-danger in-data-error:text-text-danger`,
}

// The indicator sizes every icon inside it, a step's own icon included: 12, 16 and 20px.
export const stepperIndicatorSizeClassNames: Record<StepperSize, string> = {
  sm: "size-6 text-xs [&_svg]:size-icon-sm",
  md: "size-8 text-sm [&_svg]:size-icon-md",
  lg: "size-10 text-md [&_svg]:size-icon-lg",
}

const ICON_SIZE: Record<StepperSize, number> = { sm: 12, md: 16, lg: 20 }

// A new mark (the check, the warning, the number) fades in while the circle changes color, instead of swapping in one
// frame. Each mark is keyed, so a change of status mounts it again and its starting style applies.
const stepperMarkClassName = "transition-opacity duration-fast ease-standard starting:opacity-0"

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
const verticalLabelSizeClassNames: Record<StepperSize, string> = {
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

const connectorBaseClassName = "pointer-events-none absolute rounded-full bg-background-gray transition-control duration-fast ease-standard"

// The line after a step turns accent once that step is complete.
export const stepperConnectorClassName = `${connectorBaseClassName} in-data-completed:bg-accent`

// A gray cover over the line that shrinks toward the line's far end once the line turns accent, so the accent runs
// along it in the direction of travel (duration-seat ease-seat, like a Progress fill), and grows back when the user
// returns. Under reduced motion it jumps and the line only changes color.
const connectorCoverBaseClassName =
  "pointer-events-none absolute inset-0 rounded-[inherit] bg-background-gray motion-safe:transition-[scale] duration-seat ease-seat"
export const stepperConnectorCoverClassNames: Record<StepperOrientation, string> = {
  horizontal: `${connectorCoverBaseClassName} origin-right rtl:origin-left in-data-filled:scale-x-0`,
  vertical: `${connectorCoverBaseClassName} origin-bottom in-data-filled:scale-y-0`,
}
// Between two horizontal steps the line is two halves. Filling, the half after a step runs first and the half before
// the next step follows it; emptying, the order reverses. A transition takes the delay of the state it moves to.
const coverDelayClassNames = {
  after: "delay-(--duration-seat) in-data-filled:delay-0",
  before: "in-data-filled:delay-(--duration-seat)",
} as const
// Emptying, the line keeps its accent until its cover has grown back over it, so the gray never shows ahead of the
// cover. Filling, it turns accent at once, under the cover.
const connectorDelayClassNames = {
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
const horizontalConnectorClassNames: Record<StepperSize, { before: string; after: string }> = {
  sm: { before: "top-3 start-0 end-[calc(50%+var(--spacing-lg))] rounded-s-none", after: "top-3 start-[calc(50%+var(--spacing-lg))] end-0 rounded-e-none" },
  md: { before: "top-4 start-0 end-[calc(50%+var(--spacing-xl))] rounded-s-none", after: "top-4 start-[calc(50%+var(--spacing-xl))] end-0 rounded-e-none" },
  lg: { before: "top-5 start-0 end-[calc(50%+var(--spacing-2xl))] rounded-s-none", after: "top-5 start-[calc(50%+var(--spacing-2xl))] end-0 rounded-e-none" },
}

// start: the indicator's center. top: the indicator's size plus the gap.
const verticalConnectorClassNames: Record<StepperSize, string> = {
  sm: "start-3 top-7 bottom-xs",
  md: "start-4 top-10 bottom-sm",
  lg: "start-5 top-13 bottom-md",
}

const DEFAULT_STATUS_LABELS: Required<StepperStatusLabels> = {
  completed: "completed",
  current: "current step",
  upcoming: "not reached",
  error: "has an error",
  goBack: "go back to this step",
}

function statusFor(step: StepperStep, index: number, current: number): StepStatus {
  if (step.status === "error") return "error"
  if (index < current) return "completed"
  if (index === current) return "current"
  return "upcoming"
}

function StepperIndicator({ step, index, status, size }: { step: StepperStep; index: number; status: StepStatus; size: StepperSize }) {
  // Hidden from screen readers: the list gives the position and the label says the state in words.
  return (
    <span data-slot="stepper-indicator" aria-hidden="true" className={cn(stepperIndicatorClassNames[status], stepperIndicatorSizeClassNames[size])}>
      {status === "completed" ? (
        <IconCheck key="check" size={ICON_SIZE[size]} className={stepperMarkClassName} />
      ) : status === "error" ? (
        <IconAlertTriangle key="error" size={ICON_SIZE[size]} className={stepperMarkClassName} />
      ) : (
        step.icon ?? (
          <span key="number" className={stepperMarkClassName}>
            {index + 1}
          </span>
        )
      )}
    </span>
  )
}

function StepperConnector({ className, coverClassName, filled }: { className: string; coverClassName: string; filled: boolean }) {
  return (
    <span data-slot="stepper-connector" data-filled={filled || undefined} aria-hidden="true" className={className}>
      <span data-slot="stepper-connector-cover" className={coverClassName} />
    </span>
  )
}

function Stepper<const Current extends number = number>({
  steps,
  current,
  orientation = "horizontal",
  size = "md",
  onStepSelect,
  statusLabels,
  className,
  ...listProps
}: StepperProps<Current>) {
  if (steps.length === 0) throw new RangeError("Stepper requires at least one step")
  if (!Number.isInteger(current) || current < 0 || current >= steps.length) {
    throw new RangeError("Stepper current must be an index in steps")
  }

  const statuses = steps.map((step, index) => statusFor(step, index, current))
  if (statuses.includes("completed") && !onStepSelect) {
    throw new TypeError("Stepper requires onStepSelect when a completed step is present")
  }
  const labels = { ...DEFAULT_STATUS_LABELS, ...statusLabels }
  const horizontal = orientation === "horizontal"
  const contentClassName = cn(
    stepperContentClassNames[orientation],
    stepperContentGapClassNames[orientation][size],
    horizontal && horizontalContentMinWidthClassNames[size]
  )

  return (
    <ol
      data-slot="stepper"
      data-orientation={orientation}
      className={cn(stepperRootClassName, stepperRootOrientationClassNames[orientation], className)}
      {...listProps}
    >
      {steps.map((step, index) => {
        const status = statuses[index]
        const hasNext = index < steps.length - 1
        const content = (
          <>
            <StepperIndicator step={step} index={index} status={status} size={size} />
            <span className={cn("flex min-w-0 flex-col", horizontal && "max-w-full items-center")}>
              <span
                data-slot="stepper-label"
                className={cn(
                  stepperLabelClassNames[status],
                  stepperLabelSizeClassNames[size],
                  horizontal ? "max-w-full wrap-break-word" : cn("flex items-center", verticalLabelSizeClassNames[size])
                )}
              >
                {step.label}
                <span className="sr-only">, {labels[status]}{status === "completed" && `, ${labels.goBack}`}</span>
              </span>
              {step.description && (
                <span
                  data-slot="stepper-description"
                  className={cn(stepperDescriptionClassName, stepperDescriptionSizeClassNames[size], horizontal && "max-w-full wrap-break-word")}
                >
                  {step.description}
                </span>
              )}
            </span>
          </>
        )

        return (
          <li
            key={step.id}
            data-slot="stepper-step"
            data-completed={status === "completed" || undefined}
            data-current={index === current || undefined}
            data-error={status === "error" || undefined}
            aria-current={index === current ? "step" : undefined}
            className={cn(stepperStepClassNames[orientation], stepperIconClassNames[status], !horizontal && hasNext && stepperStepSpacingClassNames[size])}
          >
            {status === "completed" ? (
              <button
                type="button"
                data-slot="stepper-back-button"
                onClick={() => onStepSelect?.(index)}
                className={cn(contentClassName, stepperActionClassName)}
              >
                {content}
              </button>
            ) : (
              <div className={contentClassName}>{content}</div>
            )}
            {horizontal && index > 0 && (
              // The half line before the indicator belongs to the previous step, so it follows that step's state.
              <StepperConnector
                filled={statuses[index - 1] === "completed"}
                className={cn(
                  connectorBaseClassName,
                  "h-0.5 -translate-y-1/2",
                  horizontalConnectorClassNames[size].before,
                  connectorDelayClassNames.before,
                  statuses[index - 1] === "completed" && "bg-accent"
                )}
                coverClassName={cn(stepperConnectorCoverClassNames.horizontal, coverDelayClassNames.before)}
              />
            )}
            {horizontal && hasNext && (
              <StepperConnector
                filled={status === "completed"}
                className={cn(stepperConnectorClassName, "h-0.5 -translate-y-1/2", horizontalConnectorClassNames[size].after, connectorDelayClassNames.after)}
                coverClassName={cn(stepperConnectorCoverClassNames.horizontal, coverDelayClassNames.after)}
              />
            )}
            {!horizontal && hasNext && (
              <StepperConnector
                filled={status === "completed"}
                className={cn(stepperConnectorClassName, "w-0.5 -translate-x-1/2 rtl:translate-x-1/2", verticalConnectorClassNames[size], connectorDelayClassNames.vertical)}
                coverClassName={stepperConnectorCoverClassNames.vertical}
              />
            )}
          </li>
        )
      })}
    </ol>
  )
}

export { Stepper }
