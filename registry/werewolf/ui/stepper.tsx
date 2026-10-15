import * as React from "react"
import { IconAlertTriangle, IconCheck } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"

type StepStatus = "completed" | "current" | "upcoming" | "error"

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
  orientation?: "horizontal" | "vertical"
  statusLabels?: StepperStatusLabels
}

type StepperSelectionProps<Current extends number> = Current extends 0
  ? { current: Current; onStepSelect?: (index: number) => void }
  : { current: Current; onStepSelect: (index: number) => void }

export type StepperProps<Current extends number = number> = StepperBaseProps & StepperSelectionProps<Current>

export const stepperRootClassName = "flex list-none p-0 font-sans"

export const stepperRootOrientationClassNames = {
  horizontal: "w-full flex-row",
  vertical: "flex-col",
} as const

export const stepperStepClassNames = {
  horizontal: "flex min-w-min flex-1 flex-col items-center text-center",
  vertical: "relative flex min-w-0 items-stretch gap-md pb-lg last:pb-0",
} as const

export const stepperActionClassName = [
  "relative min-w-0 rounded-inner px-0 outline-hidden",
  "transition-control duration-fast ease-standard hover:overlay-hover active:overlay-pressed motion-safe:active:scale-pressed",
  "focus-visible:focus-ring",
].join(" ")

export const stepperIndicatorClassNames: Record<StepStatus, string> = {
  upcoming: "relative z-base flex size-6 shrink-0 items-center justify-center rounded-full border border-border-strong bg-background-surface text-xs font-medium text-text-secondary transition-control duration-fast ease-standard",
  completed: "relative z-base flex size-6 shrink-0 items-center justify-center rounded-full border border-border-strong bg-background-surface text-xs font-medium text-text-secondary transition-control duration-fast ease-standard in-data-completed:bg-accent in-data-completed:text-icon-on-accent",
  current: "relative z-base flex size-6 shrink-0 items-center justify-center rounded-full border border-border-strong bg-background-surface text-xs font-medium text-text-secondary transition-control duration-fast ease-standard in-data-current:bg-accent-muted in-data-current:text-text-on-muted",
  error: "relative z-base flex size-6 shrink-0 items-center justify-center rounded-full border border-border-strong bg-background-surface text-xs font-medium text-text-secondary transition-control duration-fast ease-standard in-data-error:border-border-danger in-data-error:text-text-danger",
}

export const stepperLabelClassNames: Record<StepStatus, string> = {
  upcoming: "text-md text-text-secondary",
  completed: "text-md text-text-secondary in-data-completed:text-text-primary",
  current: "text-md text-text-secondary in-data-current:text-text-primary in-data-current:font-medium",
  error: "text-md text-text-secondary in-data-error:text-text-danger",
}

export const stepperDescriptionClassName = "text-sm text-text-tertiary"

export const stepperConnectorClassName = "shrink-0 border-border transition-control duration-fast ease-standard in-data-completed:bg-accent"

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

function StepperIndicator({ step, index, status }: { step: StepperStep; index: number; status: StepStatus }) {
  return (
    <span data-slot="stepper-indicator" className={stepperIndicatorClassNames[status]}>
      {status === "completed" ? (
        <IconCheck aria-hidden="true" size={16} />
      ) : status === "error" ? (
        <IconAlertTriangle aria-hidden="true" size={16} />
      ) : step.icon ? (
        <span aria-hidden="true">{step.icon}</span>
      ) : (
        index + 1
      )}
    </span>
  )
}

function StepperConnector({
  orientation,
  completed,
  hidden = false,
}: {
  orientation: "horizontal" | "vertical"
  completed: boolean
  hidden?: boolean
}) {
  return (
    <span
      data-slot="stepper-connector"
      aria-hidden="true"
      className={cn(
        stepperConnectorClassName,
        orientation === "horizontal"
          ? cn("h-px flex-1", completed ? "bg-accent" : "border-t")
          : cn("absolute bottom-0 start-sm top-2xl w-px -translate-x-1/2 rtl:translate-x-1/2", completed ? "bg-accent" : "border-s"),
        completed && "bg-accent",
        hidden && "invisible"
      )}
    />
  )
}

function StepperStepContent({
  step,
  index,
  status,
  orientation,
  previousCompleted,
  hasNext,
  labels,
}: {
  step: StepperStep
  index: number
  status: StepStatus
  orientation: "horizontal" | "vertical"
  previousCompleted: boolean
  hasNext: boolean
  labels: Required<StepperStatusLabels>
}) {
  const indicator = <StepperIndicator step={step} index={index} status={status} />
  const label = (
    <span
      data-slot="stepper-label"
      className={cn(stepperLabelClassNames[status], orientation === "horizontal" && "block w-full min-w-0 px-xs text-center wrap-break-word")}
    >
      {step.label}
      <span className="sr-only">, {labels[status]}{status === "completed" && `, ${labels.goBack}`}</span>
    </span>
  )
  const description = step.description ? (
    <span
      data-slot="stepper-description"
      className={cn(stepperDescriptionClassName, orientation === "horizontal" && "block w-full min-w-0 px-xs text-center wrap-break-word")}
    >
      {step.description}
    </span>
  ) : null

  if (orientation === "horizontal") {
    return (
      <>
        <span className="flex w-full min-w-0 flex-col items-center gap-xs">
          <span className="flex w-full items-center">
            <StepperConnector orientation="horizontal" completed={previousCompleted} hidden={index === 0} />
            {indicator}
            <StepperConnector orientation="horizontal" completed={status === "completed"} hidden={!hasNext} />
          </span>
          {label}
          {description}
        </span>
      </>
    )
  }

  return (
    <>
      <span className="flex w-6 shrink-0 flex-col items-center">
        {indicator}
        {hasNext && <StepperConnector orientation="vertical" completed={status === "completed"} />}
      </span>
      <span className={cn("flex min-w-0 flex-col gap-xs", hasNext && "pb-lg")}>
        {label}
        {description}
      </span>
    </>
  )
}

function Stepper<const Current extends number = number>({
  steps,
  current,
  orientation = "horizontal",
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
        const previousCompleted = index > 0 && statuses[index - 1] === "completed"
        const canGoBack = status === "completed"
        const content = (
          <StepperStepContent
            step={step}
            index={index}
            status={status}
            orientation={orientation}
            previousCompleted={previousCompleted}
            hasNext={hasNext}
            labels={labels}
          />
        )

        return (
          <li
            key={step.id}
            data-slot="stepper-step"
            data-completed={status === "completed" || undefined}
            data-current={index === current || undefined}
            data-error={status === "error" || undefined}
            aria-current={index === current ? "step" : undefined}
            className={stepperStepClassNames[orientation]}
          >
            {canGoBack ? (
              <button
                type="button"
                data-slot="stepper-back-button"
                onClick={() => onStepSelect?.(index)}
                className={cn(
                  stepperActionClassName,
                  orientation === "horizontal"
                    ? "flex w-full flex-col items-center gap-xs text-center"
                    : // static: the vertical connector is positioned against the step (li), so it reaches the next step.
                      "static flex w-full items-stretch gap-md text-start"
                )}
              >
                {content}
              </button>
            ) : (
              <div className={cn("flex min-w-0", orientation === "horizontal" ? "w-full flex-col items-center gap-xs" : "w-full items-stretch gap-md")}>
                {content}
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}

export { Stepper }
