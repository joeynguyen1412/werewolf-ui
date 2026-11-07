"use client"

import * as React from "react"
import { IconCircleCheckFilled, IconCircleDashed } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Checkbox } from "@/registry/werewolf/ui/checkbox"
import { Progress } from "@/registry/werewolf/ui/progress"

export type ChecklistItem = {
  id: string
  label: string
  description?: string
  /** A control that helps finish the task, such as a small Button or Link. Shown while the task is not done. */
  action?: React.ReactNode
  disabled?: boolean
}

export type ChecklistLabels = {
  /** Read by screen readers after a finished task in a read-only checklist. Default "done". */
  done?: string
  /** Read by screen readers after an open task in a read-only checklist. Default "not done". */
  notDone?: string
}

type HeadingLevel = 2 | 3 | 4

export type ChecklistProps = Omit<React.ComponentPropsWithoutRef<"section">, "title" | "defaultValue" | "onChange"> & {
  title: React.ReactNode
  description?: React.ReactNode
  items: readonly ChecklistItem[]
  /** Ids of the finished tasks. */
  value?: readonly string[]
  defaultValue?: readonly string[]
  onValueChange?: (value: string[]) => void
  /** Completion comes from the app: each task shows a status icon instead of a checkbox. */
  readOnly?: boolean
  showProgress?: boolean
  /** The text above the bar. Default "{done} of {total} done". */
  progressText?: (done: number, total: number) => string
  headingLevel?: HeadingLevel
  labels?: ChecklistLabels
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

const DEFAULT_LABELS: Required<ChecklistLabels> = { done: "done", notDone: "not done" }
const defaultProgressText = (done: number, total: number) => `${done} of ${total} done`

function useChecklistValue(
  value: readonly string[] | undefined,
  defaultValue: readonly string[] | undefined,
  onValueChange: ((value: string[]) => void) | undefined
) {
  const [inner, setInner] = React.useState<readonly string[]>(defaultValue ?? [])
  const current = value ?? inner
  const set = (next: string[]) => {
    if (value === undefined) setInner(next)
    onValueChange?.(next)
  }
  return [current, set] as const
}

function Checklist({
  title,
  description,
  items,
  value,
  defaultValue,
  onValueChange,
  readOnly = false,
  showProgress = true,
  progressText = defaultProgressText,
  headingLevel = 3,
  labels,
  className,
  ...props
}: ChecklistProps) {
  const titleId = React.useId()
  const baseId = React.useId()
  const [done, setDone] = useChecklistValue(value, defaultValue, onValueChange)
  const doneSet = new Set(done)
  const count = items.filter((item) => doneSet.has(item.id)).length
  const words = { ...DEFAULT_LABELS, ...labels }
  const Heading = `h${headingLevel}` as const

  const toggle = (id: string, checked: boolean) => {
    // Keep the order of the items, so the value reads the same whatever order the tasks were ticked in.
    const next = items.map((item) => item.id).filter((itemId) => (itemId === id ? checked : doneSet.has(itemId)))
    setDone(next)
  }

  return (
    <section data-slot="checklist" aria-labelledby={titleId} className={cn(checklistRootClassName, className)} {...props}>
      <div data-slot="checklist-header" className={checklistHeaderClassName}>
        <div className="flex flex-col gap-xs">
          <Heading id={titleId} data-slot="checklist-title" className={checklistTitleClassName}>
            {title}
          </Heading>
          {description && (
            <p data-slot="checklist-description" className={checklistDescriptionClassName}>
              {description}
            </p>
          )}
        </div>
        {showProgress && items.length > 0 && (
          <Progress size="sm" value={count} max={items.length} label={progressText(count, items.length)} />
        )}
      </div>
      <ul data-slot="checklist-list" className={checklistListClassName}>
        {items.map((item) => {
          const completed = doneSet.has(item.id)
          const controlId = `${baseId}_${item.id}`
          const descriptionId = `${controlId}_description`
          return (
            <li key={item.id} data-slot="checklist-item" data-completed={completed || undefined} className={checklistItemClassName}>
              <div className={checklistMainClassName}>
                <span
                  data-slot="checklist-control"
                  data-completed={completed || undefined}
                  className={cn(checklistControlClassName, readOnly && checklistIconClassName)}
                >
                  {readOnly ? (
                    completed ? (
                      <IconCircleCheckFilled size={16} aria-hidden="true" />
                    ) : (
                      <IconCircleDashed size={16} aria-hidden="true" />
                    )
                  ) : (
                    <Checkbox
                      id={controlId}
                      checked={completed}
                      disabled={item.disabled}
                      aria-describedby={item.description ? descriptionId : undefined}
                      onCheckedChange={(checked) => toggle(item.id, checked === true)}
                    />
                  )}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-2xs">
                  {readOnly ? (
                    <span data-slot="checklist-label" className={checklistLabelClassName}>
                      {item.label}
                      <span className="sr-only">, {completed ? words.done : words.notDone}</span>
                    </span>
                  ) : (
                    <label htmlFor={controlId} data-slot="checklist-label" className={cn(checklistLabelClassName, "cursor-pointer")}>
                      {item.label}
                    </label>
                  )}
                  {item.description && (
                    <span id={descriptionId} data-slot="checklist-item-description" className={checklistItemDescriptionClassName}>
                      {item.description}
                    </span>
                  )}
                </span>
              </div>
              {item.action && !completed && (
                <span data-slot="checklist-action" className={checklistActionClassName}>
                  {item.action}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export { Checklist }
