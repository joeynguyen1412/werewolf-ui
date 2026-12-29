import { ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, booleanAttribute, computed, effect, inject, input, model, numberAttribute, signal } from "@angular/core"

import { useId } from "@/registry/werewolf/angular/lib/id"
import { DIALOG_STATE, DialogClosePart, DialogPanelPart, DialogTriggerPart, Layer, OVERLAY_ROOT, Portal, useFloating, type Align, type DialogState, type Side } from "@/registry/werewolf/angular/lib/overlay"
import { Rest, useSlot } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

export { Portal }

// Token bindings mirror components/popover.spec.json. A panel the user acts in, anchored to its trigger, on the same
// raised surface as Tooltip and Select's list: border, raised fill, shadow-med. Container corners, since it holds
// controls. Never wider than the screen minus spacing-sm on each side, the same margin it keeps from the edges.
export const popoverContentClassName = [
  "z-popover w-panel-popover max-w-[calc(100vw-2*var(--spacing-sm))]",
  "rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] px-lg py-md shadow-med",
  "font-sans text-sm text-text-primary",
  "outline-hidden",
  // Fades and scales in on open, only when the user allows motion; otherwise it fades in. It leaves the same way,
  // faster (duration-fast, ease-exit). It grows from the edge that faces the trigger.
  "transition-[scale,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:scale-95",
  "data-[state=closed]:animate-exit-scale",
  "data-[side=bottom]:origin-top data-[side=top]:origin-bottom data-[side=left]:origin-right data-[side=right]:origin-left",
].join(" ")

// spacing-xs (4px) between the trigger and the panel, and spacing-sm (8px) from the edge of the screen. The primitive
// places the panel in px, so it takes numbers.
export const POPOVER_SIDE_OFFSET = 4

export const POPOVER_COLLISION_PADDING = 8

/**
 * Holds a trigger and the panel it opens next to itself, and draws nothing of its own:
 * `<ng-container wwPopover><button wwButton wwPopoverTrigger>Filter</button><ww-popover-content *wwPortal>…</ww-popover-content></ng-container>`.
 */
@Directive({
  selector: "[wwPopover]",
  providers: [
    { provide: OVERLAY_ROOT, useExisting: Popover },
    { provide: DIALOG_STATE, useExisting: Popover },
  ],
})
export class Popover implements DialogState {
  /** [(open)] opens and closes it from the app. Its trigger and Escape write back to it. */
  readonly open = model(false)
  /** Keeps focus in the panel and locks the page's scroll, for a panel that must be finished first. */
  readonly modal = input(false, { transform: booleanAttribute })

  readonly trigger = signal<HTMLElement | null>(null)
  readonly anchor = signal<HTMLElement | null>(null)
  readonly contentId = useId("popover")

  setOpen(open: boolean) {
    this.open.set(open)
  }
}

/** Opens the panel, from your own button: `<button wwButton wwPopoverTrigger>`. */
@Directive({ selector: "[wwPopoverTrigger]" })
export class PopoverTrigger extends DialogTriggerPart {
  constructor() {
    super()
    useSlot("popover-trigger")
    inject(Popover).trigger.set(this.element)
  }
}

/** Places the panel next to this element instead of the trigger, such as a whole input group. */
@Directive({ selector: "[wwPopoverAnchor]" })
export class PopoverAnchor {
  constructor() {
    useSlot("popover-anchor")
    const { anchor } = inject(Popover)
    anchor.set(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement)
    inject(DestroyRef).onDestroy(() => anchor.set(null))
  }
}

/** A Done or Cancel button inside the panel. Focus goes back to the trigger. */
@Directive({ selector: "[wwPopoverClose]" })
export class PopoverClose extends DialogClosePart {
  constructor() {
    super()
    useSlot("popover-close")
  }
}

/** The panel, drawn at the end of the page while the popover is open. Write it with `*wwPortal`. */
@Component({
  selector: "ww-popover-content",
  imports: [Rest],
  template: `<div #panel role="dialog" tabindex="-1" data-slot="popover-content" [id]="state.contentId" [attr.data-state]="dataState()" [attr.aria-label]="ariaLabel()" [attr.aria-labelledby]="ariaLabelledby()" [class]="classes()" [wwRest]="rest"><ng-content /></div>`,
  providers: [Layer],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PopoverContent extends DialogPanelPart {
  readonly side = input<Side>("bottom")
  readonly align = input<Align>("center")
  /** Space between the trigger and the panel, in px. */
  readonly sideOffset = input(POPOVER_SIDE_OFFSET, { transform: numberAttribute })
  /** Space the panel keeps from the edges of the screen, in px. */
  readonly collisionPadding = input(POPOVER_COLLISION_PADDING, { transform: numberAttribute })

  readonly ariaLabel = input<string | null>(null, { alias: "aria-label" })
  readonly ariaLabelledby = input<string | null>(null, { alias: "aria-labelledby" })

  protected readonly classes = computed(() => cn(popoverContentClassName, this.class()))

  constructor() {
    super()
    const popover = inject(Popover)
    // Placed first: a panel still in the flow of the page would scroll the page to it as it takes focus.
    useFloating({
      anchor: () => popover.anchor() ?? popover.trigger(),
      content: () => this.panel().nativeElement,
      side: this.side,
      align: this.align,
      sideOffset: this.sideOffset,
      collisionPadding: this.collisionPadding,
    })
    this.start()
    effect((onCleanup) => {
      const trigger = popover.trigger()
      if (!popover.modal() || !popover.open() || !trigger) return
      const prev = trigger.style.pointerEvents
      // Modal sets pointer-events: none on body, so keep the trigger clickable to toggle the panel directly.
      trigger.style.pointerEvents = "auto"
      onCleanup(() => {
        trigger.style.pointerEvents = prev
      })
    })
  }
}
