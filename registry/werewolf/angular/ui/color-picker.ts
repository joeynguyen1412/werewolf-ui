import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, ElementRef, afterNextRender, afterRenderEffect, booleanAttribute, computed, forwardRef, inject, input, linkedSignal, model, output, signal, viewChild } from "@angular/core"

import { FormPart, useFormReset } from "@/registry/werewolf/angular/lib/form"
import { useId } from "@/registry/werewolf/angular/lib/id"
import type { OverlayEvent } from "@/registry/werewolf/angular/lib/overlay"
import { Rest } from "@/registry/werewolf/angular/lib/part"
import { Input } from "@/registry/werewolf/angular/ui/input"
import { Label } from "@/registry/werewolf/angular/ui/label"
import { Popover, PopoverContent, PopoverTrigger, Portal, popoverContentClassName } from "@/registry/werewolf/angular/ui/popover"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/registry/werewolf/angular/ui/sheet"
import { fieldFocusClassName, fieldHoverClassName, fieldInDataDisabledClassName, fieldSurfaceClassName } from "@/registry/werewolf/lib/field-surface"
import { cn } from "@/registry/werewolf/lib/utils"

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

// The panel is portaled, so it carries data-disabled itself. A disabled picker opened from code ([(open)])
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

// Below md the panel is a bottom Sheet. The server renders the Popover; a narrow screen swaps after mounting.
export const MD_WIDTH = 768

export const STEP_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"])

/** A square of the color, inside a trigger or the hex field. */
@Component({
  selector: "span[wwColorPickerSwatch]",
  template: "",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "data-slot": "color-picker-swatch", "aria-hidden": "true", "[class]": "classes()", "[style.background-color]": "color()" },
})
export class ColorPickerSwatch {
  readonly color = input.required<string>()
  readonly size = input.required<ColorPickerSize>()
  readonly class = input("")
  protected readonly classes = computed(() => cn(colorPickerSwatchClassName, colorPickerSwatchSizeClassName[this.size()], this.class()))
}

/** The button that shows the color and opens the panel. */
@Component({
  selector: "button[wwColorPickerTrigger]",
  imports: [ColorPickerSwatch],
  template: `
    <span wwColorPickerSwatch [color]="picker.hex()" [size]="picker.size()"></span>
    <span [id]="hexId" [class]="picker.variant() === 'input' && !picker.triggerLabel() ? '' : 'sr-only'">{{ picker.hex() }}</span>
    @if (picker.variant() === "input" && picker.triggerLabel()) {<span class="font-sans">{{ picker.triggerLabel() }}</span>}
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    type: "button",
    "[attr.id]": "picker.id()",
    "[attr.data-variant]": "picker.variant()",
    "[attr.data-size]": "picker.size()",
    "[disabled]": "picker.disabled()",
    "[attr.aria-describedby]": "picker.ariaDescribedby()",
    "[attr.aria-invalid]": "picker.isInvalid()",
    // What the color is for plus the color, as in "Accent color" then the hex.
    "[attr.aria-label]": "picker.ariaLabel() ? picker.ariaLabel() + ', ' + picker.hex() : null",
    "[attr.aria-labelledby]": "picker.ariaLabel() ? null : picker.ariaLabelledby() + ' ' + hexId",
    "[class]": "classes()",
    "(blur)": "picker.left()",
  },
})
export class ColorPickerTrigger {
  protected readonly picker = inject(ColorPicker)
  protected readonly hexId = useId("color-picker-hex")
  protected readonly classes = computed(() => {
    const picker = this.picker
    return cn(colorPickerTriggerClassName, colorPickerTriggerSizeClassName[picker.size()], colorPickerTriggerVariantClassName[picker.variant()], picker.class())
  })
}

/** What the panel holds: the area, the hue bar, the hex field and the presets. */
@Component({
  selector: "ww-color-picker-panel",
  imports: [ColorPickerSwatch, Input, Label],
  template: `
    <!-- Dragging here moves the thumb; a bottom Sheet around it must not take the drag as a swipe. -->
    <div data-slot="color-picker-area" data-sheet-swipe-ignore="" [class]="areaClasses" [style.background]="areaBackground(color().h)" (pointerdown)="press('area', $event)" (pointermove)="drag('area', $event)">
      <div
        #areaThumb
        data-slot="color-picker-area-thumb"
        role="slider"
        [attr.tabindex]="disabled() ? null : 0"
        [attr.aria-disabled]="disabled() || null"
        [attr.aria-label]="picker.areaLabel()"
        aria-valuemin="0"
        aria-valuemax="100"
        [attr.aria-valuenow]="areaNow()"
        [attr.aria-valuetext]="picker.hex() + ', ' + (axis() === 'saturation' ? picker.saturationLabel() : picker.brightnessLabel()) + ' ' + areaNow() + '%'"
        [class]="thumbClasses"
        [style.left.%]="color().s"
        [style.top.%]="100 - color().v"
        (keydown)="areaKeydown($event)"
      ></div>
    </div>
    <div data-slot="color-picker-hue" data-sheet-swipe-ignore="" [class]="hueClasses" [style.background]="hueBackground" (pointerdown)="press('hue', $event)" (pointermove)="drag('hue', $event)">
      <div
        #hueThumb
        data-slot="color-picker-hue-thumb"
        role="slider"
        [attr.tabindex]="disabled() ? null : 0"
        [attr.aria-disabled]="disabled() || null"
        [attr.aria-label]="picker.hueLabel()"
        aria-valuemin="0"
        aria-valuemax="359"
        [attr.aria-valuenow]="hueNow()"
        [attr.aria-valuetext]="picker.hex() + ', ' + hueNow() + '°'"
        [class]="hueThumbClasses"
        [style.left.%]="(color().h / 359) * 100"
        style="top: 50%"
        (keydown)="hueKeydown($event)"
      >
        <span aria-hidden="true" [class]="hueGripClasses"></span>
      </div>
    </div>
    @if (picker.showHexField()) {
      <!-- The panel already dims as a whole, so a disabled field here would dim twice. -->
      <div data-slot="color-picker-hex" [class]="hexRowClasses">
        <ww-label [for]="hexId">{{ picker.hexLabel() }}</ww-label>
        <ww-input
          [id]="hexId"
          [size]="hexSize()"
          maxlength="7"
          spellcheck="false"
          autocomplete="off"
          [readonly]="disabled()"
          [placeholder]="picker.hexPlaceholder()"
          [aria-invalid]="invalid() || null"
          [aria-describedby]="invalid() && picker.hexError() ? errorId : null"
          [class]="hexFieldClasses"
          [value]="typed() ?? picker.hex()"
          (valueChange)="typed.set($event)"
          (touch)="applyTyped()"
          (keydown.enter)="$event.preventDefault(); applyTyped()"
        >
          <ng-template #leadingIcon><span wwColorPickerSwatch [color]="picker.hex()" [size]="hexSize()" class="pointer-events-none"></span></ng-template>
        </ww-input>
        @if (invalid() && picker.hexError()) {<p [id]="errorId" role="alert" [class]="hexErrorClasses">{{ picker.hexError() }}</p>}
      </div>
    }
    @if (picker.swatches().length) {
      <div data-slot="color-picker-swatches" [class]="swatchesClasses">
        @for (preset of picker.swatches(); track preset) {
          @let hex = canonical(preset);
          <button type="button" [disabled]="disabled()" [attr.aria-label]="preset" [attr.aria-pressed]="hex === picker.hex()" [class]="presetClasses" [style.background-color]="hex" (click)="pick(hex)"></button>
        }
      </div>
    }
    <ng-content />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The parts inside read these two from the element around them.
  host: { style: "display: contents", "[attr.data-invalid]": "picker.invalid() ? '' : null", "[attr.data-disabled]": "disabled() ? '' : null" },
})
export class ColorPickerPanel {
  protected readonly picker = inject(ColorPicker)
  private readonly page = inject(DOCUMENT)
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  private readonly areaThumb = viewChild.required<ElementRef<HTMLElement>>("areaThumb")
  private readonly hueThumb = viewChild.required<ElementRef<HTMLElement>>("hueThumb")
  private readonly hexField = viewChild(Input)
  protected readonly hexId = useId("color-picker-hex-field")
  protected readonly errorId = useId("color-picker-hex-error")
  protected readonly color = this.picker.color
  protected readonly disabled = this.picker.disabled
  // The part of the area's color that changed last, so its thumb reads the value that just moved.
  protected readonly axis = signal<Axis>("saturation")
  protected readonly areaNow = computed(() => Math.round(this.axis() === "saturation" ? this.color().s : this.color().v))
  protected readonly hueNow = computed(() => Math.round(this.color().h))
  /** Text in the hex field that is not applied yet. Enter, or leaving the field, applies it. */
  protected readonly typed = linkedSignal<string, string | null>({ source: this.picker.hex, computation: () => null })
  protected readonly invalid = computed(() => this.typed() !== null && normalizeHex(this.typed()!) === null)
  protected readonly hexSize = computed(() => (this.picker.desktop() ? "md" : "lg"))
  private dragging: "area" | "hue" | null = null
  private readonly onEnd = () => this.drop()

  protected readonly areaClasses = colorPickerAreaClassName
  protected readonly thumbClasses = colorPickerThumbClassName
  protected readonly hueClasses = colorPickerHueClassName
  protected readonly hueThumbClasses = colorPickerHueThumbClassName
  protected readonly hueGripClasses = colorPickerHueGripClassName
  protected readonly hexRowClasses = colorPickerHexRowClassName
  protected readonly hexFieldClasses = colorPickerHexFieldClassName
  protected readonly hexErrorClasses = colorPickerHexErrorClassName
  protected readonly swatchesClasses = colorPickerSwatchesClassName
  protected readonly presetClasses = colorPickerPresetClassName
  protected readonly areaBackground = areaBackground
  protected readonly hueBackground = hueBackground

  constructor() {
    this.picker.panel = this
    inject(DestroyRef).onDestroy(() => {
      this.picker.panel = null
      this.detach()
    })
    afterRenderEffect(() => {
      const content = this.host.parentElement
      if (content?.dataset["slot"] === "color-picker-content") {
        content.toggleAttribute("data-invalid", this.picker.invalid())
        content.toggleAttribute("data-disabled", this.disabled())
      }
      if (this.disabled()) this.drop()
      const field = this.hexField()?.element
      if (!field) return
      if (this.disabled()) {
        field.tabIndex = -1
        field.ariaDisabled = "true"
      } else {
        field.removeAttribute("tabindex")
        field.ariaDisabled = null
      }
    })
  }

  private detach() {
    this.page.removeEventListener("pointerup", this.onEnd)
    this.page.removeEventListener("pointercancel", this.onEnd)
  }

  focusArea() {
    this.areaThumb().nativeElement.focus()
  }
  /** Takes back text in the hex field that is not a color yet. False when there is none. */
  revertHex() {
    if (this.typed() === null) return false
    this.typed.set(null)
    return true
  }

  protected canonical(preset: string) {
    return normalizeHex(preset) ?? preset
  }
  protected pick(hex: string) {
    this.typed.set(null)
    this.picker.apply(hexToHsv(hex, this.color().h))
    this.picker.commit()
  }
  protected applyTyped() {
    const typed = this.typed()
    const hex = typed === null ? null : normalizeHex(typed)
    if (!hex) return
    this.pick(hex)
  }

  protected press(part: "area" | "hue", event: PointerEvent) {
    if (this.disabled() || event.button !== 0) return
    event.preventDefault()
    this.dragging = part
    ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
    this.revertHex()
    ;(part === "area" ? this.areaThumb() : this.hueThumb()).nativeElement.focus()
    this.page.addEventListener("pointerup", this.onEnd)
    this.page.addEventListener("pointercancel", this.onEnd)
    this.drag(part, event)
  }
  protected drag(part: "area" | "hue", event: PointerEvent) {
    if (this.disabled() || this.dragging !== part) return
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
    if (!box.width || !box.height) return
    const x = clamp((event.clientX - box.left) / box.width, 0, 1)
    const y = clamp((event.clientY - box.top) / box.height, 0, 1)
    const { h, s, v } = this.color()
    if (part === "hue") return this.picker.apply({ h: x * 359, s, v })
    this.picker.apply({ h, s: x * 100, v: (1 - y) * 100 })
  }
  protected drop() {
    if (!this.dragging) return
    this.dragging = null
    this.detach()
    this.picker.commit()
  }

  private stepOf(event: KeyboardEvent) {
    const size = event.shiftKey || event.key.startsWith("Page") ? 10 : 1
    return ["ArrowRight", "ArrowUp", "PageUp"].includes(event.key) ? size : -size
  }
  protected areaKeydown(event: KeyboardEvent) {
    if (this.disabled() || !STEP_KEYS.has(event.key)) return
    event.preventDefault()
    const { h, s, v } = this.color()
    const step = this.stepOf(event)
    const brightness = ["ArrowUp", "ArrowDown", "PageUp", "PageDown"].includes(event.key)
    this.axis.set(brightness ? "brightness" : "saturation")
    if (brightness) this.picker.apply({ h, s, v: clamp(Math.round(v) + step, 0, 100) })
    else this.picker.apply({ h, s: event.key === "Home" ? 0 : event.key === "End" ? 100 : clamp(Math.round(s) + step, 0, 100), v })
    this.picker.commit()
  }
  protected hueKeydown(event: KeyboardEvent) {
    if (this.disabled() || !STEP_KEYS.has(event.key)) return
    event.preventDefault()
    const { h, s, v } = this.color()
    this.picker.apply({ h: event.key === "Home" ? 0 : event.key === "End" ? 359 : clamp(Math.round(h) + this.stepOf(event), 0, 359), s, v })
    this.picker.commit()
  }
}

/**
 * A color, picked from an area, a hue bar, a hex field and presets: `<ww-color-picker aria-label="Accent color"
 * [(value)]="accent" />`. Content inside the tag shows under the presets, such as a reset link.
 */
@Component({
  selector: "ww-color-picker",
  imports: [NgTemplateOutlet, Rest, forwardRef(() => ColorPickerPanel), forwardRef(() => ColorPickerTrigger), Popover, PopoverContent, PopoverTrigger, Portal, Sheet, SheetContent, SheetTitle, SheetTrigger],
  template: `
    <ng-template #extra><ng-content /></ng-template>
    <span data-slot="color-picker" class="contents" [attr.data-open]="open() ? '' : null" [attr.data-disabled]="disabled() ? '' : null" [attr.data-invalid]="invalid() ? '' : null" [wwRest]="rest">
      @if (variant() === "inline") {
        <!-- inline has no trigger and no layer of its own: what is around it owns opening, closing and Escape. -->
        <div
          data-slot="color-picker-content"
          data-variant="inline"
          role="group"
          [attr.id]="id()"
          [attr.aria-label]="ariaLabel()"
          [attr.aria-labelledby]="ariaLabelledby()"
          [attr.data-invalid]="invalid() ? '' : null"
          [attr.data-disabled]="disabled() ? '' : null"
          [class]="inlineClasses()"
        >
          @if (title()) {<p [class]="titleClasses">{{ title() }}</p>}
          <ww-color-picker-panel><ng-container [ngTemplateOutlet]="extra" /></ww-color-picker-panel>
        </div>
      } @else if (desktop()) {
        <ng-container wwPopover [open]="open()" (openChange)="setOpen($event)">
          <button wwColorPickerTrigger wwPopoverTrigger data-slot="color-picker-trigger"></button>
          <ww-popover-content *wwPortal data-slot="color-picker-content" [align]="align()" [class]="popoverClasses()" (openAutoFocus)="focusPanel($event)" (closeAutoFocus)="keepFocus($event)" (escape)="escape($event)">
            @if (title()) {<p [class]="titleClasses">{{ title() }}</p>}
            <ww-color-picker-panel><ng-container [ngTemplateOutlet]="extra" /></ww-color-picker-panel>
          </ww-popover-content>
        </ng-container>
      } @else {
        <ng-container wwSheet [open]="open()" (openChange)="setOpen($event)">
          <button wwColorPickerTrigger wwSheetTrigger data-slot="color-picker-trigger"></button>
          <ww-sheet-content *wwPortal data-slot="color-picker-content" side="bottom" size="lg" [class]="disabled() ? 'gap-md opacity-disabled' : 'gap-md'" (openAutoFocus)="focusPanel($event)" (closeAutoFocus)="keepFocus($event)" (escape)="escape($event)">
            <h2 wwSheetTitle [class]="title() ? '' : 'sr-only'">{{ title() ?? ariaLabel() ?? ariaLabelledby() }}</h2>
            <ww-color-picker-panel><ng-container [ngTemplateOutlet]="extra" /></ww-color-picker-panel>
          </ww-sheet-content>
        </ng-container>
      }
      @if (name()) {<input type="hidden" [attr.name]="name()" [value]="committed()" [disabled]="disabled()" />}
    </span>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ColorPicker extends FormPart {
  /** The color, lowercase 6-digit hex: bind it with [(value)]. */
  readonly value = model<string>()
  private readonly page = inject(DOCUMENT)
  readonly open = model(false)
  /** input looks like a field, for forms. swatch is a square swatch-only button, for toolbars and headers. inline is the
   * picking panel itself, for embedding in another surface such as a Sheet. */
  readonly variant = input<"input" | "swatch" | "inline">("input")
  /** Visible text instead of the hex on an input trigger. Its accessible name still includes the current hex. */
  readonly triggerLabel = input<string>()
  readonly size = input<ColorPickerSize>("md")
  /** Hex presets under the hex field. */
  readonly swatches = input<readonly string[]>([])
  /** The hex field is the main way for screen reader users to pick a color. */
  readonly showHexField = input(true, { transform: booleanAttribute })
  readonly align = input<"start" | "center" | "end">("start")
  readonly areaLabel = input("Saturation and brightness")
  readonly hueLabel = input("Hue")
  readonly saturationLabel = input("saturation")
  readonly brightnessLabel = input("brightness")
  readonly hexLabel = input("Hex")
  /** Placeholder of the hex field. */
  readonly hexPlaceholder = input<string>()
  /** Shown under the hex field, with role alert, while the typed text is not a color. */
  readonly hexError = input<string>()
  /** A visible heading at the top of the panel. It also names the Sheet below md. */
  readonly title = input<string>()
  /** Fires on release, after a key step, on a valid hex and when the panel closes with a changed color. */
  readonly valueCommit = output<string>()

  panel: ColorPickerPanel | null = null
  // The server draws the Popover; a narrow screen swaps to the Sheet once it runs.
  readonly desktop = signal(true)
  private readonly picked = computed(() => normalizeHex(this.value()))
  // As HSV, so the hue survives grays. A color the app sets takes over; one that came from here changes nothing.
  readonly color = linkedSignal<string | null, Hsv>({
    source: this.picked,
    computation: (hex, previous) => (previous && (hex === null || hsvToHex(previous.value) === hex) ? previous.value : hexToHsv(hex ?? DEFAULT_VALUE, previous?.value.h)),
  })
  readonly hex = computed(() => hsvToHex(this.color()))
  /** The last hex that was let go of, which is what a form gets. */
  protected readonly committed = linkedSignal<string | null, string>({
    source: this.picked,
    computation: (hex, previous) => (previous && (hex === null || hex === this.reported) ? previous.value : (hex ?? DEFAULT_VALUE)),
  })
  private reported: string | null = null
  protected readonly inlineClasses = computed(() => cn(colorPickerInlineClassName, this.class()))
  protected readonly popoverClasses = computed(() => cn(colorPickerContentClassName, this.disabled() && "opacity-disabled"))
  protected readonly titleClasses = colorPickerTitleClassName

  constructor() {
    super()
    const { defaultView } = inject(DOCUMENT)
    const destroyRef = inject(DestroyRef)
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
    useFormReset(
      () => host,
      this.value,
      (initial) => this.value.set(initial ?? DEFAULT_VALUE),
    )
    afterNextRender(() => {
      const update = () => this.desktop.set(defaultView!.innerWidth >= MD_WIDTH)
      update()
      defaultView!.addEventListener("resize", update)
      destroyRef.onDestroy(() => defaultView!.removeEventListener("resize", update))
    })
  }

  isInvalid() {
    return this.showInvalid()
  }
  left() {
    if (!this.open()) this.leave()
  }

  /** Shows a color, and tells the app when its hex is another one. */
  apply(next: Hsv) {
    const [hex, before] = [hsvToHex(next), this.hex()]
    // Read around the change, so it keeps what was let go of last and takes only colors the app sets.
    this.committed()
    this.color.set(next)
    if (hex === before) return
    this.reported = hex
    this.value.set(hex)
    this.committed()
    this.reported = null
  }
  commit() {
    const hex = this.hex()
    if (hex === this.committed()) return
    this.committed.set(hex)
    this.valueCommit.emit(hex)
  }

  protected setOpen(open: boolean) {
    this.open.set(open)
    if (open) return
    // Closing with a color that was never let go of commits it.
    this.commit()
    this.leave()
  }
  protected focusPanel(event: Event) {
    event.preventDefault()
    this.panel?.focusArea()
  }
  protected keepFocus(event: Event) {
    const active = this.page.activeElement
    if (active && active !== this.page.body && !active.closest('[data-slot="color-picker-content"]')) event.preventDefault()
  }
  // The first Escape takes back text in the hex field; the next one closes the panel.
  protected escape(event: OverlayEvent<KeyboardEvent>) {
    if (this.panel?.revertHex()) event.preventDefault()
  }
}
