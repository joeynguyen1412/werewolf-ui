import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"

export { default as ResizablePanelGroup } from "./ResizablePanelGroup.svelte"
export { default as ResizablePanel } from "./ResizablePanel.svelte"
export { default as ResizableHandle } from "./ResizableHandle.svelte"

type Orientation = "horizontal" | "vertical"

// Token bindings mirror components/resizable-panels.spec.json. Panels share the group along one axis. Between two
// panels a 1px line moves them: it darkens on hover and takes the focus color while it moves. Its hit area is
// size-target-min wide, so the thin line is easy to grab.
export const resizableGroupClassName = "flex size-full min-h-0 min-w-0 font-sans data-[orientation=vertical]:flex-col has-data-dragging:select-none"
export const resizablePanelClassName = "min-h-0 min-w-0 overflow-auto"
export const resizableHandleClassName = [
  "relative flex shrink-0 items-center justify-center border-border outline-hidden",
  "transition-[border-color] duration-fast ease-standard",
  "hover:border-border-control focus-visible:focus-ring data-dragging:border-focus-ring",
  "before:absolute before:top-1/2 before:left-1/2 before:-translate-1/2",
].join(" ")
export const resizableHandleOrientationClassNames: Record<Orientation, string> = {
  horizontal: "w-0 cursor-col-resize self-stretch border-s before:h-full before:min-w-(--size-target-min)",
  vertical: "h-0 cursor-row-resize border-t before:w-full before:min-h-(--size-target-min)",
}
export const resizableGripClassName =
  "relative z-sticky flex items-center justify-center rounded-inner border border-border bg-background-raised [&_svg]:text-icon-secondary"
export const resizableGripSizeClassNames: Record<Orientation, string> = { horizontal: "h-6 w-4", vertical: "h-4 w-6" }

export const RESIZABLE_DEFAULT_MIN = 10
export const RESIZABLE_DEFAULT_MAX = 90

export type ResizablePanelConfig = { id: string; minSize: number; maxSize: number }

/** Sizes that add up to 100: given sizes first, the rest shared by the panels without one. */
export function initialSizes(defaults: (number | undefined)[]): number[] {
  const given = defaults.reduce<number>((sum, size) => sum + (size ?? 0), 0)
  const open = defaults.filter((size) => size === undefined).length
  const share = open ? Math.max(100 - given, 0) / open : 0
  const sizes = defaults.map((size) => size ?? share)
  const total = sizes.reduce((sum, size) => sum + size, 0) || 1
  return sizes.map((size) => (size / total) * 100)
}

/** Moves the line between panel `index` and the next one so the first is `target` percent, within both limits. */
export function resizePair(sizes: readonly number[], index: number, target: number, panels: readonly ResizablePanelConfig[]): number[] {
  const pair = sizes[index] + sizes[index + 1]
  const low = Math.max(panels[index].minSize, pair - panels[index + 1].maxSize)
  const high = Math.min(panels[index].maxSize, pair - panels[index + 1].minSize)
  const first = Math.min(Math.max(target, low), high)
  const next = [...sizes]
  next[index] = first
  next[index + 1] = pair - first
  return next
}


/** The percent an arrow, Home or End key moves a handle to, or null for any other key. */
export function resizableKeyTarget(
  value: number,
  key: string,
  { min, max, step, orientation, dir }: { min: number; max: number; step: number; orientation: Orientation; dir: "ltr" | "rtl" },
): number | null {
  const clamp = (next: number) => Math.min(Math.max(next, min), max)
  if (key === "Home") return min
  if (key === "End") return max
  const horizontal = orientation === "horizontal"
  const sign =
    !horizontal && key === "ArrowDown"
      ? 1
      : !horizontal && key === "ArrowUp"
        ? -1
        : horizontal && key === "ArrowRight"
          ? dir === "rtl" ? -1 : 1
          : horizontal && key === "ArrowLeft"
            ? dir === "rtl" ? 1 : -1
            : null
  return sign === null ? null : clamp(value + sign * step)
}

export type ResizablePanelRegistration = { id: string; minSize: number; maxSize: number; defaultSize?: number }

export type ResizableGroupContext = {
  readonly orientation: Orientation
  readonly sizes: number[]
  readonly panels: ResizablePanelConfig[]
  readonly keyboardStep: number
  /** A panel joins and learns its place in the page, which moves when panels come before it; the getters stay current. */
  registerPanel: (panel: () => ResizablePanelRegistration, element: () => Element | undefined) => { index: () => number; unregister: () => void }
  /** The panel a handle follows. It resizes that panel and the next. Without an element, the last panel that has joined. */
  handleIndex: (handle?: Element) => number
  resize: (index: number, target: number) => void
  group: () => HTMLElement | null
  commit: () => void
}

export const resizableGroupKey = Symbol("resizable-panel-group")

export type ResizablePanelGroupProps = {
  /** horizontal: panels side by side. vertical: panels stacked. */
  orientation?: Orientation
  onLayout?: (sizes: number[]) => void
  /** Percent a handle moves for each arrow key press. Default 5. */
  keyboardStep?: number
  class?: ClassValue
  children?: Snippet
} & Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "dir">

export type ResizablePanelProps = {
  /** Starting size in percent of the group. Panels without one share what is left. */
  defaultSize?: number
  /** Smallest size in percent. Default 10. */
  minSize?: number
  /** Largest size in percent. Default 90. */
  maxSize?: number
  class?: ClassValue
  children?: Snippet
} & Omit<HTMLAttributes<HTMLDivElement>, "class" | "children">

export type ResizableHandleProps = {
  /** Names the handle for screen readers: "Resize sidebar". */
  label: string
  /** Shows a small grip on the line, for a handle that is hard to find. */
  withHandle?: boolean
  class?: ClassValue
} & Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "role">
