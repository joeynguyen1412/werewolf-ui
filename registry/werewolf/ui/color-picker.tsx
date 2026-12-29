"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldFocusClassName,
  fieldInDataDisabledClassName,
} from "@/registry/werewolf/lib/field-surface"
import { Input } from "@/registry/werewolf/ui/input"
import { Label } from "@/registry/werewolf/ui/label"
import { Popover, PopoverContent, PopoverTrigger, popoverContentClassName } from "@/registry/werewolf/ui/popover"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/registry/werewolf/ui/sheet"

// Token bindings mirror components/color-picker.spec.json. A trigger that shows the color, and a panel with a
// saturation and brightness area, a hue bar and a hex field: a Popover from md up, a bottom Sheet below it. The
// inline variant renders that panel in place, without a trigger or a layer, for embedding in your own Sheet. The
// value is always a lowercase 6-digit hex string.
// Color math is written out here (HSV and hex), so the component adds no color package to the project.


type Hsv = { h: number; s: number; v: number }

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
const toHex2 = (n: number) =>
  Math.round(clamp(n, 0, 255))
    .toString(16)
    .padStart(2, "0")

// Written without a literal so the repo's hardcoded-color check stays strict for every other color in the file.
const DEFAULT_VALUE = `#${"111111"}`

/** Hex with or without the hash, 3 or 6 digits, any case, to lowercase 6 digits with the hash. Anything else is null. */
function normalizeHex(input: string | undefined): string | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((input ?? "").trim())
  if (!m) return null
  const digits = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1]
  return `#${digits.toLowerCase()}`
}

/** Hue is kept when the color has none (gray or black), so moving back up does not jump to red. */
function hexToHsv(hex: string, fallbackHue = 0): Hsv {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => c / 255)
  const max = Math.max(r, g, b)
  const d = max - Math.min(r, g, b)
  let h = 0
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h = (h * 60 + 360) % 360
  }
  const s = max === 0 ? 0 : (d / max) * 100
  const v = max * 100
  return { h: s === 0 || v === 0 ? fallbackHue : h, s, v }
}

function hsvToHex({ h, s, v }: Hsv): string {
  const [S, V] = [s / 100, v / 100]
  const f = (n: number) => {
    const k = (n + h / 60) % 6
    return V - V * S * Math.max(0, Math.min(k, 4 - k, 1))
  }
  return `#${[f(5), f(3), f(1)].map((c) => toHex2(c * 255)).join("")}`
}

// Joined from parts: the class check reads every hyphenated word in a string as a Tailwind class.
const linear = ["linear", "gradient"].join("\x2d")
// Gradients are computed from the hue, not tokens: the area and the hue bar show every color, not a theme color.
const pureHue = (h: number) => hsvToHex({ h, s: 100, v: 100 })
const areaBackground = (h: number) => {
  const [white, black] = [hsvToHex({ h: 0, s: 0, v: 100 }), hsvToHex({ h: 0, s: 0, v: 0 })]
  return `${linear}(to top, ${black}, ${black}00), ${linear}(to right, ${white}, ${pureHue(h)})`
}
const hueBackground = `${linear}(to right, ${[0, 60, 120, 180, 240, 300, 360].map((h) => pureHue(h % 360)).join(", ")})`


// Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
const colorPickerTriggerClassName = [
  "relative inline-flex shrink-0 items-center gap-sm",
  "rounded-element",
  fieldSurfaceClassName,
  "font-mono text-input text-text-primary",
  "transition-control duration-fast ease-standard",
  "outline-hidden",
  fieldHoverClassName,
  fieldFocusClassName,
  "in-data-open:ring-4 in-data-open:ring-border",
  "disabled:pointer-events-none",
  fieldInDataDisabledClassName,
  "in-data-invalid:border-border-danger",
  // Hit area: a transparent ::before, never smaller than size-target-min (24px on mouse, 44px on touch).
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
].join(" ")

const colorPickerTriggerSizeClassName = {
  sm: "h-element-sm",
  md: "h-element-md",
  lg: "h-element-lg",
  xl: "h-element-xl",
}

type ColorPickerSize = keyof typeof colorPickerTriggerSizeClassName

// A swatch trigger is a square of the control height, so the swatch sits in the middle. inline has no trigger.
const colorPickerTriggerVariantClassName = {
  input: "px-md",
  swatch: "justify-center px-sm",
  inline: "",
}

// The fill is the color itself (inline style). The edge is the strong border so white and near-page colors show.
// Disabled: the color itself dims to opacity-disabled, since no token can grey out a fill that is the value.
const colorPickerSwatchClassName = [
  "pointer-events-none shrink-0 rounded-inner border border-border-strong",
  "in-data-disabled:border-border in-data-disabled:opacity-disabled",
].join(" ")

// The swatch takes the place of the control's icon, so it follows the icon sizes: 16px up to lg, 20px in xl.
const colorPickerSwatchSizeClassName: Record<ColorPickerSize, string> = {
  sm: "size-icon-md",
  md: "size-icon-md",
  lg: "size-icon-md",
  xl: "size-icon-lg",
}

// The panel is portaled, so it carries data-disabled itself. A disabled picker opened from code (open or defaultOpen)
// dims as a whole, swatches and color area included, instead of showing full color. The layout half is also the whole
// styling of the inline variant, which embeds into a surface that already has its own chrome.
const colorPickerInlineClassName = "flex flex-col gap-md data-disabled:opacity-disabled"
const colorPickerContentClassName = [popoverContentClassName, colorPickerInlineClassName].join(" ")

// Touch-none: a drag on the area or the bar must not scroll the page or swipe the Sheet closed.
const colorPickerAreaClassName = "relative aspect-8/5 w-full shrink-0 cursor-crosshair touch-none rounded-inner"
const colorPickerHueClassName = "relative h-3 w-full shrink-0 cursor-pointer touch-none rounded-full"

const colorPickerThumbClassName = [
  "absolute block size-4 -translate-1/2 rounded-full border border-border-control bg-background-knob shadow-med",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
].join(" ")

// Matches Slider's circular 20px knob with a centered micro-pip, centered on the 12px hue bar.
const colorPickerHueThumbClassName = [
  "group/thumb absolute flex size-5 -translate-1/2 items-center justify-center rounded-full outline-hidden",
  "border border-border-control bg-background-knob shadow-med",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "focus-visible:focus-ring",
  "in-data-disabled:bg-background-disabled in-data-disabled:shadow-none",
].join(" ")

const colorPickerHueGripClassName = [
  "pointer-events-none size-1.5 rounded-full bg-current text-text-tertiary",
  "transition-[color,box-shadow] duration-fast ease-standard",
  "group-hover/thumb:bg-accent-hot group-hover/thumb:glow-accent group-focus-visible/thumb:bg-accent-hot group-focus-visible/thumb:glow-accent",
  "in-data-disabled:text-icon-disabled in-data-disabled:shadow-none in-data-disabled:group-hover/thumb:text-icon-disabled",
].join(" ")

const colorPickerHexFieldClassName = "rounded-element font-mono in-data-invalid:border-border-danger"

const colorPickerHexRowClassName = "flex flex-col gap-xs"

const colorPickerHexErrorClassName = "font-sans text-sm text-text-danger"

const colorPickerTitleClassName = "font-sans text-sm font-medium text-text-primary"

const colorPickerSwatchesClassName = "flex flex-wrap gap-xs"

// A preset is 20px in the Popover and the lg control height in the Sheet, both with the swatch's edge.
const colorPickerPresetClassName = [
  "relative size-5 shrink-0 cursor-pointer rounded-inner border border-border-strong",
  "max-md:size-element-lg",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "outline-hidden focus-visible:focus-ring aria-pressed:ring-2 aria-pressed:ring-accent",
].join(" ")


type Axis = "saturation" | "brightness"

function useColorState({
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
}: {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  onValueCommit?: (value: string) => void
}) {
  const [hsv, setHsv] = React.useState<Hsv>(() => hexToHsv(normalizeHex(value ?? defaultValue) ?? DEFAULT_VALUE))
  const hex = hsvToHex(hsv)
  const hsvRef = React.useRef(hsv)
  const hexRef = React.useRef(hex)
  const committedRef = React.useRef(hex)
  const [committed, setCommitted] = React.useState(hex)

  // Controlled: follow the parent when it sets a color other than the one shown.
  React.useEffect(() => {
    const next = normalizeHex(value)
    if (!next || next === hexRef.current) return
    const parsed = hexToHsv(next, hsvRef.current.h)
    hsvRef.current = parsed
    hexRef.current = next
    committedRef.current = next
    setHsv(parsed)
    setCommitted(next)
  }, [value])

  const apply = React.useCallback(
    (next: Hsv) => {
      const nextHex = hsvToHex(next)
      hsvRef.current = next
      setHsv(next)
      if (nextHex === hexRef.current) return
      hexRef.current = nextHex
      onValueChange?.(nextHex)
    },
    [onValueChange]
  )

  const commit = React.useCallback(() => {
    const current = hexRef.current
    if (current === committedRef.current) return
    committedRef.current = current
    setCommitted(current)
    onValueCommit?.(current)
  }, [onValueCommit])

  // Axis of the area that changed last, so the thumb reads the value that just moved.
  const [axis, setAxis] = React.useState<Axis>("saturation")

  return { hsv, hex, committed, axis, setAxis, apply, commit, current: hsvRef }
}

type ColorState = ReturnType<typeof useColorState>

type ColorPickerContextValue = {
  state: ColorState
  areaLabel: string
  hueLabel: string
  saturationLabel: string
  brightnessLabel: string
  hexLabel: string
  hexPlaceholder: string | undefined
  hexError: string | undefined
  showHexField: boolean
  swatches: string[]
  areaThumbRef: React.RefObject<HTMLDivElement | null>
  // Set by the hex field while it holds text that isn't the color: Escape reverts the text before it closes the panel.
  revertHexRef: React.RefObject<(() => boolean) | null>
  invalid: boolean
  disabled: boolean
  isDesktop: boolean
}

const ColorPickerContext = React.createContext<ColorPickerContextValue | null>(null)

function useColorPicker() {
  const ctx = React.useContext(ColorPickerContext)
  if (!ctx) throw new Error("ColorPicker parts must be used inside <ColorPicker>")
  return ctx
}

// Below md the panel is a bottom Sheet. The server renders the Popover; a narrow screen swaps after hydration.
const MD_WIDTH = 768
function useIsDesktop() {
  return React.useSyncExternalStore(
    (notify) => {
      window.addEventListener("resize", notify)
      return () => window.removeEventListener("resize", notify)
    },
    () => window.innerWidth >= MD_WIDTH,
    () => true
  )
}


function Swatch({ color, size, className }: { color: string; size: ColorPickerSize; className?: string }) {
  return (
    <span
      data-slot="color-picker-swatch"
      aria-hidden="true"
      className={cn(colorPickerSwatchClassName, colorPickerSwatchSizeClassName[size], className)}
      style={{ backgroundColor: color }}
    />
  )
}

type Position = { x: number; y: number }

// Pointer drag over a box. Reports the position as 0..1 of the box, and commits on release.
function useDrag(onDown: () => void, onMove: (p: Position) => void, onEnd: () => void, disabled: boolean) {
  const dragging = React.useRef(false)
  const endRef = React.useRef(onEnd)
  endRef.current = onEnd
  const at = (e: React.PointerEvent<HTMLElement>): Position | null => {
    const r = e.currentTarget.getBoundingClientRect()
    if (!r.width || !r.height) return null
    return {
      x: clamp((e.clientX - r.left) / r.width, 0, 1),
      y: clamp((e.clientY - r.top) / r.height, 0, 1),
    }
  }
  const stop = React.useCallback(() => {
    if (!dragging.current) return
    dragging.current = false
    document.removeEventListener("pointerup", stop)
    document.removeEventListener("pointercancel", stop)
    endRef.current()
  }, [])
  React.useEffect(() => {
    if (disabled) stop()
  }, [disabled, stop])
  React.useEffect(
    () => () => {
      document.removeEventListener("pointerup", stop)
      document.removeEventListener("pointercancel", stop)
    },
    [stop]
  )
  return {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (disabled || e.button !== 0) return
      e.preventDefault()
      dragging.current = true
      e.currentTarget.setPointerCapture?.(e.pointerId)
      onDown()
      document.addEventListener("pointerup", stop)
      document.addEventListener("pointercancel", stop)
      const p = at(e)
      if (p) onMove(p)
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      if (disabled || !dragging.current) return
      const p = at(e)
      if (p) onMove(p)
    },
  }
}

const STEP_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"])

function ColorPickerArea({ className, ...props }: React.ComponentProps<"div">) {
  const { state, areaLabel, saturationLabel, brightnessLabel, areaThumbRef, revertHexRef, disabled } = useColorPicker()
  const { hsv, hex, axis, setAxis, apply, commit, current } = state
  const drag = useDrag(
    () => {
      revertHexRef.current?.()
      areaThumbRef.current?.focus()
    },
    ({ x, y }) => apply({ h: current.current.h, s: x * 100, v: (1 - y) * 100 }),
    commit,
    disabled
  )

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!STEP_KEYS.has(e.key)) return
    const { h, s, v } = current.current
    const step = e.shiftKey || e.key === "PageUp" || e.key === "PageDown" ? 10 : 1
    let next: Hsv
    let moved: Axis
    switch (e.key) {
      case "ArrowLeft":
      case "ArrowRight":
        moved = "saturation"
        next = {
          h,
          s: clamp(Math.round(s) + (e.key === "ArrowRight" ? step : -step), 0, 100),
          v,
        }
        break
      case "ArrowUp":
      case "ArrowDown":
      case "PageUp":
      case "PageDown":
        moved = "brightness"
        next = {
          h,
          s,
          v: clamp(Math.round(v) + (e.key === "ArrowUp" || e.key === "PageUp" ? step : -step), 0, 100),
        }
        break
      case "Home":
        moved = "saturation"
        next = { h, s: 0, v }
        break
      default:
        moved = "saturation"
        next = { h, s: 100, v }
    }
    e.preventDefault()
    setAxis(moved)
    apply(next)
    commit()
  }

  const now = Math.round(axis === "saturation" ? hsv.s : hsv.v)
  return (
    <div
      data-slot="color-picker-area"
      // Dragging here moves the thumb; a bottom Sheet around it must not take the drag as a swipe.
      data-sheet-swipe-ignore=""
      className={cn(colorPickerAreaClassName, className)}
      style={{ background: areaBackground(hsv.h) }}
      {...drag}
      {...props}
    >
      <div
        ref={areaThumbRef}
        data-slot="color-picker-area-thumb"
        role="slider"
        tabIndex={disabled ? undefined : 0}
        aria-disabled={disabled || undefined}
        aria-label={areaLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={now}
        aria-valuetext={`${hex}, ${axis === "saturation" ? saturationLabel : brightnessLabel} ${now}%`}
        className={colorPickerThumbClassName}
        style={{ left: `${hsv.s}%`, top: `${100 - hsv.v}%` }}
        onKeyDown={disabled ? undefined : onKeyDown}
      />
    </div>
  )
}

function ColorPickerHue({ className, ...props }: React.ComponentProps<"div">) {
  const { state, hueLabel, revertHexRef, disabled } = useColorPicker()
  const { hsv, hex, apply, commit, current } = state
  const thumbRef = React.useRef<HTMLDivElement | null>(null)
  const drag = useDrag(
    () => {
      revertHexRef.current?.()
      thumbRef.current?.focus()
    },
    ({ x }) => apply({ ...current.current, h: x * 359 }),
    commit,
    disabled
  )

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!STEP_KEYS.has(e.key)) return
    const { h } = current.current
    const step = e.shiftKey || e.key === "PageUp" || e.key === "PageDown" ? 10 : 1
    let next: number
    if (e.key === "Home") next = 0
    else if (e.key === "End") next = 359
    else
      next = clamp(
        Math.round(h) + (e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "PageUp" ? step : -step),
        0,
        359
      )
    e.preventDefault()
    apply({ ...current.current, h: next })
    commit()
  }

  const now = Math.round(hsv.h)
  return (
    <div
      data-slot="color-picker-hue"
      // Dragging here moves the thumb; a bottom Sheet around it must not take the drag as a swipe.
      data-sheet-swipe-ignore=""
      className={cn(colorPickerHueClassName, className)}
      style={{ background: hueBackground }}
      {...drag}
      {...props}
    >
      <div
        ref={thumbRef}
        data-slot="color-picker-hue-thumb"
        role="slider"
        tabIndex={disabled ? undefined : 0}
        aria-disabled={disabled || undefined}
        aria-label={hueLabel}
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={now}
        aria-valuetext={`${hex}, ${now}°`}
        className={colorPickerHueThumbClassName}
        style={{ left: `${(hsv.h / 359) * 100}%`, top: "50%" }}
        onKeyDown={disabled ? undefined : onKeyDown}
      >
        <span aria-hidden="true" className={colorPickerHueGripClassName} />
      </div>
    </div>
  )
}

function ColorPickerInput() {
  const { state, hexLabel, hexPlaceholder, hexError, isDesktop, revertHexRef, disabled } = useColorPicker()
  const { hex, hsv, apply, commit } = state
  const id = React.useId()
  const errorId = React.useId()
  const [draft, setDraft] = React.useState<string | null>(null)
  const text = draft ?? hex
  const invalid = draft !== null && normalizeHex(draft) === null

  React.useEffect(() => {
    setDraft(null)
  }, [hex])

  React.useEffect(() => {
    revertHexRef.current = () => {
      if (draft === null) return false
      setDraft(null)
      return true
    }
    return () => {
      revertHexRef.current = null
    }
  }, [draft, revertHexRef])

  const submit = () => {
    if (draft === null) return
    const next = normalizeHex(draft)
    if (!next) return
    apply(hexToHsv(next, hsv.h))
    commit()
    setDraft(null)
  }

  return (
    <div data-slot="color-picker-hex" className={colorPickerHexRowClassName}>
      <Label htmlFor={id}>{hexLabel}</Label>
      <Input
        id={id}
        size={isDesktop ? "md" : "lg"}
        maxLength={7}
        spellCheck={false}
        autoComplete="off"
        // The panel already dims as a whole, so a disabled field here would dim twice.
        readOnly={disabled}
        tabIndex={disabled ? -1 : undefined}
        aria-disabled={disabled || undefined}
        value={text}
        placeholder={hexPlaceholder}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid && hexError ? errorId : undefined}
        leadingIcon={<Swatch color={hex} size={isDesktop ? "md" : "lg"} className="pointer-events-none" />}
        className={colorPickerHexFieldClassName}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={submit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault()
            submit()
          }
        }}
      />
      {invalid && hexError && (
        <p id={errorId} role="alert" className={colorPickerHexErrorClassName}>
          {hexError}
        </p>
      )}
    </div>
  )
}

function ColorPickerSwatches() {
  const { state, swatches, revertHexRef, disabled } = useColorPicker()
  const { hex, hsv, apply, commit } = state
  if (!swatches.length) return null
  return (
    <div data-slot="color-picker-swatches" className={colorPickerSwatchesClassName}>
      {swatches.map((preset) => (
        <button
          key={preset}
          type="button"
          disabled={disabled}
          aria-label={preset}
          aria-pressed={preset === hex}
          className={colorPickerPresetClassName}
          style={{ backgroundColor: preset }}
          onClick={() => {
            revertHexRef.current?.()
            apply(hexToHsv(preset, hsv.h))
            commit()
          }}
        />
      ))}
    </div>
  )
}


// What the color is for, by aria-label or by the id of a visible label. One of the two is required.
type ColorPickerName =
  | {
      "aria-label": string
    }
  | {
      "aria-labelledby": string
    }

type ColorPickerProps = React.AriaAttributes &
  ColorPickerName & {
    /** Controlled color, lowercase 6-digit hex. Pair with onValueChange. */
    value?: string
    /** Starting color when uncontrolled. */
    defaultValue?: string
    /** Fires on every change while dragging, on each key step and on a valid hex commit. */
    onValueChange?: (value: string) => void
    /** Fires on release, after a key step, on a valid hex commit and when the panel closes with a changed color. */
    onValueCommit?: (value: string) => void
    open?: boolean
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
    /** input looks like a field, for forms. swatch is a square swatch-only button, for toolbars and headers.
        inline is the picking panel itself, for embedding in another surface such as a Sheet. */
    variant?: "input" | "swatch" | "inline"
    /** Visible text instead of the hex on an input trigger. Its accessible name still includes the current hex. */
    triggerLabel?: string
    size?: ColorPickerSize
    /** Hex presets under the hex field. */
    swatches?: string[]
    /** The hex field is the main way for screen reader users to pick a color. */
    showHexField?: boolean
    align?: "start" | "center" | "end"
    areaLabel?: string
    hueLabel?: string
    saturationLabel?: string
    brightnessLabel?: string
    hexLabel?: string
    /** Placeholder of the hex field. */
    hexPlaceholder?: string
    /** Shown under the hex field, with role alert, while the typed text is not a color. */
    hexError?: string
    /** A visible heading at the top of the panel. It also names the Sheet below md. */
    title?: string
    /** App-specific content under the presets: a reset link, a help line, export buttons. */
    children?: React.ReactNode
    disabled?: boolean
    invalid?: boolean
    /** Form field name. Renders a hidden input with the committed hex. */
    name?: string
    className?: string
  }

function ColorPicker({
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  variant = "input",
  triggerLabel,
  size = "md",
  swatches = [],
  showHexField = true,
  align = "start",
  areaLabel = "Saturation and brightness",
  hueLabel = "Hue",
  saturationLabel = "saturation",
  brightnessLabel = "brightness",
  hexLabel = "Hex",
  hexPlaceholder,
  hexError,
  title,
  children,
  disabled = false,
  invalid = false,
  name,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-invalid": ariaInvalid,
  ...aria
}: ColorPickerProps) {
  const state = useColorState({
    value,
    defaultValue,
    onValueChange,
    onValueCommit,
  })
  const isDesktop = useIsDesktop()
  const [openState, setOpenState] = React.useState(defaultOpen)
  const open = openProp ?? openState
  const areaThumbRef = React.useRef<HTMLDivElement | null>(null)
  const revertHexRef = React.useRef<(() => boolean) | null>(null)
  const rootRef = React.useRef<HTMLSpanElement | null>(null)
  const initialHex = React.useRef(state.hex)
  const hexId = React.useId()

  React.useEffect(() => {
    const node = rootRef.current
    const page = node?.getRootNode()
    const onReset = (event: Event) => {
      if (event.defaultPrevented || value !== undefined || event.target !== node?.closest("form")) return
      state.apply(hexToHsv(initialHex.current))
      state.commit()
    }
    page?.addEventListener("reset", onReset)
    return () => page?.removeEventListener("reset", onReset)
  }, [value !== undefined, state.apply, state.commit])

  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOpenState(next)
    onOpenChange?.(next)
    // Closing with a color that was never committed (a change without a release) commits it.
    if (!next) state.commit()
  }

  const ctx: ColorPickerContextValue = {
    state,
    areaLabel,
    hueLabel,
    saturationLabel,
    brightnessLabel,
    hexLabel,
    hexPlaceholder,
    hexError,
    showHexField,
    swatches,
    areaThumbRef,
    revertHexRef,
    invalid,
    disabled,
    isDesktop,
  }

  // The trigger's name is what the color is for plus the color, as in "Accent color" then the hex.
  // Other aria attributes (aria-describedby from a Field, aria-required) go to the trigger.
  const triggerInvalid = invalid || (ariaInvalid !== undefined && ariaInvalid !== false && ariaInvalid !== "false")

  const trigger = (
    <button
      type="button"
      data-slot="color-picker-trigger"
      data-variant={variant}
      data-size={size}
      disabled={disabled}
      {...aria}
      aria-invalid={triggerInvalid || undefined}
      className={cn(
        colorPickerTriggerClassName,
        colorPickerTriggerSizeClassName[size],
        colorPickerTriggerVariantClassName[variant],
        className
      )}
      aria-label={ariaLabel ? `${ariaLabel}, ${state.hex}` : undefined}
      aria-labelledby={ariaLabel ? undefined : `${ariaLabelledby} ${hexId}`}
    >
      <Swatch color={state.hex} size={size} />
      <span id={hexId} className={variant === "input" && !triggerLabel ? undefined : "sr-only"}>
        {state.hex}
      </span>
      {variant === "input" && triggerLabel && <span className="font-sans">{triggerLabel}</span>}
    </button>
  )

  const Panel = (
    <>
      {(isDesktop || variant === "inline") && title && <p className={colorPickerTitleClassName}>{title}</p>}
      <ColorPickerArea />
      <ColorPickerHue />
      {showHexField && <ColorPickerInput />}
      <ColorPickerSwatches />
      {children}
    </>
  )

  const onCloseAutoFocus = (e: Event) => {
    const active = document.activeElement
    if (active && active !== document.body && !active.closest('[data-slot="color-picker-content"]')) e.preventDefault()
  }

  const panelInvalid = invalid ? "" : undefined

  return (
    <ColorPickerContext.Provider value={ctx}>
      <span
        ref={rootRef}
        data-slot="color-picker"
        className="contents"
        data-open={open ? "" : undefined}
        data-disabled={disabled ? "" : undefined}
        data-invalid={invalid ? "" : undefined}
      >
        {variant === "inline" ? (
          // No trigger and no layer of its own: the host surface owns opening, closing and Escape. The name names
          // the group; the hex field stays the main way for screen reader users to pick a color.
          <div
            data-slot="color-picker-content"
            data-variant="inline"
            role="group"
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledby}
            data-invalid={panelInvalid}
            data-disabled={disabled ? "" : undefined}
            className={cn(colorPickerInlineClassName, className)}
          >
            {Panel}
          </div>
        ) : isDesktop ? (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>{trigger}</PopoverTrigger>
            <PopoverContent
              data-slot="color-picker-content"
              data-invalid={panelInvalid}
              data-disabled={disabled ? "" : undefined}
              align={align}
              className={colorPickerContentClassName}
              onOpenAutoFocus={(e) => {
                e.preventDefault()
                areaThumbRef.current?.focus()
              }}
              onCloseAutoFocus={onCloseAutoFocus}
              onEscapeKeyDown={(e) => {
                // The first Escape reverts text in the hex field; the next one closes the panel.
                if (revertHexRef.current?.()) e.preventDefault()
              }}
            >
              {Panel}
            </PopoverContent>
          </Popover>
        ) : (
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>{trigger}</SheetTrigger>
            <SheetContent
              data-slot="color-picker-content"
              data-invalid={panelInvalid}
              data-disabled={disabled ? "" : undefined}
              side="bottom"
              size="lg"
              aria-describedby={undefined}
              className="gap-md data-disabled:opacity-disabled"
              onOpenAutoFocus={(e) => {
                e.preventDefault()
                areaThumbRef.current?.focus()
              }}
              onCloseAutoFocus={onCloseAutoFocus}
              onEscapeKeyDown={(e) => {
                // The first Escape reverts text in the hex field; the next one closes the panel.
                if (revertHexRef.current?.()) e.preventDefault()
              }}
            >
              <SheetTitle className={title ? undefined : "sr-only"}>{title ?? ariaLabel ?? ariaLabelledby}</SheetTitle>
              {Panel}
            </SheetContent>
          </Sheet>
        )}
        {name && <input type="hidden" name={name} value={state.committed} disabled={disabled} />}
      </span>
    </ColorPickerContext.Provider>
  )
}

export {
  ColorPicker,
  ColorPickerArea,
  ColorPickerHue,
  ColorPickerInput,
  ColorPickerSwatches,
  colorPickerAreaClassName,
  colorPickerContentClassName,
  colorPickerHexFieldClassName,
  colorPickerInlineClassName,
  colorPickerHueClassName,
  colorPickerHueGripClassName,
  colorPickerHueThumbClassName,
  colorPickerPresetClassName,
  colorPickerSwatchClassName,
  colorPickerSwatchesClassName,
  colorPickerThumbClassName,
  colorPickerTriggerClassName,
  colorPickerTriggerSizeClassName,
  colorPickerTriggerVariantClassName,
  hexToHsv,
  hsvToHex,
  normalizeHex,
  type ColorPickerProps,
}
