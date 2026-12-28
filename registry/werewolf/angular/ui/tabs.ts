import { ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, booleanAttribute, computed, inject, input, model, type OnInit } from "@angular/core"
import { cva, type VariantProps } from "class-variance-authority"

import { choiceControl, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { Collection } from "@/registry/werewolf/angular/lib/collection"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { indicatorStyle, useIndicatorBox } from "@/registry/werewolf/angular/lib/indicator"
import { Part, Rest, StyledPart, listenAfterApp } from "@/registry/werewolf/angular/lib/part"
import { useInitial } from "@/registry/werewolf/angular/lib/presence"
import { rovingKeydown } from "@/registry/werewolf/angular/lib/roving-focus"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/tabs.spec.json. The list is the control: it takes the size-element-* height, so a
// tab list lines up with a Button or Input of the same size, and the triggers stretch to fill it.
// Vertical orientation: the list stands at the start, the panel beside it (a settings page with sections).
export const tabsRootClassName = "flex flex-col gap-lg data-[orientation=vertical]:flex-row"

export const tabsListBaseClassName =
  "relative items-stretch gap-xs data-[orientation=vertical]:h-auto data-[orientation=vertical]:flex-col data-[orientation=vertical]:self-start"

// relative: the moving selection mark (tabsIndicatorVariants) is placed inside the list. Vertical: the tabs stack,
// each as tall as the size's element height, and the list hugs them.
export const tabsListVariants = cva(tabsListBaseClassName, {
  variants: {
    variant: {
      // A baseline under the whole row. pb-xs keeps the hover layer of a tab off the selection bar.
      // Vertical: the baseline moves to the end edge and pe-xs keeps the hover layer off the bar.
      underline: [
        "flex border-b border-border pb-xs",
        "data-[orientation=vertical]:border-b-0 data-[orientation=vertical]:border-e data-[orientation=vertical]:pb-0 data-[orientation=vertical]:pe-xs",
      ],
      // A sunken recessed track; the selected tab lifts into a concentric seat inside it.
      // align-top: contained tabs have no baseline, and in a block parent the list would sit on a taller line.
      segmented: "inline-flex w-fit align-top gap-2xs rounded-element border border-border bg-background-sunken p-2xs shadow-inset",
    },
    size: {
      sm: "h-element-sm",
      md: "h-element-md",
      lg: "h-element-lg",
      xl: "h-element-xl",
    },
    // The list fills its container and the tabs share it equally: a segmented control across a phone screen.
    fullWidth: {
      true: "flex w-full",
      false: "",
    },
  },
  defaultVariants: {
    variant: "underline",
    size: "md",
    fullWidth: false,
  },
})

export const tabsTriggerVariants = cva(
  [
    "relative inline-flex shrink-0 items-center justify-center whitespace-nowrap select-none",
    "font-sans font-medium text-text-secondary [&_svg]:text-icon-secondary",
    // Hit area: a transparent ::before, never smaller than size-target-min (24px on mouse, 44px on touch).
    "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
    // The hit area is taller than an sm or md list. contain-layout keeps it out of the scroll height, so a list that
    // scrolls sideways, or a box around one, never moves up and down under a finger.
    "contain-layout",
    // transition-control, not transition-colors: it fades the hover and pressed overlays, never the focus ring.
    // Press feedback: shrink to scale-pressed, unless the user asked for reduced motion.
    "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
    "outline-hidden focus-visible:focus-ring",
    "aria-selected:text-text-primary aria-selected:[&_svg]:text-icon-primary",
    "disabled:pointer-events-none disabled:text-text-disabled disabled:[&_svg]:text-icon-disabled",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
    "data-[orientation=vertical]:justify-start",
  ],
  {
    variants: {
      variant: {
        // Until the list has measured its tabs (the first paint, or no script yet), the selected tab draws its own
        // mark on its ::after; then the list's indicator takes over and slides between tabs. The bar sits over the
        // list's baseline: -bottom-xs crosses the list's pb-xs, translate-y-px its 1px border.
        underline: [
          "rounded-element hover:overlay-hover active:overlay-pressed",
          "after:absolute after:inset-x-0 after:-bottom-xs after:h-0.5 after:translate-y-px",
          "aria-selected:after:bg-accent in-data-indicator:after:hidden",
          // Vertical: the bar stands on the end edge, over the list's end border.
          "data-[orientation=vertical]:after:inset-x-auto data-[orientation=vertical]:after:inset-y-0 data-[orientation=vertical]:after:-end-xs",
          "data-[orientation=vertical]:after:h-auto data-[orientation=vertical]:after:w-0.5 data-[orientation=vertical]:after:translate-y-0",
          "data-[orientation=vertical]:after:translate-x-px rtl:data-[orientation=vertical]:after:-translate-x-px",
        ],
        // The segment's corner is the track's radius-element minus the track's padding and border, so the corners stay
        // concentric at every radius preset; radius-inner stops at 6px and would leave square segments in a pill track.
        // The raised segment carries a 1px border so it reads on
        // the sunken track in dark, where raised and sunken are close. It is the ::after, behind the label (isolate keeps it above the track), until the indicator takes over.
        // Hover lights the label only: an overlay over the whole segment would flash under the raised mark as it
        // slides in on a click.
        segmented: [
          "isolate rounded-[calc(var(--radius-element)-var(--spacing-2xs)-var(--border-width))] hover:text-text-primary hover:[&_svg]:text-icon-primary",
          "after:absolute after:inset-0 after:-z-1 after:rounded-[calc(var(--radius-element)-var(--spacing-2xs)-var(--border-width))]",
          "aria-selected:after:surface-seat in-data-indicator:after:hidden",
        ],
      },
      // Text and icons step like Button (14px text in sm, md and lg, 16px in xl; 16px icons up to lg, 20px in
      // xl), padding one step tighter than Button. Icon sizes must match the size prop passed to the icon
      // (DESIGN.md 9.1), because CSS width and height override the icon's own attributes.
      size: {
        sm: "gap-xs px-sm text-sm [&_svg:not([class*='size-'])]:size-icon-md data-[orientation=vertical]:h-element-sm",
        md: "gap-sm px-sm text-sm [&_svg:not([class*='size-'])]:size-icon-md data-[orientation=vertical]:h-element-md",
        lg: "gap-sm px-md text-sm [&_svg:not([class*='size-'])]:size-icon-md data-[orientation=vertical]:h-element-lg",
        xl: "gap-sm px-lg text-md [&_svg:not([class*='size-'])]:size-icon-lg data-[orientation=vertical]:h-element-xl",
      },
      // Square: as wide as the list makes it tall, the icon centered.
      iconOnly: {
        true: "aspect-square px-0",
        false: "",
      },
      // Equal shares of a full-width list: flex-basis 0, so a long label does not take more than its share.
      fullWidth: {
        true: "min-w-0 flex-1",
        false: "",
      },
    },
    defaultVariants: {
      variant: "underline",
      size: "md",
      iconOnly: false,
      fullWidth: false,
    },
  }
)

// The selection mark that slides from tab to tab: the accent bar over the baseline (underline), or the raised segment
// (segmented). The list measures the selected tab and places it there. It moves only when the user allows motion,
// over duration-seat. Width and height animate as well as translate: scaling would bend the segment's corners and
// shadow, and the mark is a single empty box, so the cost is small.
export const tabsIndicatorVariants = cva(
  [
    "pointer-events-none absolute",
    "transition-none motion-safe:transition-[translate,width,height] duration-seat ease-seat",
  ],
  {
    variants: {
      variant: {
        // Over the list's 1px baseline: -bottom-px puts the bar's lower pixel on the border.
        underline: "-bottom-px h-0.5 bg-accent glow-accent",
        segmented: "top-0 rounded-[calc(var(--radius-element)-var(--spacing-2xs)-var(--border-width))] surface-seat",
      },
    },
    defaultVariants: {
      variant: "underline",
    },
  }
)

// The underline bar reaches 1px past the list, onto its baseline. Its layer keeps that pixel out of the scroll height,
// as contain-layout does on the tabs.
export const tabsIndicatorLayerClassName = "pointer-events-none absolute inset-0 contain-layout"

// Horizontal bars start at the physical left: the measured offset is a translate-x from there.
export const tabsIndicatorHorizontalClassName = "left-0"

// Vertical underline: the 2px bar on the list's end border (logical, so RTL needs no override), as tall as the tab.
export const tabsIndicatorVerticalClassName = "top-0 bottom-auto -end-px h-auto w-0.5"

// A newly shown panel fades in over duration-fast. pending: the next tab is still loading. The panel on screen stays
// (never blanked), dims to opacity-pending with duration-medium, and is marked aria-busy; a polite status next to it
// says pendingLabel. No fade under reduced motion.
export const tabsContentClassName = [
  "outline-hidden focus-visible:focus-ring",
  "transition-opacity duration-fast ease-standard not-data-initial:starting:opacity-0 motion-reduce:transition-none",
  "data-pending:opacity-pending data-pending:duration-medium",
].join(" ")

export const tabsPendingStatusClassName = "sr-only"

export type TabsListVariant = NonNullable<VariantProps<typeof tabsListVariants>["variant"]>

export type TabsListSize = NonNullable<VariantProps<typeof tabsListVariants>["size"]>

/** The id of a tab and of its panel, from the value. */
export const tabsTriggerId = (baseId: string, value: string) => `${baseId}-trigger-${value}`

export const tabsContentId = (baseId: string, value: string) => `${baseId}-content-${value}`

/** `<div wwTabs [(value)]="tab"><div wwTabsList aria-label="Account"><button wwTabsTrigger value="a">A</button></div><ww-tabs-content value="a">…</ww-tabs-content></div>` */
@Directive({ selector: "[wwTabs]", host: { "data-slot": "tabs", "[attr.dir]": "dir()", "[attr.data-orientation]": "orientation()" } })
export class Tabs extends StyledPart {
  /** The selected tab: bind it with [(value)]. */
  readonly value = model<string>()
  readonly orientation = input<"horizontal" | "vertical">("horizontal")
  /** automatic selects a tab when it gets focus; manual waits for Enter or Space. */
  readonly activationMode = input<"automatic" | "manual">("automatic")
  readonly dir = input<"ltr" | "rtl">()
  readonly baseId = useId("tabs")
  readonly collection = new Collection<TabsTrigger>()
  /** One tab takes the Tab key: the selected one, or the first that is not disabled while none is. */
  readonly tabStop = computed(() => {
    const enabled = this.collection.items().filter((item) => !item.disabled())
    return enabled.find((item) => item.selected()) ?? enabled[0]
  })
  protected readonly base = tabsRootClassName

  select(value: string) {
    this.value.set(value)
  }
}

@Component({
  selector: "[wwTabsList]",
  template: `
    <!-- Once the indicator is placed the tabs stop drawing their own mark, so the selection never shows twice. -->
    @if (indicator.box(); as box) {<span aria-hidden="true" [class]="indicatorLayer"><span data-slot="tabs-indicator" aria-hidden="true" [class]="indicatorClasses()" [style]="indicatorStyle(box, indicator.slide(), axis())"></span></span>}
    <ng-content />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "data-slot": "tabs-list",
    role: "tablist",
    "data-roving-group": "",
    "[attr.aria-orientation]": "tabs.orientation()",
    "[attr.data-orientation]": "tabs.orientation()",
    "[attr.data-variant]": "variant()",
    "[attr.data-size]": "size()",
    "[attr.data-full-width]": "fullWidth() || null",
    "[attr.data-indicator]": "indicator.box() ? '' : null",
    "(keydown)": "keydown($event)",
  },
})
export class TabsList extends StyledPart {
  readonly variant = input<TabsListVariant>("underline")
  readonly size = input<TabsListSize>("md")
  /** The list fills its container and the tabs share it equally. */
  readonly fullWidth = input(false, { transform: booleanAttribute })
  readonly loop = input(true, { transform: booleanAttribute })

  protected readonly tabs = inject(Tabs)
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  protected readonly base = () => tabsListVariants({ variant: this.variant(), size: this.size(), fullWidth: this.fullWidth() })
  // Null until measured, and wherever there is no layout, so the selected tab keeps drawing its own mark.
  protected readonly indicator = useIndicatorBox(this.element, { selected: "[role=tab][data-state=active]", items: "[role=tab]" })
  // A vertical underline bar stands on the end edge and follows the tab down; the segment moves both ways.
  protected readonly axis = computed(() => (this.variant() === "segmented" ? "both" : this.tabs.orientation() === "vertical" ? "y" : "x"))
  protected readonly indicatorClasses = computed(() => cn(tabsIndicatorVariants({ variant: this.variant() }), this.axis() === "y" ? tabsIndicatorVerticalClassName : tabsIndicatorHorizontalClassName))
  protected readonly indicatorLayer = tabsIndicatorLayerClassName
  protected readonly indicatorStyle = indicatorStyle

  constructor() {
    super()
    useAgentControl(() =>
      choiceControl(() => this.element, {
        kind: "tabs",
        option: '[role="tab"]',
        selected: (tab) => tab.getAttribute("aria-selected") === "true",
        valueOf: (tab) => tab.getAttribute("data-value") ?? "",
      }),
    )
  }

  // The arrow keys move between the tabs; with automatic activation the tab they land on is selected.
  protected keydown(event: KeyboardEvent) {
    const tab = rovingKeydown(event, this.element, { items: "[role=tab]", orientation: this.tabs.orientation(), loop: this.loop() })
    if (tab && this.tabs.activationMode() === "automatic") this.tabs.select(tab.dataset["value"]!)
  }
}

/** An icon-only tab has no visible text, so it must carry its name in aria-label. */
@Directive({
  selector: "button[wwTabsTrigger]",
  host: {
    "data-slot": "tabs-trigger",
    type: "button",
    role: "tab",
    "[attr.id]": "tabsTriggerId(tabs.baseId, value())",
    "[attr.aria-selected]": "selected()",
    "[attr.aria-controls]": "tabsContentId(tabs.baseId, value())",
    "[attr.data-state]": "selected() ? 'active' : 'inactive'",
    "[attr.data-disabled]": "disabled() ? '' : null",
    "[disabled]": "disabled()",
    "[attr.data-value]": "value()",
    "[attr.data-icon-only]": "iconOnly() || null",
    "[attr.tabindex]": "(selected() && !disabled()) || tabs.tabStop() === this ? 0 : -1",
    "[attr.data-orientation]": "tabs.orientation()",
    "(focus)": "focused()",
  },
})
export class TabsTrigger extends StyledPart implements OnInit {
  /** The tab it selects. Its TabsContent has the same value. */
  readonly value = input.required<string>()
  /** Square, holding only an icon. Give it an aria-label. */
  readonly iconOnly = input(false, { transform: booleanAttribute })
  readonly disabled = input(false, { transform: booleanAttribute })

  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  protected readonly tabs = inject(Tabs)
  private readonly list = inject(TabsList, { optional: true })
  private readonly destroyRef = inject(DestroyRef)
  readonly selected = computed(() => this.tabs.value() === this.value())
  protected readonly tabsTriggerId = tabsTriggerId
  protected readonly tabsContentId = tabsContentId
  protected readonly base = () =>
    tabsTriggerVariants({ variant: this.list?.variant() ?? "underline", size: this.list?.size() ?? "md", fullWidth: this.list?.fullWidth() ?? false, iconOnly: this.iconOnly() })

  constructor() {
    super()
    // A press selects on mouse down, like a native tab; Enter and Space select too, and with automatic activation focus
    // alone does.
    listenAfterApp("mousedown", (event) => {
      if (!this.disabled() && event.button === 0 && !event.ctrlKey) this.tabs.select(this.value())
      else event.preventDefault()
    })
    listenAfterApp("keydown", (event) => {
      if (event.key === " " || event.key === "Enter") this.tabs.select(this.value())
    })
  }

  ngOnInit() {
    // Join after required inputs are bound so Tabs.tabStop never reads an unset value() across @for siblings.
    this.tabs.collection.join(this, this.destroyRef)
  }

  protected focused() {
    if (!this.selected() && !this.disabled() && this.tabs.activationMode() === "automatic") this.tabs.select(this.value())
  }
}

@Component({
  selector: "ww-tabs-content",
  imports: [Rest],
  template: `
    <!-- The status sits outside the panel, because some screen readers hold back what changes inside an aria-busy region.
         It is always there, empty until pending, so screen readers are already listening when the label arrives. -->
    <span data-slot="tabs-pending-status" role="status" aria-live="polite" [class]="statusClasses">{{ pending() ? pendingLabel() : "" }}</span>
    <div
      data-slot="tabs-content"
      role="tabpanel"
      [id]="tabsContentId(tabs.baseId, value())"
      [attr.aria-labelledby]="tabsTriggerId(tabs.baseId, value())"
      [attr.data-state]="selected() ? 'active' : 'inactive'"
      [attr.data-orientation]="tabs.orientation()"
      [hidden]="!selected()"
      tabindex="0"
      [attr.data-initial]="initial() || null"
      [attr.data-pending]="pending() || null"
      [attr.aria-busy]="pending() || null"
      [class]="classes()"
      [wwRest]="rest"
    >@if (selected() || forceMount()) {<ng-content />}</div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabsContent extends Part {
  /** The tab this panel belongs to. */
  readonly value = input.required<string>()
  /** The tab the user picked is still loading: the panel stays, dims and is marked busy instead of going blank. */
  readonly pending = input(false, { transform: booleanAttribute })
  /** Announced while pending so screen reader users know the panel is busy. Default "Loading". */
  readonly pendingLabel = input("Loading")
  /** For a panel whose state an unmount would lose: it stays on the page, hidden. */
  readonly forceMount = input(false, { transform: booleanAttribute })

  protected readonly tabs = inject(Tabs)
  protected readonly selected = computed(() => this.tabs.value() === this.value())
  // The panel that was open at the first render does not play its entrance.
  protected readonly initial = useInitial(this.selected)
  protected readonly tabsTriggerId = tabsTriggerId
  protected readonly tabsContentId = tabsContentId
  protected readonly statusClasses = tabsPendingStatusClassName
  protected readonly classes = computed(() => cn(tabsContentClassName, this.class()))
}
