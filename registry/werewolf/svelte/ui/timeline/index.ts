import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"

export { default as Timeline } from "./Timeline.svelte"
export { default as TimelineItem } from "./TimelineItem.svelte"

export type TimelineOrientation = "vertical" | "horizontal"
export type TimelineSize = "sm" | "md" | "lg"
export type TimelineStatus = "default" | "success" | "warning" | "danger" | "info"

export type TimelineStatusLabels = Partial<Record<Exclude<TimelineStatus, "default">, string>>

export const DEFAULT_STATUS_LABELS: Required<TimelineStatusLabels> = {
  success: "done",
  warning: "needs attention",
  danger: "failed",
  info: "in progress",
}

// Token bindings mirror components/timeline.spec.json. An ordered list of events: each item has a marker (a dot, an
// icon or an avatar) on a connector line, then a title, a time, a description and any content.
export const timelineRootClassNames: Record<TimelineOrientation, string> = {
  vertical: "flex list-none flex-col p-0 font-sans",
  horizontal: "flex w-full min-w-max list-none flex-row p-0 font-sans",
}

// A horizontal timeline scrolls in this region, which the keyboard can focus so it can scroll with no links inside.
export const timelineScrollClassName = "w-full min-w-0 overflow-x-auto rounded-inner outline-hidden focus-visible:focus-ring"

export const timelineItemClassNames: Record<TimelineOrientation, string> = {
  vertical: "flex min-w-0",
  horizontal: "flex min-w-0 flex-1 flex-col",
}

export const timelineItemGapClassNames: Record<TimelineSize, string> = { sm: "gap-sm", md: "gap-md", lg: "gap-lg" }

// Horizontal items are equal columns, never narrower than this, so titles keep room to wrap.
export const horizontalItemMinWidthClassNames: Record<TimelineSize, string> = { sm: "min-w-32", md: "min-w-40", lg: "min-w-48" }

// The rail holds the marker and the line to the next one. It runs the full height (or width) of the item.
export const timelineRailClassNames: Record<TimelineOrientation, string> = {
  vertical: "flex shrink-0 flex-col items-center",
  horizontal: "flex items-center",
}

// The marker box is the same size for a dot, an icon or an avatar, so titles line up whatever the marker. These are
// fixed sizes on purpose, not the density-driven size-element-* scale: the marker is not a control, and the line, dot
// and title must line up the same in every density.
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
  sm: "[&_svg]:size-icon-md",
  md: "[&_svg]:size-icon-md",
  lg: "[&_svg]:size-icon-md",
}

// The line keeps a gap from both markers.
export const timelineConnectorClassNames: Record<TimelineOrientation, string> = {
  vertical: "my-xs w-0 flex-1 border-s border-border-strong",
  horizontal: "mx-xs h-0 flex-1 border-t border-border-strong",
}

// Space under a vertical item (or after a horizontal one), which the line runs through. The last item has none.
export const bodySpacingClassNames: Record<TimelineOrientation, Record<TimelineSize, string>> = {
  vertical: { sm: "pb-lg", md: "pb-xl", lg: "pb-2xl" },
  horizontal: { sm: "pe-md", md: "pe-lg", lg: "pe-xl" },
}

export const timelineBodyClassName = "flex min-w-0 flex-1 flex-col"

// A vertical header is at least as tall as the marker box, so a one-line title sits on the marker's center line.
// Fixed sizes on purpose, matching the marker box.
export const verticalHeaderSizeClassNames: Record<TimelineSize, string> = { sm: "min-h-6", md: "min-h-8", lg: "min-h-10" }
// One fixed layout per orientation: vertical keeps the time on the title's row (the title wraps, the time never
// moves); horizontal columns are narrow, so the time always sits under the title.
export const timelineHeaderClassNames: Record<TimelineOrientation, string> = {
  vertical: "flex flex-nowrap items-center gap-x-sm",
  horizontal: "flex flex-col items-start gap-y-2xs",
}

export const timelineTitleClassName = "min-w-0 flex-1 font-medium text-text-primary wrap-break-word"
export const timelineTitleSizeClassNames: Record<TimelineSize, string> = { sm: "text-sm", md: "text-md", lg: "text-lg" }

export const timelineTimeClassName = "shrink-0 text-text-secondary tabular-nums"
export const timelineTimeSizeClassNames: Record<TimelineSize, string> = { sm: "text-xs", md: "text-xs", lg: "text-sm" }

export const timelineDescriptionClassName = "text-text-secondary wrap-break-word"
export const timelineDescriptionSizeClassNames: Record<TimelineSize, string> = { sm: "text-xs", md: "text-sm", lg: "text-md" }

export const timelineContentSizeClassNames: Record<TimelineSize, string> = { sm: "mt-xs", md: "mt-sm", lg: "mt-md" }

export type TimelineContext = {
  readonly orientation: TimelineOrientation
  readonly size: TimelineSize
  readonly labels: Required<TimelineStatusLabels>
  /** Changes each time an item mounts or leaves, so each item checks again whether it is the last. */
  readonly version: number
  register: () => () => void
}
export const timelineKey = Symbol("timeline")

export type TimelineProps = {
  /** vertical stacks events down the page; horizontal lays them out in a row that scrolls when narrow. */
  orientation?: TimelineOrientation
  /** Marker box, text and spacing: 24, 32 or 40px markers. */
  size?: TimelineSize
  /** Words read for each status, since color alone does not reach every reader. */
  statusLabels?: TimelineStatusLabels
  /** Names the scroll region of a horizontal timeline. Default "Timeline". */
  scrollLabel?: string
  class?: ClassValue
  /** TimelineItems. */
  children?: Snippet
} & Omit<HTMLAttributes<HTMLOListElement>, "class" | "children">

// The marker is a dot by default, or the icon snippet in a soft status circle, or the avatar snippet (an Avatar of the
// Timeline's size). The title, time and description take a snippet for richer content than a string.
export type TimelineItemProps = {
  /** Colors the marker: default, success, warning, danger or info. */
  status?: TimelineStatus
  /** What happened. */
  title?: string | Snippet
  /** When it happened, as shown, such as 10:42 or 2 hours ago. */
  time?: string | Snippet
  /** A machine-readable date for time, such as 2026-10-24T10:42. Renders time as a time element. */
  dateTime?: string
  /** A line or two of detail under the title. */
  description?: string | Snippet
  /** An icon in a soft status circle, in place of the dot. */
  icon?: Snippet
  /** An Avatar, in place of the dot. */
  avatar?: Snippet
  /** Marks the current event (aria-current="step"). */
  current?: boolean
  /**
   * The last item draws no line and keeps no space after it. Timeline finds its last item once it is on the page; set
   * last on it yourself so a server-rendered page draws it right from the start.
   */
  last?: boolean
  class?: ClassValue
  children?: Snippet
} & Omit<HTMLAttributes<HTMLLIElement>, "title" | "class" | "children">
