import { NgTemplateOutlet } from "@angular/common"
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  ViewContainerRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  untracked,
  viewChild,
  type ComponentRef,
} from "@angular/core"

import { isTemplate, type Content } from "@/registry/werewolf/angular/lib/content"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Layer, isOnTheWay, useFloating, type Align, type Side } from "@/registry/werewolf/angular/lib/overlay"
import type { ClassValue } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/tooltip.spec.json. A short text hint for the element it wraps, on the inverse
// surface: light on a dark page, dark on a light one, so it reads as a passing hint, not as a menu or a card. The fill
// already stands apart from the page, so the border is transparent; it still shows in forced-colors mode, which drops
// the fill and the shadow. Text only; anything a user acts on belongs in a Popover.
export const tooltipContentClassName = [
  "z-tooltip max-w-panel-sm",
  "rounded-element border border-transparent bg-background-inverse px-sm py-xs shadow-med",
  "font-sans text-sm text-text-inverse",
  // Fades in on open (duration-fast). It closes at once, which suits a passing hint. Inside a TooltipGroup, a tooltip
  // that opens right after another one shows at once, with no fade.
  "transition-[opacity] duration-fast ease-enter starting:opacity-0 data-[state=instant-open]:transition-none",
].join(" ")

// spacing-xs (4px) between the trigger and the tooltip. The primitive places the tooltip in px, so it takes a number.
export const TOOLTIP_SIDE_OFFSET = 4

// How long the pointer rests on a trigger before its tooltip shows, in ms.
export const TOOLTIP_DELAY = 200

/**
 * Tooltips that sit together, such as a toolbar's: once one has shown, the next opens at once. It draws nothing:
 * `<ng-container wwTooltipGroup>`.
 */
@Directive({ selector: "[wwTooltipGroup]" })
export class TooltipGroup {
  /** How long the pointer rests on the first trigger before its tooltip shows, in ms. */
  readonly delayDuration = input(TOOLTIP_DELAY, { transform: numberAttribute })
  /** How long after a tooltip closes the next one still opens at once, in ms. */
  readonly skipDelayDuration = input(300, { transform: numberAttribute })
  /** True once a tooltip of the group shows, and for skipDelayDuration after it closes. */
  instant = false
  private timer: ReturnType<typeof setTimeout> | undefined

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer))
  }

  opened() {
    clearTimeout(this.timer)
    this.instant = true
  }
  closed() {
    clearTimeout(this.timer)
    this.timer = setTimeout(() => (this.instant = false), this.skipDelayDuration())
  }
}

/** The panel a Tooltip opens. Its own tag is the box that is placed; the panel inside fades in. */
@Component({
  selector: "ww-tooltip-panel",
  imports: [NgTemplateOutlet],
  template: `
    <div #panel [id]="tooltip.panelId" role="tooltip" data-slot="tooltip" [attr.data-state]="tooltip.state()" [class]="tooltip.panelClasses()">
      @let hint = tooltip.wwTooltip();
      @if (isTemplate(hint)) {<ng-container [ngTemplateOutlet]="hint" />} @else {{{ hint }}}
    </div>
  `,
  providers: [Layer],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TooltipPanel {
  protected readonly tooltip = inject(Tooltip)
  protected readonly isTemplate = isTemplate
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>("panel")

  constructor() {
    const close = () => this.tooltip.close()
    inject(Layer).listen({
      escape: close,
      outside: (event) => {
        if (typeof PointerEvent !== "undefined" && event instanceof PointerEvent && !this.tooltip.element.contains(event.target as Node)) close()
      },
    })
    useFloating({
      anchor: () => this.tooltip.element,
      content: () => this.panel().nativeElement,
      side: this.tooltip.tooltipSide,
      align: this.tooltip.tooltipAlign,
      sideOffset: this.tooltip.tooltipSideOffset,
      collisionPadding: () => TOOLTIP_SIDE_OFFSET,
    })
  }
}

let current: Tooltip | null = null

/**
 * A hint for the element it is on, shown on hover and on keyboard focus: `<button wwButton wwTooltip="Copy link">`. The
 * element must take focus (a button or a link), so keyboard users get the hint too.
 */
@Directive({
  selector: "[wwTooltip]",
  host: {
    "[attr.aria-describedby]": "describedBy()",
    "(pointermove)": "enter($event)",
    "(pointerleave)": "leave($event)",
    "(pointerdown)": "press()",
    "(focus)": "focused()",
    "(blur)": "close()",
    "(click)": "clicked($event)",
  },
})
export class Tooltip {
  /** The hint: a few words, plain text. A template takes richer content: `[wwTooltip]="hint"`. */
  readonly wwTooltip = input<Content>()
  readonly tooltipSide = input<Side>("top")
  readonly tooltipAlign = input<Align>("center")
  /** Space between the trigger and the tooltip, in px. */
  readonly tooltipSideOffset = input(TOOLTIP_SIDE_OFFSET, { transform: numberAttribute })
  /** How long the pointer rests on the trigger before the tooltip shows, in ms. Inside a TooltipGroup, the group's. */
  readonly tooltipDelay = input<number>()
  readonly tooltipDisabled = input(false, { transform: booleanAttribute })
  /** A press opens and closes the hint, for a button that is there only to show it. Otherwise a press closes it. */
  readonly tooltipOnPress = input(false, { transform: booleanAttribute })
  readonly tooltipClass = input<ClassValue>()
  /** [(tooltipOpen)] opens and closes it from the app. Hover and focus write back to it. */
  readonly tooltipOpen = model(false)
  readonly ariaDescribedby = input<string | null>(null, { alias: "aria-describedby" })

  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  readonly panelId = useId("tooltip")
  readonly state = signal<"delayed-open" | "instant-open">("instant-open")
  readonly panelClasses = computed(() => cn(tooltipContentClassName, this.tooltipClass()))
  /** While the tooltip shows, the trigger is described by it, so a screen reader reads the hint with its name. */
  protected readonly describedBy = computed(() => [this.ariaDescribedby(), this.shown() ? this.panelId : null].filter(Boolean).join(" ") || null)
  private readonly shown = computed(() => this.tooltipOpen() && !this.tooltipDisabled() && Boolean(this.wwTooltip()))

  private readonly container = inject(ViewContainerRef)
  private readonly injector = inject(Injector)
  private readonly group = inject(TooltipGroup, { optional: true })
  private panel: ComponentRef<TooltipPanel> | null = null
  private timer: ReturnType<typeof setTimeout> | undefined
  private pressed = false
  private entered = false
  private stopTracking = () => {}

  constructor() {
    const page = this.element.ownerDocument
    const scrolled = (event: Event) => {
      if (event.target instanceof Node && event.target.contains(this.element)) this.close()
    }
    const hide = () => {
      if (!this.panel) return
      this.panel.destroy()
      this.panel = null
      this.group?.closed()
      page.defaultView?.removeEventListener("scroll", scrolled, { capture: true })
      if (current === this) current = null
    }
    effect(() => {
      const shown = this.shown()
      untracked(() => {
        if (!shown) return hide()
        // The server has no pointer or focus to show it for.
        if (this.panel || !page.defaultView) return
        if (current !== this) current?.close()
        current = this
        this.group?.opened()
        this.panel = this.container.createComponent(TooltipPanel, { injector: this.injector })
        page.body.append(this.panel.location.nativeElement)
        page.defaultView.addEventListener("scroll", scrolled, { capture: true })
      })
    })
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer)
      this.stopTracking()
      hide()
    })
  }

  private open(state: "delayed-open" | "instant-open") {
    clearTimeout(this.timer)
    if (this.tooltipOpen() || this.tooltipDisabled()) return
    this.state.set(state)
    this.tooltipOpen.set(true)
  }

  close() {
    clearTimeout(this.timer)
    this.stopTracking()
    if (this.tooltipOpen()) this.tooltipOpen.set(false)
  }

  protected enter(event: PointerEvent) {
    if (event.pointerType === "touch" || this.entered) return
    this.entered = true
    this.stopTracking()
    if (this.group?.instant) return this.open("instant-open")
    clearTimeout(this.timer)
    this.timer = setTimeout(() => this.open("delayed-open"), this.tooltipDelay() ?? this.group?.delayDuration() ?? TOOLTIP_DELAY)
  }

  // The pointer may move onto the hint to read it or select its text, so it stays open on the way there.
  protected leave(event: PointerEvent) {
    if (event.pointerType === "touch") return
    this.entered = false
    clearTimeout(this.timer)
    const panel = this.panel?.location.nativeElement as HTMLElement | undefined
    if (!panel) return
    const from = { x: event.clientX, y: event.clientY }
    const page = this.element.ownerDocument
    const move = (next: PointerEvent) => {
      const target = next.target as Node
      if (panel.contains(target) || this.element.contains(target) || isOnTheWay({ x: next.clientX, y: next.clientY }, from, panel.getBoundingClientRect())) return
      this.close()
    }
    this.stopTracking()
    page.addEventListener("pointermove", move)
    this.stopTracking = () => page.removeEventListener("pointermove", move)
  }

  protected press() {
    this.pressed = true
    this.element.ownerDocument.addEventListener("pointerup", () => (this.pressed = false), { once: true })
    this.close()
  }

  protected focused() {
    if (!this.pressed) this.open("instant-open")
  }

  protected clicked(event: Event) {
    if (event.defaultPrevented) return
    if (this.tooltipOnPress() && !this.tooltipOpen()) this.open("instant-open")
    else this.close()
  }
}
