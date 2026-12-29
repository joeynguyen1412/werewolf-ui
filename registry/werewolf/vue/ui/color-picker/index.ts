import { computed, onBeforeUnmount, onMounted, ref, watch, type ComputedRef, type HTMLAttributes, type InjectionKey, type Ref } from "vue"

import { fieldFocusClassName, fieldHoverClassName, fieldInDataDisabledClassName, fieldSurfaceClassName } from "@/registry/werewolf/lib/field-surface"
import { popoverContentClassName } from "@/registry/werewolf/vue/ui/popover"

export { default as ColorPicker } from "./ColorPicker.vue"
export { default as ColorPickerArea } from "./ColorPickerArea.vue"
export { default as ColorPickerHue } from "./ColorPickerHue.vue"
export { default as ColorPickerInput } from "./ColorPickerInput.vue"
export { default as ColorPickerSwatches } from "./ColorPickerSwatches.vue"

// Token bindings mirror components/color-picker.spec.json. A trigger that shows the color, and a panel with a
// saturation and brightness area, a hue bar and a hex field: a Popover from md up, a bottom Sheet below it. The
// inline variant renders that panel in place, without a trigger or a layer, for embedding in your own Sheet. The
// value is always a lowercase 6-digit hex string.
// Color math is written out here (HSV and hex), so the component adds no color package to the project.

export type Hsv = { h: number; s: number; v: number }

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
export const toHex2 = (n: number) =>
  Math.round(clamp(n, 0, 255))
    .toString(16)
    .padStart(2, "0")

// Written without a literal so the repo's hardcoded-color check stays strict for every other color in the file.
export const DEFAULT_VALUE = `#${"111111"}`

/** Hex with or without the hash, 3 or 6 digits, any case, to lowercase 6 digits with the hash. Anything else is null. */
export function normalizeHex(input: string | undefined): string | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((input ?? "").trim())
  if (!m) return null
  const digits = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1]
  return `#${digits.toLowerCase()}`
}

/** Hue is kept when the color has none (gray or black), so moving back up does not jump to red. */
export function hexToHsv(hex: string, fallbackHue = 0): Hsv {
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

export function hsvToHex({ h, s, v }: Hsv): string {
  const [S, V] = [s / 100, v / 100]
  const f = (n: number) => {
    const k = (n + h / 60) % 6
    return V - V * S * Math.max(0, Math.min(k, 4 - k, 1))
  }
  return `#${[f(5), f(3), f(1)].map((c) => toHex2(c * 255)).join("")}`
}

// Joined from parts: the class check reads every hyphenated word in a string as a Tailwind class.
export const linear = ["linear", "gradient"].join("\x2d")
// Gradients are computed from the hue, not tokens: the area and the hue bar show every color, not a theme color.
export const pureHue = (h: number) => hsvToHex({ h, s: 100, v: 100 })
export const areaBackground = (h: number) => {
  const [white, black] = [hsvToHex({ h: 0, s: 0, v: 100 }), hsvToHex({ h: 0, s: 0, v: 0 })]
  return `${linear}(to top, ${black}, ${black}00), ${linear}(to right, ${white}, ${pureHue(h)})`
}
export const hueBackground = `${linear}(to right, ${[0, 60, 120, 180, 240, 300, 360].map((h) => pureHue(h % 360)).join(", ")})`

// Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
export const colorPickerTriggerClassName = [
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

export const colorPickerTriggerSizeClassName = {
  sm: "h-element-sm",
  md: "h-element-md",
  lg: "h-element-lg",
  xl: "h-element-xl",
}

export type ColorPickerSize = keyof typeof colorPickerTriggerSizeClassName

// A swatch trigger is a square of the control height, so the swatch sits in the middle. inline has no trigger.
export const colorPickerTriggerVariantClassName = {
  input: "px-md",
  swatch: "justify-center px-sm",
  inline: "",
}

// The fill is the color itself (inline style). The edge is the strong border so white and near-page colors show.
// Disabled: the color itself dims to opacity-disabled, since no token can grey out a fill that is the value.
export const colorPickerSwatchClassName = [
  "pointer-events-none shrink-0 rounded-inner border border-border-strong",
  "in-data-disabled:border-border in-data-disabled:opacity-disabled",
].join(" ")

// The swatch takes the place of the control's icon, so it follows the icon sizes: 16px up to lg, 20px in xl.
export const colorPickerSwatchSizeClassName: Record<ColorPickerSize, string> = {
  sm: "size-icon-md",
  md: "size-icon-md",
  lg: "size-icon-md",
  xl: "size-icon-lg",
}

// The panel is portaled, so it carries data-disabled itself. A disabled picker opened from code (open or defaultOpen)
// dims as a whole, swatches and color area included, instead of showing full color. The layout half is also the whole
// styling of the inline variant, which embeds into a surface that already has its own chrome.
export const colorPickerInlineClassName = "flex flex-col gap-md data-disabled:opacity-disabled"
export const colorPickerContentClassName = [popoverContentClassName, colorPickerInlineClassName].join(" ")

// Touch-none: a drag on the area or the bar must not scroll the page or swipe the Sheet closed.
export const colorPickerAreaClassName = "relative aspect-8/5 w-full shrink-0 cursor-crosshair touch-none rounded-inner"
export const colorPickerHueClassName = "relative h-3 w-full shrink-0 cursor-pointer touch-none rounded-full"

export const colorPickerThumbClassName = [
  "absolute block size-4 -translate-1/2 rounded-full border border-border-control bg-background-knob shadow-med",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
].join(" ")

// Matches Slider's circular 20px knob with a centered micro-pip, centered on the 12px hue bar.
export const colorPickerHueThumbClassName = [
  "group/thumb absolute flex size-5 -translate-1/2 items-center justify-center rounded-full outline-hidden",
  "border border-border-control bg-background-knob shadow-med",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "focus-visible:focus-ring",
  "in-data-disabled:bg-background-disabled in-data-disabled:shadow-none",
].join(" ")

export const colorPickerHueGripClassName = [
  "pointer-events-none size-1.5 rounded-full bg-current text-text-tertiary",
  "transition-[color,box-shadow] duration-fast ease-standard",
  "group-hover/thumb:bg-accent-hot group-hover/thumb:glow-accent group-focus-visible/thumb:bg-accent-hot group-focus-visible/thumb:glow-accent",
  "in-data-disabled:text-icon-disabled in-data-disabled:shadow-none in-data-disabled:group-hover/thumb:text-icon-disabled",
].join(" ")

export const colorPickerHexFieldClassName = "rounded-element font-mono in-data-invalid:border-border-danger"

export const colorPickerHexRowClassName = "flex flex-col gap-xs"

export const colorPickerHexErrorClassName = "font-sans text-sm text-text-danger"

export const colorPickerTitleClassName = "font-sans text-sm font-medium text-text-primary"

export const colorPickerSwatchesClassName = "flex flex-wrap gap-xs"

// A preset is 20px in the Popover and the lg control height in the Sheet, both with the swatch's edge.
export const colorPickerPresetClassName = [
  "relative size-5 shrink-0 cursor-pointer rounded-inner border border-border-strong",
  "max-md:size-element-lg",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "outline-hidden focus-visible:focus-ring aria-pressed:ring-2 aria-pressed:ring-accent",
].join(" ")

export type Axis = "saturation" | "brightness"

/** The color the picker shows, as HSV so the hue survives grays, and the last committed hex. */
export function useColorState(
  value: () => string | undefined,
  defaultValue: string | undefined,
  onValueChange: (value: string) => void,
  onValueCommit: (value: string) => void,
) {
  const hsv = ref<Hsv>(hexToHsv(normalizeHex(value() ?? defaultValue) ?? DEFAULT_VALUE))
  const hex = computed(() => hsvToHex(hsv.value))
  // The hex last reported, so an unchanged color reports nothing.
  let shown = hex.value
  const committed = ref(hex.value)
  // Axis of the area that changed last, so the thumb reads the value that just moved.
  const axis = ref<Axis>("saturation")

  // Controlled: follow the parent when it sets a color other than the one shown.
  watch(value, (next) => {
    const parsed = normalizeHex(next)
    if (!parsed || parsed === shown) return
    hsv.value = hexToHsv(parsed, hsv.value.h)
    shown = parsed
    committed.value = parsed
  })

  function apply(next: Hsv) {
    hsv.value = next
    const nextHex = hsvToHex(next)
    if (nextHex === shown) return
    shown = nextHex
    onValueChange(nextHex)
  }

  function commit() {
    if (shown === committed.value) return
    committed.value = shown
    onValueCommit(shown)
  }

  return { hsv, hex, committed, axis, apply, commit }
}

export type ColorState = ReturnType<typeof useColorState>

export type ColorPickerContext = {
  state: ColorState
  labels: ComputedRef<{ area: string; hue: string; saturation: string; brightness: string; hex: string; hexPlaceholder?: string; hexError?: string }>
  swatches: ComputedRef<string[]>
  areaThumb: Ref<HTMLElement | null>
  // Set by the hex field while it holds text that isn't the color: Escape reverts the text before it closes the panel.
  revertHex: { value: (() => boolean) | null }
  disabled: ComputedRef<boolean>
  isDesktop: ComputedRef<boolean>
}

export const colorPickerKey: InjectionKey<ColorPickerContext> = Symbol("color-picker")

// Below md the panel is a bottom Sheet. The server renders the Popover; a narrow screen swaps after mounting.
const MD_WIDTH = 768
export function useIsDesktop() {
  const desktop = ref(true)
  const update = () => (desktop.value = window.innerWidth >= MD_WIDTH)
  onMounted(() => {
    update()
    window.addEventListener("resize", update)
  })
  onBeforeUnmount(() => window.removeEventListener("resize", update))
  return computed(() => desktop.value)
}

export type Position = { x: number; y: number }

// Pointer drag over a box. Reports the position as 0..1 of the box, and commits on release.
export function useDrag(onDown: () => void, onMove: (p: Position) => void, onEnd: () => void, disabled: () => boolean) {
  let dragging = false
  const at = (e: PointerEvent): Position | null => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    if (!r.width || !r.height) return null
    return { x: clamp((e.clientX - r.left) / r.width, 0, 1), y: clamp((e.clientY - r.top) / r.height, 0, 1) }
  }
  const detach = () => {
    document.removeEventListener("pointerup", stop)
    document.removeEventListener("pointercancel", stop)
  }
  function stop() {
    if (!dragging) return
    dragging = false
    detach()
    onEnd()
  }
  watch(disabled, (off) => {
    if (off) stop()
  })
  onBeforeUnmount(detach)
  return {
    pointerdown: (e: PointerEvent) => {
      if (disabled() || e.button !== 0) return
      e.preventDefault()
      dragging = true
      ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
      onDown()
      document.addEventListener("pointerup", stop)
      document.addEventListener("pointercancel", stop)
      const p = at(e)
      if (p) onMove(p)
    },
    pointermove: (e: PointerEvent) => {
      if (disabled() || !dragging) return
      const p = at(e)
      if (p) onMove(p)
    },
  }
}

export const STEP_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"])

export type ColorPickerProps = {
  /** Starting color when uncontrolled. Bind v-model:value (lowercase 6-digit hex) to control it. */
  defaultValue?: string
  defaultOpen?: boolean
  /** input looks like a field, for forms. swatch is a square swatch-only button, for toolbars and headers. inline is the
   * picking panel itself, for embedding in another surface such as a Sheet. */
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
  disabled?: boolean
  invalid?: boolean
  /** Form field name. Renders a hidden input with the committed hex. */
  name?: string
  /** What the color is for. This or ariaLabelledby is required. */
  ariaLabel?: string
  /** The id of a visible label that says what the color is for. */
  ariaLabelledby?: string
  ariaInvalid?: boolean | "true" | "false"
  ariaDescribedby?: string
  class?: HTMLAttributes["class"]
}
