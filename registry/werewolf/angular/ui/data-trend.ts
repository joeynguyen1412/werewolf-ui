import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, TemplateRef, computed, contentChild, input } from "@angular/core"
import IconArrowDown from "@tabler/icons-angular/icons/IconArrowDown"
import IconArrowUp from "@tabler/icons-angular/icons/IconArrowUp"
import IconMinus from "@tabler/icons-angular/icons/IconMinus"

import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

export type Trend = "up" | "down" | "flat"

export type DataTrendLabels = Record<Trend, string>

export const directionIcons = { up: IconArrowUp, down: IconArrowDown, flat: IconMinus }

export const directionLabels: DataTrendLabels = { up: "Increased by", down: "Decreased by", flat: "No change" }

export const trendTones = { up: "positive", down: "negative", flat: "neutral" } as const

export const valueSizes = { sm: "text-heading-2 font-light tracking-heading", md: "text-heading-1 font-light tracking-display", lg: "text-display font-light tracking-display" }

export const toneClasses = {
  positive: "text-text-success",
  negative: "text-text-danger",
  neutral: "text-text-secondary",
}

// The change is a chip: a soft fill of its tone, so the direction never rests on text color alone (the arrow stays).
export const chipClasses = {
  positive: "bg-background-success",
  negative: "bg-background-danger",
  neutral: "bg-background-sunken",
}

export const directionToneClasses = { ...toneClasses, neutral: "text-icon-secondary" }

/** `<ww-data-trend label="Revenue" value="$48,200" trend="up" change="12%" comparison="vs last month" />` */
@Component({
  selector: "ww-data-trend",
  imports: [Icon, NgTemplateOutlet, Rest],
  template: `
    <div data-slot="data-trend" [attr.data-size]="size()" [attr.data-trend]="trend()" [attr.data-tone]="tone()" [class]="cn('flex min-w-0 flex-col gap-xs font-sans', class())" [wwRest]="rest">
      <div data-slot="data-trend-label" class="flex items-start gap-sm text-sm text-text-secondary wrap-anywhere">
        @if (leadingIcon(); as icon) {<span data-slot="data-trend-icon" aria-hidden="true" class="flex h-lh shrink-0 items-center [&_svg]:text-icon-secondary"><ng-container [ngTemplateOutlet]="icon" /></span>}{{ label() }}
      </div>
      <div class="flex min-w-0 items-end justify-between gap-md">
        <div data-slot="data-trend-value" [class]="cn('min-w-0 font-sans text-text-primary tabular-nums wrap-anywhere', valueSizes[size()])">{{ value() }}</div>
        @if (spark(); as spark) {<div data-slot="data-trend-spark" class="w-24 shrink-0"><ng-container [ngTemplateOutlet]="spark" /></div>}
      </div>
      <div class="flex min-w-0 flex-wrap items-start gap-x-sm gap-y-xs">
        <!-- The change is a chip: a soft fill of its tone, so the direction never rests on text color alone. -->
        <span data-slot="data-trend-change" [class]="cn('inline-flex min-w-0 items-start gap-xs rounded-full px-sm font-mono text-sm tabular-nums', chipClasses[tone()], toneClasses[tone()])">
          <span data-slot="data-trend-direction" aria-hidden="true" [class]="cn('flex h-lh shrink-0 items-center', directionToneClasses[tone()])"><svg [wwIcon]="directionIcons[trend()]" size="16" aria-hidden="true"></svg></span>
          <span class="sr-only">{{ direction() }}</span>
          <span class="min-w-0 wrap-anywhere">{{ change() }}</span>
        </span>
        @if (comparison()) {<span data-slot="data-trend-comparison" class="text-sm text-text-secondary wrap-anywhere">{{ comparison() }}</span>}
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DataTrend extends Part {
  readonly label = input.required<string>()
  readonly value = input.required<string | number>()
  readonly trend = input.required<Trend>()
  readonly change = input.required<string | number>()
  readonly comparison = input<string>()
  readonly size = input<"sm" | "md" | "lg">("md")
  /** The words read before the change for each direction, for a page in another language. */
  readonly trendLabels = input<Partial<DataTrendLabels>>()
  /** A decorative icon before the label. */
  readonly leadingIcon = contentChild("leadingIcon", { read: TemplateRef, descendants: false })
  /** A sparkline or another small trace, shown at the end of the value row. Pass a Chart of type sparkline. */
  readonly spark = contentChild("spark", { read: TemplateRef, descendants: false })

  protected readonly tone = computed(() => trendTones[this.trend()])
  protected readonly direction = computed(() => `${this.trendLabels()?.[this.trend()] ?? directionLabels[this.trend()]} `)
  protected readonly directionIcons = directionIcons
  protected readonly valueSizes = valueSizes
  protected readonly chipClasses = chipClasses
  protected readonly toneClasses = toneClasses
  protected readonly directionToneClasses = directionToneClasses
  protected readonly cn = cn
}
