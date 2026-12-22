import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"

import { cn } from "@/registry/werewolf/lib/utils"

export { default as ToolCall } from "./ToolCall.svelte"

export type ToolCallStatus = "running" | "success" | "error"

export type ToolCallLabels = {
  input?: string
  output?: string
  running?: string
  success?: string
  error?: string
}

// Token bindings mirror components/tool-call.spec.json. Sunken fill with border avoids nested-card shadows in chat streams.
export const toolCallRootClassName =
  "w-full min-w-0 rounded-container border border-border bg-background-sunken font-sans text-text-primary"

export const toolCallHeaderBaseClassName =
  "flex min-h-(--size-element-md) w-full min-w-0 items-center gap-sm px-md py-sm text-start"

export const toolCallTriggerClassName = cn(
  toolCallHeaderBaseClassName,
  // Hit area: a transparent ::before ensures size-target-min (44px on touch) without inflating the compact row.
  "relative cursor-pointer rounded-container outline-hidden",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "data-[state=open]:rounded-b-none"
)

export const toolCallStatusClassNames: Record<ToolCallStatus, string> = {
  running: "inline-flex shrink-0 items-center justify-center text-icon-secondary transition-[color] duration-fast ease-standard",
  success: "inline-flex shrink-0 items-center justify-center text-text-success transition-[color] duration-fast ease-standard",
  error: "inline-flex shrink-0 items-center justify-center text-text-danger transition-[color] duration-fast ease-standard",
}

export const toolCallTitleClassName = "min-w-0 truncate text-sm font-medium text-text-primary"
export const toolCallToolClassName = "min-w-0 truncate font-mono text-xs text-text-tertiary"
export const toolCallDurationClassName = "shrink-0 font-mono text-xs text-text-tertiary tabular-nums"
export const toolCallChevronClassName =
  "inline-flex shrink-0 items-center text-icon-secondary [&_svg]:text-icon-secondary [&_svg]:transition-none [&_svg]:motion-safe:transition-transform [&_svg]:duration-medium [&_svg]:ease-standard data-[state=open]:[&_svg]:rotate-90 rtl:-scale-x-100 rtl:data-[state=open]:[&_svg]:-rotate-90"

// Border and padding sit on the inner body so the collapsing container can shrink to zero height without clipping borders.
export const toolCallContentClassName = [
  "overflow-hidden font-sans text-sm text-text-secondary",
  "[interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter",
  "not-data-initial:starting:opacity-0 motion-safe:not-data-initial:starting:h-0",
  "data-[state=closed]:animate-exit-collapse",
].join(" ")

export const toolCallBodyClassName = "flex flex-col gap-sm border-t border-border p-md"
export const toolCallLabelClassName = "text-xs font-medium text-text-secondary"
export const toolCallPayloadClassName =
  "min-w-0 overflow-x-auto rounded-inner border border-border bg-background-page px-sm py-xs font-mono text-xs text-text-secondary whitespace-pre-wrap wrap-break-word"
export const toolCallPayloadErrorClassName = "border-border-danger bg-background-danger text-text-danger"

export const defaultToolCallLabels: Required<ToolCallLabels> = {
  input: "Input",
  output: "Output",
  running: "Running",
  success: "Completed",
  error: "Failed",
}

export type ToolCallProps = {
  /** Human-readable summary of the step, such as "Search documentation". A snippet takes richer content. */
  title: string | Snippet
  /** Technical or function identifier shown in monospace tertiary text, such as "search_docs". */
  tool?: string
  status?: ToolCallStatus
  /** Formatted elapsed time shown at the trailing edge, such as "420ms". */
  duration?: string
  /** Arguments or query payload shown when expanded. */
  input?: string | Snippet
  /** Result or error message shown when expanded. */
  output?: string | Snippet
  /** Custom detail body shown when expanded. */
  children?: Snippet
  /** Whether the details show: bind it with bind:open, or pass it with onOpenChange. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  labels?: ToolCallLabels
  class?: ClassValue
} & Omit<HTMLAttributes<HTMLDivElement>, "title" | "class" | "children">
