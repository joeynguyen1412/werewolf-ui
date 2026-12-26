import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, TemplateRef, booleanAttribute, computed, contentChild, input, numberAttribute } from "@angular/core"
import { cva, type VariantProps } from "class-variance-authority"

import { isTemplate, type Content } from "@/registry/werewolf/angular/lib/content"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

// The bar is a sleek 12px recessed channel (matching Tabs segmented inset: 1px border + 2px p-2xs = 6px inner accent bar).
// size only changes a circle or half circle.
export const progressCva = cva("relative h-3 w-full shrink-0", {
  variants: {
    size: {
      sm: "",
      md: "",
    },
  },
  defaultVariants: {
    size: "md",
  },
})

export const progressVariants = (...args: Parameters<typeof progressCva>) =>
  cn(progressCva(...args))

// Recessed sliding channel (identical surface & inset to Tabs segmented); the accent pill glides inside it.
export const progressTrackClassName =
  "relative size-full rounded-full border border-transparent bg-background-track p-2xs shadow-inset"

export const progressIndicatorClassName = [
  "absolute inset-y-0 rounded-full surface-heat-track glow-accent",
  "transition-none motion-safe:transition-[width,inset-inline-start] duration-seat ease-seat",
  "data-[state=indeterminate]:motion-safe:animate-pulse",
].join(" ")

export const barFillClassName = "start-0 w-(--progress)"

export const barFullClassName = "start-0 w-full"

export const barIdleFillClassName = "start-[calc(100%_/_3)] w-[calc(100%_/_3)]"

// The arc. A circle or half circle has no box to split, so each stroke is its own dash.
export const progressArcMotionClassName =
  "transition-none motion-safe:transition-[stroke-dashoffset] duration-medium ease-standard"

export const progressArcClassName = [
  "stroke-accent",
  progressArcMotionClassName,
  "data-[state=indeterminate]:motion-safe:animate-pulse",
].join(" ")

export const progressWrapperClassName = "flex w-full flex-col gap-xs"

export const progressShapeWrapperClassName = "flex w-fit flex-col items-center gap-xs"

export const progressHeaderClassName = "flex items-baseline gap-sm"

export const progressLabelClassName =
  "font-sans text-sm font-medium text-text-primary"

export const progressValueClassName =
  "font-sans text-sm text-text-secondary tabular-nums"

export const RING = {
  sm: { box: 80 },
  md: { box: 112 },
} as const

export const RING_STROKE = 12

export const VISIBLE_GAP_PX = 4

export type ProgressShape = "bar" | "circle" | "semicircle"

export type Span = { start: number; length: number; cap: "round" | "butt" }

export type Dash = { array?: string; offset?: number; cap: "round" | "butt" }

export function ringGeometry(size: "sm" | "md", semicircle: boolean) {
  const box = RING[size].box
  const r = (box - RING_STROKE) / 2
  const cx = box / 2
  const cy = semicircle ? r + RING_STROKE / 2 : box / 2
  const height = semicircle ? r + RING_STROKE : box
  return { box, r, cx, cy, height }
}

export function round3(n: number) {
  return Math.round(n * 1000) / 1000
}

// Each round cap sticks out by half the stroke, so the centerline retreats 8px because the visible gap is 4px.
export function capInset(length: number) {
  return ((RING_STROKE / 2 + VISIBLE_GAP_PX / 2) / length) * 100
}

export function buttInset(length: number) {
  return ((RING_STROKE / 2 + VISIBLE_GAP_PX) / length) * 100
}

export function clip(start: number, end: number, cap: Span["cap"]): Span | null {
  if (end - start <= 0.05) return null
  return { start, length: end - start, cap }
}

export function ringSpans(
  r: number,
  semicircle: boolean,
  percent: number | undefined,
) {
  const length = (semicircle ? Math.PI : 2 * Math.PI) * r
  const inset = capInset(length)
  const butt = buttInset(length)
  if (percent === undefined) {
    const lead = 100 / 3
    return {
      accent: clip(lead + inset, lead * 2 - inset, "round"),
      gray: [
        clip(0, lead - inset, "round"),
        clip(lead * 2 + inset, 100, "round"),
      ].filter((span): span is Span => span !== null),
    }
  }
  const openCap: Span["cap"] = semicircle ? "round" : "butt"
  if (percent <= 0)
    return { accent: null, gray: [{ start: 0, length: 100, cap: openCap }] }
  if (percent >= 100)
    return { accent: { start: 0, length: 100, cap: openCap }, gray: [] }
  const seam = semicircle ? 0 : inset
  let accent = clip(seam, percent - inset, "round")
  let gray = clip(percent + inset, 100 - seam, "round")
  if (!accent) {
    accent = clip(0, percent, "butt")
    gray = clip(percent + butt, 100 - (semicircle ? 0 : butt), "round")
  } else if (!gray) {
    accent = clip(semicircle ? 0 : butt, percent - butt, "round")
    gray = clip(percent, 100, "butt")
  }
  return { accent, gray: gray ? [gray] : [] }
}

export function dashOf(spans: Span[]): Dash | null {
  if (spans.length === 0) return null
  if (spans.length === 1) {
    const span = spans[0]
    if (span.start <= 0.001 && span.length >= 99.999) return { cap: span.cap }
    return {
      array: `${round3(span.length)} 100`,
      offset: span.start <= 0.001 ? undefined : round3(-span.start),
      cap: span.cap,
    }
  }
  const [a, b] = spans
  const gap = b.start - (a.start + a.length)
  const lead = a.start > 0.001 ? `0 ${round3(a.start)} ` : ""
  return {
    array: `${lead}${round3(a.length)} ${round3(gap)} ${round3(b.length)} 100`,
    cap: "round",
  }
}

/** The amount a value and max show: the percentage, the clamped value, the state and the text screen readers hear. */
export function progressState(value: number | null | undefined, max: number) {
  const known = typeof value === "number" && Number.isFinite(value) && max > 0
  const valueNow = known ? Math.min(Math.max(value, 0), max) : undefined
  const percent = valueNow === undefined ? undefined : Math.round((valueNow / max) * 100)
  const state = percent === undefined ? "indeterminate" : percent === 100 ? "complete" : "loading"
  return { valueNow, percent, state, valueText: percent === undefined ? undefined : `${percent}%` }
}

/** `<ww-progress [value]="60" label="Uploading" showValue />` */
@Component({
  selector: "ww-progress",
  imports: [NgTemplateOutlet, Rest],
  template: `
    @let now = current();
    @let text = labelTemplate() ?? label();
    @if (framed()) {
      <div data-slot="progress-wrapper" [class]="wrapperClasses()">
        <div data-slot="progress-header" [class]="headerClasses">
          @if (text) {<span [id]="labelId" data-slot="progress-label" [class]="labelClasses">@if (isTemplate(text)) {<ng-container [ngTemplateOutlet]="text" />} @else {{{ text }}}</span>}
          @if (headerValue()) {<span data-slot="progress-value" aria-hidden="true" [class]="cn(valueClasses, 'ms-auto')">{{ now.valueText }}</span>}
        </div>
        <ng-container [ngTemplateOutlet]="meter" />
      </div>
    } @else {
      <ng-container [ngTemplateOutlet]="meter" />
    }
    <ng-template #meter>
      <div
        data-slot="progress"
        role="progressbar"
        [attr.data-variant]="variant()"
        [attr.data-size]="size()"
        [attr.data-state]="now.state"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="text ? labelId : ariaLabelledby()"
        [attr.aria-valuemin]="0"
        [attr.aria-valuemax]="max()"
        [attr.aria-valuenow]="now.valueNow"
        [attr.aria-valuetext]="now.valueText"
        [class]="meterClasses()"
        [style.--progress]="variant() === 'bar' && now.percent !== undefined ? now.percent + '%' : null"
        [wwRest]="rest"
      >
        @if (variant() === "bar") {
          <div data-slot="progress-track" [class]="trackClasses">
            <div class="relative size-full">
              @if (now.percent !== 0) {<div data-slot="progress-indicator" [attr.data-state]="now.state" [class]="fillClasses()"></div>}
            </div>
          </div>
        } @else {
          @let shape = ring();
          <svg aria-hidden="true" [attr.viewBox]="'0 0 ' + shape.box + ' ' + shape.height" [class]="cn('h-auto overflow-visible rtl:[transform:scaleX(-1)]', size() === 'sm' ? 'w-20' : 'w-28')">
            <defs>
              <pattern [id]="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <path d="M 0 0 V 6" class="stroke-border" stroke-width="1" />
              </pattern>
            </defs>
            <g [attr.transform]="variant() === 'semicircle' ? null : 'rotate(-90 ' + shape.cx + ' ' + shape.cy + ')'">
              @for (stroke of shape.strokes; track $index) {
                @if (variant() === "semicircle") {
                  <path
                    [attr.d]="shape.d"
                    fill="none"
                    [attr.stroke-width]="stroke.width"
                    [attr.stroke-linecap]="stroke.dash.cap"
                    pathLength="100"
                    [attr.stroke-dasharray]="stroke.dash.array"
                    [attr.stroke-dashoffset]="stroke.dash.offset"
                    [attr.data-slot]="stroke.slot"
                    [attr.data-state]="stroke.state"
                    [class]="stroke.class"
                    [style.stroke]="stroke.stroke"
                  />
                } @else {
                  <circle
                    [attr.cx]="shape.cx"
                    [attr.cy]="shape.cy"
                    [attr.r]="shape.r"
                    fill="none"
                    [attr.stroke-width]="stroke.width"
                    [attr.stroke-linecap]="stroke.dash.cap"
                    pathLength="100"
                    [attr.stroke-dasharray]="stroke.dash.array"
                    [attr.stroke-dashoffset]="stroke.dash.offset"
                    [attr.data-slot]="stroke.slot"
                    [attr.data-state]="stroke.state"
                    [class]="stroke.class"
                    [style.stroke]="stroke.stroke"
                  />
                }
              }
            </g>
          </svg>
          @if (showValue() && now.valueText) {
            <span
              data-slot="progress-value"
              aria-hidden="true"
              [class]="cn(valueClasses, 'pointer-events-none absolute', variant() === 'semicircle' ? 'inset-x-0 bottom-0 text-center' : 'inset-0 flex items-center justify-center')"
              >{{ now.valueText }}</span
            >
          }
        }
      </div>
    </ng-template>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Progress extends Part {
  /** bar is the track. circle is a ring. semicircle is the top half, open along the bottom. */
  readonly variant = input<ProgressShape>("bar")
  readonly size = input<NonNullable<VariantProps<typeof progressCva>["size"]>>("md")
  /** How much is done, from 0 to max. null or no value: the amount is unknown (indeterminate). */
  readonly value = input<number | null>()
  readonly max = input(100, { transform: numberAttribute })
  /** The visible name above the track: what is in progress. Without it, give aria-label or aria-labelledby. */
  readonly label = input<Content>()
  /** The visible name above the track: what is in progress. Without it, give aria-label or aria-labelledby. */
  readonly labelTemplate = contentChild("label", { read: TemplateRef, descendants: false })
  /** Shows the percentage. Screen readers get it either way. */
  readonly showValue = input(false, { transform: booleanAttribute })
  readonly ariaLabel = input<string | null>(null, { alias: "aria-label" })
  readonly ariaLabelledby = input<string | null>(null, { alias: "aria-labelledby" })

  protected readonly labelId = useId("progress-label")
  protected readonly hatch = useId("progress-hatch")
  protected readonly current = computed(() => progressState(this.value(), this.max()))
  protected readonly headerValue = computed(() => this.showValue() && this.variant() === "bar" && Boolean(this.current().valueText))
  protected readonly framed = computed(() => Boolean(this.labelTemplate() ?? this.label()) || this.headerValue())
  protected readonly ring = computed(() => {
    const semicircle = this.variant() === "semicircle"
    const percent = this.current().percent
    const { box, r, cx, cy, height } = ringGeometry(this.size(), semicircle)
    const spans = ringSpans(r, semicircle, percent)
    const gray = dashOf(spans.gray)
    const accent = spans.accent ? dashOf([spans.accent]) : null
    return {
      box,
      r,
      cx,
      cy,
      height,
      d: `M ${RING_STROKE / 2} ${cy} A ${r} ${r} 0 0 1 ${box - RING_STROKE / 2} ${cy}`,
      strokes: [
        ...(gray
          ? [
              { dash: gray, width: RING_STROKE, slot: "progress-track", state: null, class: cn(progressArcMotionClassName, "stroke-border"), stroke: null },
              { dash: gray, width: RING_STROKE - 2, slot: null, state: null, class: progressArcMotionClassName, stroke: "var(--color-background-raised)" },
              { dash: gray, width: RING_STROKE - 2, slot: null, state: null, class: progressArcMotionClassName, stroke: `url(#${this.hatch})` },
            ]
          : []),
        ...(accent ? [{ dash: accent, width: RING_STROKE, slot: "progress-indicator", state: this.current().state, class: progressArcClassName, stroke: null }] : []),
      ],
    }
  })
  protected readonly wrapperClasses = computed(() => cn(this.variant() === "bar" ? progressWrapperClassName : progressShapeWrapperClassName, this.class()))
  protected readonly meterClasses = computed(() =>
    cn(this.variant() === "bar" ? progressVariants({ size: this.size() }) : "relative inline-flex w-fit shrink-0", !this.framed() && this.class()),
  )
  protected readonly fillClasses = computed(() => {
    const percent = this.current().percent
    return [progressIndicatorClassName, percent === undefined ? barIdleFillClassName : percent === 100 ? barFullClassName : barFillClassName].join(" ")
  })
  protected readonly headerClasses = progressHeaderClassName
  protected readonly labelClasses = progressLabelClassName
  protected readonly valueClasses = progressValueClassName
  protected readonly trackClasses = progressTrackClassName
  protected readonly isTemplate = isTemplate
  protected readonly cn = cn
}
