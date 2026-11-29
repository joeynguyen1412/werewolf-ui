"use client"

import * as React from "react"
import { IconAlertTriangle, IconChevronRight, IconCircleCheck } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { useControllableState } from "@/registry/werewolf/lib/behaviors-state"
import { Spinner } from "@/registry/werewolf/ui/spinner"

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
  running: "inline-flex shrink-0 items-center justify-center text-icon-secondary",
  success: "inline-flex shrink-0 items-center justify-center text-text-success",
  error: "inline-flex shrink-0 items-center justify-center text-text-danger",
}

export const toolCallTitleClassName = "min-w-0 truncate text-sm font-medium text-text-primary"
export const toolCallToolClassName = "min-w-0 truncate font-mono text-xs text-text-tertiary"
export const toolCallDurationClassName = "shrink-0 font-mono text-xs text-text-tertiary tabular-nums"
export const toolCallChevronClassName =
  "inline-flex shrink-0 items-center text-icon-secondary [&_svg]:text-icon-secondary [&_svg]:motion-safe:transition-transform [&_svg]:duration-medium [&_svg]:ease-standard data-[state=open]:[&_svg]:rotate-90 rtl:-scale-x-100 rtl:data-[state=open]:[&_svg]:-rotate-90"

// Border and padding sit on the inner body so the collapsing container can shrink to zero height without clipping borders.
export const toolCallContentClassName = [
  "overflow-hidden font-sans text-sm text-text-secondary",
  "[interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter",
  "starting:opacity-0 motion-safe:starting:h-0",
  "data-[state=closed]:animate-exit-collapse",
].join(" ")

export const toolCallBodyClassName = "flex flex-col gap-sm border-t border-border p-md"
export const toolCallLabelClassName = "text-xs font-medium text-text-secondary"
export const toolCallPayloadClassName =
  "min-w-0 overflow-x-auto rounded-inner border border-border bg-background-page px-sm py-xs font-mono text-xs text-text-secondary whitespace-pre-wrap wrap-break-word"
export const toolCallPayloadErrorClassName = "border-border-danger bg-background-danger text-text-danger"

const DEFAULT_LABELS: Required<ToolCallLabels> = {
  input: "Input",
  output: "Output",
  running: "Running",
  success: "Completed",
  error: "Failed",
}

const hasNode = (node: React.ReactNode) => node !== undefined && node !== null && typeof node !== "boolean"

// Keeps a closing panel mounted until its exit animation ends, so data-[state=closed]:animate-exit-collapse can play.
function usePresence(open: boolean, nodeRef: React.RefObject<HTMLElement | null>) {
  const [mounted, setMounted] = React.useState(open)
  if (open && !mounted) setMounted(true)

  React.useLayoutEffect(() => {
    if (open || !mounted) return
    const node = nodeRef.current
    const animation = node ? getComputedStyle(node).animationName : ""
    if (!node || !animation || animation === "none") {
      setMounted(false)
      return
    }
    const done = (event: AnimationEvent) => {
      if (event.target === node) setMounted(false)
    }
    node.addEventListener("animationend", done)
    node.addEventListener("animationcancel", done)
    return () => {
      node.removeEventListener("animationend", done)
      node.removeEventListener("animationcancel", done)
    }
  }, [open, mounted, nodeRef])

  return mounted
}

export type ToolCallProps = Omit<React.ComponentPropsWithoutRef<"div">, "title"> & {
  /** Human-readable summary of the step, such as "Search documentation". */
  title: React.ReactNode
  /** Technical or function identifier shown in monospace tertiary text, such as "search_docs". */
  tool?: string
  status?: ToolCallStatus
  /** Formatted elapsed time shown at the trailing edge, such as "420ms". */
  duration?: string
  /** Arguments or query payload shown when expanded. */
  input?: React.ReactNode
  /** Result or error message shown when expanded. */
  output?: React.ReactNode
  /** Custom detail body shown when expanded. */
  children?: React.ReactNode
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  labels?: ToolCallLabels
}

function ToolCall({
  title,
  tool,
  status = "success",
  duration,
  input,
  output,
  children,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  labels,
  className,
  ...props
}: ToolCallProps) {
  const expandable = hasNode(input) || hasNode(output) || hasNode(children)
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  })
  const isOpen = expandable && open
  const contentRef = React.useRef<HTMLDivElement>(null)
  const mounted = usePresence(isOpen, contentRef)
  const triggerId = React.useId()
  const contentId = React.useId()
  const words = { ...DEFAULT_LABELS, ...labels }

  const headerContent = (
    <>
      <span data-slot="tool-call-status" data-status={status} className={toolCallStatusClassNames[status]}>
        {status === "running" ? (
          <Spinner size="sm" label={words.running} />
        ) : status === "error" ? (
          <>
            <IconAlertTriangle size={16} aria-hidden="true" />
            <span className="sr-only">{words.error}</span>
          </>
        ) : (
          <>
            <IconCircleCheck size={16} aria-hidden="true" />
            <span className="sr-only">{words.success}</span>
          </>
        )}
      </span>
      <span className="flex min-w-0 flex-1 items-baseline gap-sm">
        <span data-slot="tool-call-title" className={toolCallTitleClassName}>
          {title}
        </span>
        {tool && (
          <span data-slot="tool-call-tool" className={toolCallToolClassName}>
            {tool}
          </span>
        )}
      </span>
      {(duration || expandable) && (
        <span className="ms-auto flex shrink-0 items-center gap-sm">
          {duration && (
            <span data-slot="tool-call-duration" className={toolCallDurationClassName}>
              {duration}
            </span>
          )}
          {expandable && (
            <span
              data-slot="tool-call-chevron"
              data-state={isOpen ? "open" : "closed"}
              aria-hidden="true"
              className={toolCallChevronClassName}
            >
              <IconChevronRight size={16} aria-hidden="true" />
            </span>
          )}
        </span>
      )}
    </>
  )

  return (
    <div
      data-slot="tool-call"
      data-status={status}
      data-state={expandable ? (isOpen ? "open" : "closed") : undefined}
      className={cn(toolCallRootClassName, className)}
      {...props}
    >
      {expandable ? (
        <button
          id={triggerId}
          type="button"
          data-slot="tool-call-header"
          data-state={isOpen ? "open" : "closed"}
          aria-expanded={isOpen}
          aria-controls={contentId}
          onClick={() => setOpen((prev) => !prev)}
          className={toolCallTriggerClassName}
        >
          {headerContent}
        </button>
      ) : (
        <div data-slot="tool-call-header" className={toolCallHeaderBaseClassName}>
          {headerContent}
        </div>
      )}
      {expandable && mounted && (
        <div
          ref={contentRef}
          id={contentId}
          role="region"
          aria-labelledby={triggerId}
          data-slot="tool-call-content"
          data-state={isOpen ? "open" : "closed"}
          className={toolCallContentClassName}
        >
          <div data-slot="tool-call-body" className={toolCallBodyClassName}>
            {hasNode(input) && (
              <div data-slot="tool-call-section" className="flex flex-col gap-xs">
                <span data-slot="tool-call-label" className={toolCallLabelClassName}>
                  {words.input}
                </span>
                <div data-slot="tool-call-payload" className={toolCallPayloadClassName}>
                  {input}
                </div>
              </div>
            )}
            {hasNode(output) && (
              <div data-slot="tool-call-section" className="flex flex-col gap-xs">
                <span data-slot="tool-call-label" className={toolCallLabelClassName}>
                  {words.output}
                </span>
                <div
                  data-slot="tool-call-payload"
                  data-status={status === "error" ? "error" : undefined}
                  className={cn(toolCallPayloadClassName, status === "error" && toolCallPayloadErrorClassName)}
                >
                  {output}
                </div>
              </div>
            )}
            {hasNode(children) && (
              <div data-slot="tool-call-custom" className="min-w-0 text-sm text-text-secondary">
                {children}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export { ToolCall }
