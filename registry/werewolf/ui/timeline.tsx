import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"

export type TimelineOrientation = "vertical" | "horizontal"
export type TimelineSize = "sm" | "md" | "lg"
export type TimelineStatus = "default" | "success" | "warning" | "danger" | "info"

export type TimelineStatusLabels = Partial<Record<Exclude<TimelineStatus, "default">, string>>

const DEFAULT_STATUS_LABELS: Required<TimelineStatusLabels> = {
  success: "done",
  warning: "needs attention",
  danger: "failed",
  info: "in progress",
}

type TimelineContextValue = { orientation: TimelineOrientation; size: TimelineSize; labels: Required<TimelineStatusLabels> }
const TimelineContext = React.createContext<TimelineContextValue>({ orientation: "vertical", size: "md", labels: DEFAULT_STATUS_LABELS })
// Whether an item is the last one, so it draws no line and keeps no space after it.
const TimelineLastContext = React.createContext(false)

// Token bindings mirror components/timeline.spec.json. An ordered list of events: each item has a marker (a dot, an
// icon or an avatar) on a connector line, then a title, a time, a description and any content.
export const timelineRootClassNames: Record<TimelineOrientation, string> = {
  vertical: "flex list-none flex-col p-0 font-sans",
  horizontal: "flex w-full list-none flex-row overflow-x-auto p-0 font-sans",
}

export const timelineItemClassNames: Record<TimelineOrientation, string> = {
  vertical: "flex min-w-0",
  horizontal: "flex min-w-0 flex-1 flex-col",
}

export const timelineItemGapClassNames: Record<TimelineSize, string> = { sm: "gap-sm", md: "gap-md", lg: "gap-lg" }

// Horizontal items are equal columns, never narrower than this, so titles keep room to wrap.
const horizontalItemMinWidthClassNames: Record<TimelineSize, string> = { sm: "min-w-32", md: "min-w-40", lg: "min-w-48" }

// The rail holds the marker and the line to the next one. It runs the full height (or width) of the item.
export const timelineRailClassNames: Record<TimelineOrientation, string> = {
  vertical: "flex shrink-0 flex-col items-center",
  horizontal: "flex items-center",
}

// The marker box is the same size for a dot, an icon or an avatar, so titles line up whatever the marker.
export const timelineMarkerBoxSizeClassNames: Record<TimelineSize, string> = { sm: "size-6", md: "size-8", lg: "size-10" }
export const timelineMarkerBoxClassName = "flex shrink-0 items-center justify-center"

export const timelineDotClassNames: Record<TimelineStatus, string> = {
  default: "bg-gray",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
}
export const timelineDotSizeClassNames: Record<TimelineSize, string> = { sm: "size-2", md: "size-2.5", lg: "size-3" }
export const timelineDotBaseClassName = "rounded-full"

export const timelineIconClassNames: Record<TimelineStatus, string> = {
  default: "bg-background-gray text-text-gray",
  success: "bg-background-success text-text-success",
  warning: "bg-background-warning text-text-warning",
  danger: "bg-background-danger text-text-danger",
  info: "bg-background-info text-text-info",
}
export const timelineIconBaseClassName = "flex size-full items-center justify-center rounded-full"
export const timelineIconSizeClassNames: Record<TimelineSize, string> = {
  sm: "[&_svg]:size-3",
  md: "[&_svg]:size-4",
  lg: "[&_svg]:size-5",
}

// The line keeps a gap from both markers.
export const timelineConnectorClassNames: Record<TimelineOrientation, string> = {
  vertical: "my-xs w-px flex-1 bg-background-gray",
  horizontal: "mx-xs h-px flex-1 bg-background-gray",
}

// Space under a vertical item (or after a horizontal one), which the line runs through. The last item has none.
const bodySpacingClassNames: Record<TimelineOrientation, Record<TimelineSize, string>> = {
  vertical: { sm: "pb-lg", md: "pb-xl", lg: "pb-2xl" },
  horizontal: { sm: "pe-md", md: "pe-lg", lg: "pe-xl" },
}

export const timelineBodyClassName = "flex min-w-0 flex-1 flex-col"

// A vertical header is at least as tall as the marker box, so a one-line title sits on the marker's center line.
const verticalHeaderSizeClassNames: Record<TimelineSize, string> = { sm: "min-h-6", md: "min-h-8", lg: "min-h-10" }
export const timelineHeaderClassName = "flex flex-wrap items-baseline gap-x-sm gap-y-2xs"

export const timelineTitleClassName = "min-w-0 font-medium text-text-primary wrap-break-word"
export const timelineTitleSizeClassNames: Record<TimelineSize, string> = { sm: "text-sm", md: "text-md", lg: "text-lg" }

export const timelineTimeClassName = "shrink-0 text-text-tertiary tabular-nums"
export const timelineTimeSizeClassNames: Record<TimelineSize, string> = { sm: "text-xs", md: "text-xs", lg: "text-sm" }

export const timelineDescriptionClassName = "text-text-secondary wrap-break-word"
export const timelineDescriptionSizeClassNames: Record<TimelineSize, string> = { sm: "text-xs", md: "text-sm", lg: "text-md" }

export const timelineContentSizeClassNames: Record<TimelineSize, string> = { sm: "mt-xs", md: "mt-sm", lg: "mt-md" }

export type TimelineProps = React.ComponentPropsWithoutRef<"ol"> & {
  /** vertical stacks events down the page; horizontal lays them out in a row that scrolls when narrow. */
  orientation?: TimelineOrientation
  /** Marker box, text and spacing: 24, 32 or 40px markers. */
  size?: TimelineSize
  /** Words read after a title for each status, since color alone does not reach every reader. */
  statusLabels?: TimelineStatusLabels
}

function Timeline({ orientation = "vertical", size = "md", statusLabels, className, children, ...props }: TimelineProps) {
  const labels = React.useMemo(() => ({ ...DEFAULT_STATUS_LABELS, ...statusLabels }), [statusLabels])
  const value = React.useMemo(() => ({ orientation, size, labels }), [orientation, size, labels])
  return (
    <TimelineContext.Provider value={value}>
      <ol
        data-slot="timeline"
        data-orientation={orientation}
        data-size={size}
        className={cn(timelineRootClassNames[orientation], className)}
        {...props}
      >
        {React.Children.toArray(children).map((child, index, all) => (
          <TimelineLastContext.Provider key={React.isValidElement(child) && child.key != null ? child.key : index} value={index === all.length - 1}>
            {child}
          </TimelineLastContext.Provider>
        ))}
      </ol>
    </TimelineContext.Provider>
  )
}

export type TimelineItemProps = Omit<React.ComponentPropsWithoutRef<"li">, "title"> & {
  /** Colors the marker: default, success, warning, danger or info. */
  status?: TimelineStatus
  /** An icon in a soft status circle, in place of the dot. */
  icon?: React.ReactNode
  /** An Avatar in place of the dot, such as the person who acted. Give it the Timeline's size. */
  avatar?: React.ReactNode
  /** What happened. */
  title?: React.ReactNode
  /** When it happened, as shown, such as 10:42 or 2 hours ago. */
  time?: React.ReactNode
  /** A machine-readable date for time, such as 2026-10-24T10:42. Renders time as a time element. */
  dateTime?: string
  /** A line or two of detail under the title. */
  description?: React.ReactNode
  /** Marks the current event (aria-current="step"). */
  current?: boolean
  /** Children are content under the description, such as a Card, a CodeBlock or Buttons. */
  children?: React.ReactNode
}

function TimelineItem({
  status = "default",
  icon,
  avatar,
  title,
  time,
  dateTime,
  description,
  current,
  className,
  children,
  ...props
}: TimelineItemProps) {
  const { orientation, size, labels } = React.useContext(TimelineContext)
  const last = React.useContext(TimelineLastContext)
  const vertical = orientation === "vertical"
  const marker = avatar ? "avatar" : icon ? "icon" : "dot"
  return (
    <li
      data-slot="timeline-item"
      data-status={status}
      data-marker={marker}
      data-current={current || undefined}
      data-last={last || undefined}
      aria-current={current ? "step" : undefined}
      className={cn(
        timelineItemClassNames[orientation],
        timelineItemGapClassNames[size],
        !vertical && horizontalItemMinWidthClassNames[size],
        className
      )}
      {...props}
    >
      <div data-slot="timeline-rail" aria-hidden="true" className={timelineRailClassNames[orientation]}>
        <span data-slot="timeline-marker" className={cn(timelineMarkerBoxClassName, timelineMarkerBoxSizeClassNames[size])}>
          {avatar ??
            (icon ? (
              <span className={cn(timelineIconBaseClassName, timelineIconClassNames[status], timelineIconSizeClassNames[size])}>{icon}</span>
            ) : (
              <span className={cn(timelineDotBaseClassName, timelineDotClassNames[status], timelineDotSizeClassNames[size])} />
            ))}
        </span>
        {!last && <span data-slot="timeline-connector" className={timelineConnectorClassNames[orientation]} />}
      </div>
      <div
        data-slot="timeline-body"
        className={cn(timelineBodyClassName, !last && bodySpacingClassNames[orientation][size])}
      >
        {(title || time) && (
          <div data-slot="timeline-header" className={cn(timelineHeaderClassName, vertical && "items-center", vertical && verticalHeaderSizeClassNames[size])}>
            {title && (
              <span data-slot="timeline-title" className={cn(timelineTitleClassName, timelineTitleSizeClassNames[size])}>
                {title}
                {status !== "default" && <span className="sr-only">, {labels[status]}</span>}
              </span>
            )}
            {time &&
              (dateTime ? (
                <time data-slot="timeline-time" dateTime={dateTime} className={cn(timelineTimeClassName, timelineTimeSizeClassNames[size])}>
                  {time}
                </time>
              ) : (
                <span data-slot="timeline-time" className={cn(timelineTimeClassName, timelineTimeSizeClassNames[size])}>
                  {time}
                </span>
              ))}
          </div>
        )}
        {description && (
          <p data-slot="timeline-description" className={cn("m-0", timelineDescriptionClassName, timelineDescriptionSizeClassNames[size])}>
            {description}
          </p>
        )}
        {children && (
          <div data-slot="timeline-content" className={cn("min-w-0", timelineContentSizeClassNames[size])}>
            {children}
          </div>
        )}
      </div>
    </li>
  )
}

export { Timeline, TimelineItem }
