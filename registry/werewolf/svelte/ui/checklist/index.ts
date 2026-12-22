import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"

export { default as Checklist } from "./Checklist.svelte"

export type ChecklistItem = {
  id: string
  label: string
  description?: string
  disabled?: boolean
  /** A control that helps finish the task, such as a small Button or Link. Shown while the task is not done. */
  action?: Snippet
}

export type ChecklistLabels = {
  done?: string
  notDone?: string
}

export type ChecklistProps = {
  /** The heading. A snippet takes richer content. */
  title: string | Snippet
  description?: string | Snippet
  items: readonly ChecklistItem[]
  /** The ids of the finished tasks: bind them with bind:value, or pass them with onValueChange. */
  value?: readonly string[]
  defaultValue?: readonly string[]
  /** The finished ids, in the order of items, after each tick. */
  onValueChange?: (value: string[]) => void
  /** Completion comes from the app: each task shows a status icon instead of a checkbox. */
  readOnly?: boolean
  showProgress?: boolean
  /** The text above the bar. Default "{done} of {total} done". */
  progressText?: (done: number, total: number) => string
  headingLevel?: 2 | 3 | 4
  labels?: ChecklistLabels
  class?: ClassValue
} & Omit<HTMLAttributes<HTMLElement>, "title" | "class" | "children">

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
