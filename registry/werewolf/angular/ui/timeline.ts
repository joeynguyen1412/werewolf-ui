import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, TemplateRef, afterNextRender, booleanAttribute, computed, contentChild, inject, input, signal, viewChild } from "@angular/core"

import { Collection } from "@/registry/werewolf/angular/lib/collection"
import { IfContent, NoContent, isTemplate, type Content } from "@/registry/werewolf/angular/lib/content"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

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

/** `<ww-timeline><ww-timeline-item title="Order placed" time="10:42" status="success" />…</ww-timeline>` */
@Component({
  selector: "ww-timeline",
  imports: [NgTemplateOutlet, Rest],
  template: `
    <ng-template #list>
      <ol data-slot="timeline" [attr.data-orientation]="orientation()" [attr.data-size]="size()" [class]="classes()" [wwRest]="rest"><ng-content /></ol>
    </ng-template>
    @if (orientation() === "horizontal") {
      <!-- Keyboard users only need a tab stop when there is something to scroll. -->
      <div #scroll data-slot="timeline-scroll" role="region" [attr.aria-label]="scrollLabel()" [attr.tabindex]="overflows() ? 0 : null" [class]="scrollClasses"><ng-container [ngTemplateOutlet]="list" /></div>
    } @else {
      <ng-container [ngTemplateOutlet]="list" />
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Timeline extends Part {
  /** vertical stacks events down the page; horizontal lays them out in a row that scrolls when narrow. */
  readonly orientation = input<TimelineOrientation>("vertical")
  /** Marker box, text and spacing: 24, 32 or 40px markers. */
  readonly size = input<TimelineSize>("md")
  /** Words read for each status, since color alone does not reach every reader. */
  readonly statusLabels = input<TimelineStatusLabels>()
  /** Names the scroll region of a horizontal timeline. Default "Timeline". */
  readonly scrollLabel = input("Timeline")

  readonly collection = new Collection<TimelineItem>()
  readonly labels = computed(() => ({ ...DEFAULT_STATUS_LABELS, ...this.statusLabels() }))
  private readonly scroll = viewChild<ElementRef<HTMLElement>>("scroll")
  /** True while the scroll region is wider inside than out, so it can scroll sideways. */
  protected readonly overflows = signal(false)
  protected readonly scrollClasses = timelineScrollClassName
  protected readonly classes = computed(() => cn(timelineRootClassNames[this.orientation()], this.class()))

  constructor() {
    super()
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      const node = this.scroll()?.nativeElement
      if (!node) return
      const measure = () => this.overflows.set(node.scrollWidth > node.clientWidth)
      measure()
      if (typeof ResizeObserver === "undefined") return
      const observer = new ResizeObserver(measure)
      observer.observe(node)
      if (node.firstElementChild) observer.observe(node.firstElementChild)
      destroyRef.onDestroy(() => observer.disconnect())
    })
  }
}

@Component({
  selector: "ww-timeline-item",
  imports: [IfContent, NgTemplateOutlet, NoContent, Rest],
  template: `
    <ng-template #text let-content>@if (isTemplate(content)) {<ng-container [ngTemplateOutlet]="content" />} @else {{{ content }}}</ng-template>
    @let heading = titleTemplate() ?? title();
    @let when = timeTemplate() ?? time();
    @let detail = descriptionTemplate() ?? description();
    <li
      data-slot="timeline-item"
      [attr.data-status]="status()"
      [attr.data-marker]="avatar() ? 'avatar' : icon() ? 'icon' : 'dot'"
      [attr.data-current]="current() || null"
      [attr.data-last]="last() || null"
      [attr.aria-current]="current() ? 'step' : null"
      [class]="classes()"
      [wwRest]="rest"
    >
      <div data-slot="timeline-rail" aria-hidden="true" [class]="railClasses()">
        <span data-slot="timeline-marker" [class]="markerClasses()">
          @if (avatar(); as avatar) {
            <ng-container [ngTemplateOutlet]="avatar" />
          } @else if (icon(); as icon) {
            <span [class]="iconClasses()"><ng-container [ngTemplateOutlet]="icon" /></span>
          } @else {
            <span [class]="dotClasses()"></span>
          }
        </span>
        @if (!last()) {<span data-slot="timeline-connector" [class]="connectorClasses()"></span>}
      </div>
      <div data-slot="timeline-body" [class]="bodyClasses()">
        @if (heading || when) {
          <div data-slot="timeline-header" [class]="headerClasses()">
            @if (heading) {<span data-slot="timeline-title" [class]="titleClasses()"><ng-container [ngTemplateOutlet]="text" [ngTemplateOutletContext]="{ $implicit: heading }" /></span>}
            @if (when) {
              @if (dateTime()) {
                <time data-slot="timeline-time" [attr.datetime]="dateTime()" [class]="timeClasses()"><ng-container [ngTemplateOutlet]="text" [ngTemplateOutletContext]="{ $implicit: when }" /></time>
              } @else {
                <span data-slot="timeline-time" [class]="timeClasses()"><ng-container [ngTemplateOutlet]="text" [ngTemplateOutletContext]="{ $implicit: when }" /></span>
              }
            }
          </div>
        }
        <!-- After the title and time, and there even when there is no title. -->
        @if (statusLabel()) {<span data-slot="timeline-status" class="sr-only">{{ statusLabel() }}</span>}
        @if (detail) {<p data-slot="timeline-description" [class]="descriptionClasses()"><ng-container [ngTemplateOutlet]="text" [ngTemplateOutletContext]="{ $implicit: detail }" /></p>}
        <ng-content select="ng-template" />
        <div *wwIfContent data-slot="timeline-content" [class]="contentClasses()"><ng-content><ng-container wwNoContent /></ng-content></div>
      </div>
    </li>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimelineItem extends Part {
  /** Colors the marker: default, success, warning, danger or info. */
  readonly status = input<TimelineStatus>("default")
  /** What happened. */
  readonly title = input<Content>()
  /** When it happened, as shown, such as 10:42 or 2 hours ago. */
  readonly time = input<Content>()
  /** A machine-readable date for time, such as 2026-10-24T10:42. Renders time as a time element. */
  readonly dateTime = input<string>()
  /** A line or two of detail under the title. */
  readonly description = input<Content>()
  /** Marks the current event (aria-current="step"). */
  readonly current = input(false, { transform: booleanAttribute })
  /** What happened. */
  readonly titleTemplate = contentChild("title", { read: TemplateRef, descendants: false })
  /** When it happened, as shown, such as 10:42 or 2 hours ago. */
  readonly timeTemplate = contentChild("time", { read: TemplateRef, descendants: false })
  /** A line or two of detail under the title. */
  readonly descriptionTemplate = contentChild("description", { read: TemplateRef, descendants: false })
  /** An icon in a soft status circle, in place of the dot. */
  readonly icon = contentChild("icon", { read: TemplateRef, descendants: false })
  /** An Avatar, in place of the dot. */
  readonly avatar = contentChild("avatar", { read: TemplateRef, descendants: false })

  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  private readonly timeline = inject(Timeline, { optional: true })
  private readonly size = computed(() => this.timeline?.size() ?? "md")
  private readonly orientation = computed(() => this.timeline?.orientation() ?? "vertical")
  protected readonly last = computed(() => (this.timeline ? this.timeline.collection.items().at(-1) === this : true))
  protected readonly statusLabel = computed(() => {
    const status = this.status()
    return status === "default" ? "" : (this.timeline?.labels() ?? DEFAULT_STATUS_LABELS)[status]
  })
  protected readonly classes = computed(() =>
    cn(timelineItemClassNames[this.orientation()], timelineItemGapClassNames[this.size()], this.orientation() === "horizontal" && horizontalItemMinWidthClassNames[this.size()], this.class()),
  )
  protected readonly railClasses = computed(() => timelineRailClassNames[this.orientation()])
  protected readonly markerClasses = computed(() => cn(timelineMarkerBoxClassName, timelineMarkerBoxSizeClassNames[this.size()]))
  protected readonly iconClasses = computed(() => cn(timelineIconBaseClassName, timelineIconClassNames[this.status()], timelineIconSizeClassNames[this.size()]))
  protected readonly dotClasses = computed(() => cn(timelineDotBaseClassName, timelineDotClassNames[this.status()], timelineDotSizeClassNames[this.size()]))
  protected readonly connectorClasses = computed(() => timelineConnectorClassNames[this.orientation()])
  protected readonly bodyClasses = computed(() => cn(timelineBodyClassName, !this.last() && bodySpacingClassNames[this.orientation()][this.size()]))
  protected readonly headerClasses = computed(() => cn(timelineHeaderClassNames[this.orientation()], this.orientation() === "vertical" && verticalHeaderSizeClassNames[this.size()]))
  protected readonly titleClasses = computed(() => cn(timelineTitleClassName, timelineTitleSizeClassNames[this.size()]))
  protected readonly timeClasses = computed(() => cn(timelineTimeClassName, timelineTimeSizeClassNames[this.size()]))
  protected readonly descriptionClasses = computed(() => cn("m-0", timelineDescriptionClassName, timelineDescriptionSizeClassNames[this.size()]))
  protected readonly contentClasses = computed(() => cn("min-w-0", timelineContentSizeClassNames[this.size()]))
  protected readonly isTemplate = isTemplate

  constructor() {
    super()
    this.timeline?.collection.join(this)
  }
}
