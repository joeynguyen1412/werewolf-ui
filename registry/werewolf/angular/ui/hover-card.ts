import { ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, computed, inject, input, model, numberAttribute, signal, viewChild } from "@angular/core"

import { Layer, OVERLAY_ROOT, Portal, useFloating, type Align, type Side } from "@/registry/werewolf/angular/lib/overlay"
import { Part, Rest, useSlot } from "@/registry/werewolf/angular/lib/part"
import { POPOVER_COLLISION_PADDING, POPOVER_SIDE_OFFSET, popoverContentClassName } from "@/registry/werewolf/angular/ui/popover"
import { cn } from "@/registry/werewolf/lib/utils"

export { Portal }

// A focus that follows a touch this soon is the tap's own focus, so it does not open the card a second time.
export const HOVER_CARD_TOUCH_FOCUS_WINDOW = 800

export const hoverCardContentClassName = [
  "z-popover w-panel-sm max-w-[calc(100vw-2*var(--spacing-sm))]",
  "rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] px-lg py-md shadow-med",
  "font-sans text-md text-text-primary outline-hidden",
  "transition-[scale,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:scale-95",
  "data-[state=closed]:animate-exit-scale",
  "data-[side=bottom]:origin-top data-[side=top]:origin-bottom data-[side=left]:origin-right data-[side=right]:origin-left",
].join(" ")

/**
 * A preview that opens on hover or keyboard focus, for a link that works without it:
 * `<ng-container wwHoverCard><a wwLink wwHoverCardTrigger href="/linh">Linh</a><ww-hover-card-content *wwPortal>…</ww-hover-card-content></ng-container>`.
 */
@Directive({ selector: "[wwHoverCard]", providers: [{ provide: OVERLAY_ROOT, useExisting: HoverCard }] })
export class HoverCard {
  /** Controls the card with [(open)]; leave it out and the card keeps its own state from defaultOpen. */
  readonly open = model(false)
  /** Milliseconds before the card opens. */
  readonly openDelay = input(600, { transform: numberAttribute })
  /** Milliseconds before the card closes. */
  readonly closeDelay = input(300, { transform: numberAttribute })

  readonly trigger = signal<HTMLElement | null>(null)
  private timer: ReturnType<typeof setTimeout> | undefined
  private lastTouchAt = -Infinity

  constructor() {
    inject(DestroyRef).onDestroy(() => this.clearTimer())
  }

  clearTimer() {
    clearTimeout(this.timer)
  }
  /** Opens or closes the card after its delay. */
  schedule(open: boolean) {
    this.clearTimer()
    if (open !== this.open()) this.timer = setTimeout(() => this.open.set(open), open ? this.openDelay() : this.closeDelay())
  }
  touched() {
    this.lastTouchAt = Date.now()
  }
  wasRecentlyTouched() {
    return Date.now() - this.lastTouchAt < HOVER_CARD_TOUCH_FOCUS_WINDOW
  }
}

/** A mouse opens the card on hover and a keyboard on focus. A touch only focuses the trigger, so a tap follows its link. */
@Directive({
  selector: "[wwHoverCardTrigger]",
  host: {
    "(pointerenter)": "hover($event, true)",
    "(pointerleave)": "hover($event, false)",
    "(pointerdown)": "press($event)",
    "(focus)": "focused()",
    "(blur)": "card.schedule(false)",
  },
})
export class HoverCardTrigger {
  protected readonly card = inject(HoverCard)

  constructor() {
    useSlot("hover-card-trigger")
    this.card.trigger.set(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement)
    inject(DestroyRef).onDestroy(() => this.card.trigger.set(null))
  }

  protected hover(event: PointerEvent, over: boolean) {
    if (event.pointerType !== "touch") this.card.schedule(over)
  }
  protected press(event: PointerEvent) {
    if (event.pointerType === "touch") this.card.touched()
  }
  protected focused() {
    if (!this.card.wasRecentlyTouched()) this.card.schedule(true)
  }
}

/** The card, drawn at the end of the page while it is open. It never takes focus by itself. Write it with `*wwPortal`. */
@Component({
  selector: "ww-hover-card-content",
  imports: [Rest],
  template: `
    <div
      #panel
      data-slot="hover-card-content"
      [attr.role]="role()"
      [attr.tabindex]="tabindex()"
      [attr.data-state]="card.open() ? 'open' : 'closed'"
      [class]="classes()"
      [wwRest]="rest"
      (pointerenter)="card.clearTimer()"
      (pointerleave)="card.schedule(false)"
    ><ng-content /></div>
  `,
  providers: [Layer],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HoverCardContent extends Part {
  readonly side = input<Side>("bottom")
  readonly align = input<Align>("center")
  readonly sideOffset = input(POPOVER_SIDE_OFFSET, { transform: numberAttribute })
  readonly collisionPadding = input(POPOVER_COLLISION_PADDING, { transform: numberAttribute })
  readonly role = input("none")
  readonly tabindex = input(-1, { transform: numberAttribute })

  protected readonly card = inject(HoverCard)
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>("panel")
  protected readonly classes = computed(() => cn(popoverContentClassName, cn(hoverCardContentClassName, this.class())))

  constructor() {
    super()
    const { card } = this
    const layer = inject(Layer)
    const element = () => this.panel().nativeElement
    const close = () => {
      card.clearTimer()
      card.open.set(false)
    }
    layer.listen({
      element,
      escape: (event) => {
        event.preventDefault()
        // Focus first: on a card that is still open it does not start the wait to open one.
        card.trigger()?.focus()
        close()
      },
      outside: (event) => {
        if (!card.trigger()?.contains(event.target as Node)) close()
      },
    })
    useFloating({ anchor: card.trigger, content: element, side: this.side, align: this.align, sideOffset: this.sideOffset, collisionPadding: this.collisionPadding })
  }
}
