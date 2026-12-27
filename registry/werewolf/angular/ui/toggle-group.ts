import { ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, booleanAttribute, computed, inject, input, model, signal, type OnInit } from "@angular/core"

import { toggleGroupControl, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { Collection } from "@/registry/werewolf/angular/lib/collection"
import { useInsideCompositeFocus } from "@/registry/werewolf/angular/lib/composite-focus"
import { indicatorStyle, useIndicatorBox } from "@/registry/werewolf/angular/lib/indicator"
import { StyledPart, listenAfterApp } from "@/registry/werewolf/angular/lib/part"
import { rovingKeydown } from "@/registry/werewolf/angular/lib/roving-focus"
import { toggleVariants, type ToggleSize, type ToggleVariant } from "@/registry/werewolf/angular/ui/toggle"

// A single-choice group in the default variant is a segmented control: one seat slides to the item turned on, as in
// Tabs. Outline items each draw an opaque surface, which would hide a seat passing beneath them, so they keep their own
// seat, and so does a multiple-choice group, where several items can be on at once. A disabled item that is on keeps
// its own disabled fill.
export const toggleGroupIndicatorClassName =
  "pointer-events-none absolute top-0 left-0 rounded-element surface-seat transition-none motion-safe:transition-[translate,width,height] duration-seat ease-seat"

// Each item's 44px hit area is taller than the row. contain-layout keeps it out of the scroll height, so a group that
// scrolls sideways, or a box around one, never moves up and down under a finger.
export const toggleGroupItemClassName = "contain-layout"
export const toggleGroupSlidingItemClassName = "in-data-indicator:data-[state=on]:enabled:bg-none in-data-indicator:data-[state=on]:enabled:shadow-none"

export type ToggleGroupValue<T extends "single" | "multiple"> = T extends "single" ? string : string[]

/**
 * `<div wwToggleGroup type="single" [(value)]="align" aria-label="Align"><button wwToggleGroupItem value="left">…</button></div>`.
 * A single group is a radio group of radios, and its value a string; a multiple one a toolbar of toggle buttons, and its
 * value a list.
 */
@Component({
  selector: "[wwToggleGroup]",
  template: `
    <!-- Once the seat is placed the item that is on stops drawing its own, so the selection never shows twice. -->
    @if (seat(); as box) {<span data-slot="toggle-group-indicator" aria-hidden="true" [class]="indicatorClasses" [style]="indicatorStyle(box, indicator.slide(), 'both')"></span>}
    <ng-content />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "data-slot": "toggle-group",
    "data-roving-group": "",
    "[attr.dir]": "dir()",
    "[attr.role]": "type() === 'single' ? 'radiogroup' : 'toolbar'",
    "[attr.data-variant]": "variant()",
    "[attr.data-size]": "size()",
    "[attr.data-orientation]": "roving ? orientation() : null",
    "[attr.data-indicator]": "seat() ? '' : null",
    "(keydown)": "keydown($event)",
  },
})
export class ToggleGroup<T extends "single" | "multiple" = "single" | "multiple"> extends StyledPart {
  /** single: one item on at a time; multiple: any number. */
  readonly type = input.required<T>()
  /** The item or items that are on: bind it with [(value)]. */
  readonly value = model<ToggleGroupValue<T> | undefined>()
  readonly variant = input<ToggleVariant>("default")
  readonly size = input<ToggleSize>("md")
  readonly orientation = input<"horizontal" | "vertical">("horizontal")
  /** Arrow keys wrap from the last item to the first. */
  readonly loop = input(true, { transform: booleanAttribute })
  readonly disabled = input(false, { transform: booleanAttribute })
  readonly dir = input<"ltr" | "rtl">("ltr")

  readonly collection = new Collection<ToggleGroupItem>()
  /** False inside a Toolbar, which sets the tab stops itself. */
  readonly roving = !useInsideCompositeFocus()
  /** The item the group's one Tab stop is on once focused. */
  readonly lastFocused = signal<ToggleGroupItem | undefined>(undefined)
  /** The item that holds the group's one Tab stop: the one last focused, else the first that is on, else the first. Never a disabled one. */
  readonly tabStop = computed(() => {
    const enabled = this.collection.items().filter((item) => !item.off())
    return enabled.find((item) => item === this.lastFocused()) ?? enabled.find((item) => item.on()) ?? enabled[0]
  })

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  protected readonly base = "relative flex w-fit items-center gap-xs data-[orientation=vertical]:flex-col"
  protected readonly indicator = useIndicatorBox(this.element, {
    selected: '[data-slot="toggle-group-item"][data-state="on"]:not(:disabled)',
    items: '[data-slot="toggle-group-item"]',
  })
  // A single-choice group in the default variant is a segmented control: one seat slides to the item turned on.
  protected readonly seat = computed(() => (this.type() === "single" && this.variant() === "default" ? this.indicator.box() : null))
  protected readonly indicatorClasses = toggleGroupIndicatorClassName
  protected readonly indicatorStyle = indicatorStyle

  constructor() {
    super()
    useAgentControl(() => toggleGroupControl(() => this.element, { type: this.type() }))
  }

  isOn(value: string) {
    const current = this.value()
    return Array.isArray(current) ? current.includes(value) : current === value
  }

  toggle(value: string) {
    const on = this.isOn(value)
    const list = [this.value() ?? []].flat() as string[]
    // A single group turns the item off on a second press, so nothing may be on.
    const next = this.type() === "single" ? (on ? "" : value) : on ? list.filter((other) => other !== value) : [...list, value]
    this.value.set(next as ToggleGroupValue<T>)
  }

  protected keydown(event: KeyboardEvent) {
    // Inside a Toolbar the toolbar moves focus, so the whole row keeps one Tab stop.
    if (this.roving) rovingKeydown(event, this.element, { items: '[data-slot="toggle-group-item"]', orientation: this.orientation(), loop: this.loop(), dir: this.dir() })
  }
}

/** In a single group each item is a radio (aria-checked); in a multiple group a toggle button (aria-pressed). */
@Directive({
  selector: "button[wwToggleGroupItem]",
  host: {
    "data-slot": "toggle-group-item",
    type: "button",
    "[attr.data-state]": "on() ? 'on' : 'off'",
    "[attr.data-disabled]": "off() ? '' : null",
    "[disabled]": "off()",
    "[attr.role]": "single() ? 'radio' : null",
    "[attr.aria-checked]": "single() ? on() : null",
    "[attr.aria-pressed]": "single() ? null : on()",
    "[attr.data-variant]": "variant() ?? group.variant()",
    "[attr.data-size]": "size() ?? group.size()",
    "[attr.data-icon-only]": "iconOnly() || null",
    "[attr.data-value]": "value()",
    "[attr.data-orientation]": "group.roving ? group.orientation() : null",
    "[attr.tabindex]": "group.roving ? (group.tabStop() === this ? 0 : -1) : null",
    "(focus)": "group.lastFocused.set(this)",
  },
})
export class ToggleGroupItem extends StyledPart implements OnInit {
  /** Names the item in the group's value. */
  readonly value = input.required<string>()
  readonly variant = input<ToggleVariant>()
  readonly size = input<ToggleSize>()
  /** Square, holding only an icon. Give it an aria-label. */
  readonly iconOnly = input(false, { transform: booleanAttribute })
  readonly disabled = input(false, { transform: booleanAttribute })

  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  protected readonly group = inject<ToggleGroup>(ToggleGroup)
  private readonly destroyRef = inject(DestroyRef)
  protected readonly single = computed(() => this.group.type() === "single")
  readonly on = computed(() => this.group.isOn(this.value()))
  readonly off = computed(() => this.disabled() || this.group.disabled())
  protected readonly base = () => [toggleVariants({ variant: this.variant() ?? this.group.variant(), size: this.size() ?? this.group.size(), iconOnly: this.iconOnly() }), toggleGroupItemClassName, toggleGroupSlidingItemClassName]

  constructor() {
    super()
    listenAfterApp("click", () => this.group.toggle(this.value()))
  }

  ngOnInit() {
    // Join after required inputs are bound so ToggleGroup.tabStop never reads an unset value() across @for siblings.
    this.group.collection.join(this, this.destroyRef)
  }
}
