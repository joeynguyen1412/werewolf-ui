"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"
import { stepValue } from "@/registry/werewolf/lib/behaviors"

type Orientation = "horizontal" | "vertical"

export type ResizablePanelGroupProps = Omit<React.ComponentPropsWithoutRef<"div">, "dir"> & {
  /** horizontal: panels side by side. vertical: panels stacked. */
  orientation?: Orientation
  onLayout?: (sizes: number[]) => void
  /** Percent a handle moves for each arrow key press. Default 5. */
  keyboardStep?: number
}

export type ResizablePanelProps = React.ComponentPropsWithoutRef<"div"> & {
  /** Starting size in percent of the group. Panels without one share what is left. */
  defaultSize?: number
  /** Smallest size in percent. Default 10. */
  minSize?: number
  /** Largest size in percent. Default 90. */
  maxSize?: number
}

export type ResizableHandleProps = Omit<React.ComponentPropsWithoutRef<"div">, "role" | "children"> & {
  /** Names the handle for screen readers: "Resize sidebar". */
  label: string
  /** Shows a small grip on the line, for a handle that is hard to find. */
  withHandle?: boolean
}

// Token bindings mirror components/resizable-panels.spec.json. Panels share the group along one axis. Between two
// panels a 1px line moves them: it darkens on hover and takes the focus color while it moves. Its hit area is
// size-target-min wide, so the thin line is easy to grab.
export const resizableGroupClassName = "flex size-full min-h-0 min-w-0 font-sans data-[orientation=vertical]:flex-col"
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
  "relative z-sticky flex items-center justify-center rounded-inner border border-border bg-background-raised bevel-raised shadow-low text-icon-secondary"
const gripSizeClassNames: Record<Orientation, string> = { horizontal: "h-6 w-4", vertical: "h-4 w-6" }
const gripLinesClassNames: Record<Orientation, string> = { horizontal: "flex gap-2xs", vertical: "flex flex-col gap-2xs" }
const gripLineClassNames: Record<Orientation, string> = { horizontal: "h-3 w-px bg-current", vertical: "h-px w-3 bg-current" }

const DEFAULT_MIN = 10
const DEFAULT_MAX = 90

type PanelConfig = { id: string; minSize: number; maxSize: number }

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
export function resizePair(sizes: readonly number[], index: number, target: number, panels: readonly PanelConfig[]): number[] {
  const pair = sizes[index] + sizes[index + 1]
  const low = Math.max(panels[index].minSize, pair - panels[index + 1].maxSize)
  const high = Math.min(panels[index].maxSize, pair - panels[index + 1].minSize)
  const first = Math.min(Math.max(target, low), high)
  const next = [...sizes]
  next[index] = first
  next[index + 1] = pair - first
  return next
}

type GroupContextValue = {
  orientation: Orientation
  sizes: number[]
  panels: PanelConfig[]
  keyboardStep: number
  resize: (index: number, target: number) => void
  groupRef: React.RefObject<HTMLDivElement | null>
  commit: () => void
}

const GroupContext = React.createContext<GroupContextValue | null>(null)
const IndexContext = React.createContext(0)

function useGroup() {
  const group = React.useContext(GroupContext)
  if (!group) throw new Error("ResizablePanel and ResizableHandle must be used inside ResizablePanelGroup")
  return group
}

function ResizablePanelGroup({ orientation = "horizontal", onLayout, keyboardStep = 5, className, children, ...props }: ResizablePanelGroupProps) {
  const baseId = React.useId()
  const groupRef = React.useRef<HTMLDivElement | null>(null)
  const elements = React.Children.toArray(children).filter(React.isValidElement)
  const panelElements = elements.filter((child) => child.type === ResizablePanel) as React.ReactElement<ResizablePanelProps>[]
  const panels: PanelConfig[] = panelElements.map((panel, index) => ({
    id: panel.props.id ?? `${baseId}_panel${index}`,
    minSize: panel.props.minSize ?? DEFAULT_MIN,
    maxSize: panel.props.maxSize ?? DEFAULT_MAX,
  }))
  const [sizes, setSizes] = React.useState(() => initialSizes(panelElements.map((panel) => panel.props.defaultSize)))
  const latest = React.useRef(sizes)
  latest.current = sizes

  const context: GroupContextValue = {
    orientation,
    sizes,
    panels,
    keyboardStep,
    groupRef,
    resize: (index, target) => {
      const next = resizePair(latest.current, index, target, panels)
      latest.current = next
      setSizes(next)
    },
    commit: () => onLayout?.(latest.current),
  }

  // Each panel and handle learns its place from its position among the group's children.
  let panelIndex = -1
  return (
    <GroupContext.Provider value={context}>
      <div ref={groupRef} data-slot="resizable-panel-group" data-orientation={orientation} className={cn(resizableGroupClassName, className)} {...props}>
        {elements.map((child, position) => {
          if (child.type === ResizablePanel) panelIndex += 1
          return (
            <IndexContext.Provider key={child.key ?? position} value={Math.max(panelIndex, 0)}>
              {child}
            </IndexContext.Provider>
          )
        })}
      </div>
    </GroupContext.Provider>
  )
}

function ResizablePanel({ defaultSize: _defaultSize, minSize: _minSize, maxSize: _maxSize, className, style, ...props }: ResizablePanelProps) {
  const group = useGroup()
  const index = React.useContext(IndexContext)
  const size = group.sizes[index] ?? 0
  return (
    <div
      id={group.panels[index]?.id}
      data-slot="resizable-panel"
      className={cn(resizablePanelClassName, className)}
      // Panels grow by their share of the space the handles leave.
      style={{ ...style, flexGrow: size, flexShrink: 1, flexBasis: 0 }}
      {...props}
    />
  )
}

// A handle sits after the panel it resizes, between that panel and the next.
function ResizableHandle({ label, withHandle = false, className, onKeyDown, onPointerDown, ...props }: ResizableHandleProps) {
  const group = useGroup()
  const index = React.useContext(IndexContext)
  const [dragging, setDragging] = React.useState(false)
  const horizontal = group.orientation === "horizontal"
  const panel = group.panels[index]
  const next = group.panels[index + 1]
  if (!panel || !next) throw new Error("ResizableHandle must sit between two ResizablePanels")
  const size = group.sizes[index]
  const pair = size + group.sizes[index + 1]
  const min = Math.max(panel.minSize, pair - next.maxSize)
  const max = Math.min(panel.maxSize, pair - next.minSize)

  const keyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    const rtl = horizontal && getComputedStyle(event.currentTarget).direction === "rtl"
    const target = stepValue(size, event.key, {
      min,
      max,
      step: group.keyboardStep,
      dir: rtl ? "rtl" : "ltr",
      orientation: horizontal ? "horizontal" : "vertical",
    })
    if (target === null) return
    event.preventDefault()
    group.resize(index, target)
    group.commit()
  }

  const pointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(event)
    if (event.defaultPrevented || event.button !== 0) return
    const box = group.groupRef.current?.getBoundingClientRect()
    if (!box) return
    // No text selection while dragging. The line takes the focus color from data-dragging, not a focus ring.
    event.preventDefault()
    const handle = event.currentTarget
    handle.setPointerCapture?.(event.pointerId)
    const total = horizontal ? box.width : box.height
    const start = horizontal ? event.clientX : event.clientY
    const rtl = horizontal && getComputedStyle(handle).direction === "rtl"
    const startSize = size
    setDragging(true)
    const move = (moveEvent: PointerEvent) => {
      const delta = ((horizontal ? moveEvent.clientX : moveEvent.clientY) - start) / (total || 1)
      group.resize(index, startSize + (rtl ? -delta : delta) * 100)
    }
    const end = () => {
      handle.removeEventListener("pointermove", move)
      handle.removeEventListener("pointerup", end)
      handle.removeEventListener("pointercancel", end)
      setDragging(false)
      group.commit()
    }
    handle.addEventListener("pointermove", move)
    handle.addEventListener("pointerup", end)
    handle.addEventListener("pointercancel", end)
  }

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-controls={panel.id}
      aria-orientation={horizontal ? "vertical" : "horizontal"}
      aria-valuenow={Math.round(size)}
      aria-valuemin={Math.round(min)}
      aria-valuemax={Math.round(max)}
      data-slot="resizable-handle"
      data-dragging={dragging || undefined}
      className={cn(resizableHandleClassName, resizableHandleOrientationClassNames[group.orientation], "touch-none", className)}
      onKeyDown={keyDown}
      onPointerDown={pointerDown}
      {...props}
    >
      {withHandle && (
        <span data-slot="resizable-grip" aria-hidden="true" className={cn(resizableGripClassName, gripSizeClassNames[group.orientation])}>
          <span className={gripLinesClassNames[group.orientation]}>
            <span className={gripLineClassNames[group.orientation]} />
            <span className={gripLineClassNames[group.orientation]} />
            <span className={gripLineClassNames[group.orientation]} />
          </span>
        </span>
      )}
    </div>
  )
}

export { ResizablePanelGroup, ResizablePanel, ResizableHandle }
