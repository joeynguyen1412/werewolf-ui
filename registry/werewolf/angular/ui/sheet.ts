import { ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, afterNextRender, booleanAttribute, computed, inject, input, signal, viewChild } from "@angular/core"
import IconX from "@tabler/icons-angular/icons/IconX"
import { cva } from "class-variance-authority"

import { layerControl, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { ContentState, IfContent, NoContent } from "@/registry/werewolf/angular/lib/content"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { DIALOG_STATE, DialogClosePart, DialogPanelPart, DialogTriggerPart, Layer, OVERLAY_ROOT, Portal } from "@/registry/werewolf/angular/lib/overlay"
import { Rest, StyledPart, useSlot } from "@/registry/werewolf/angular/lib/part"
import { useKeyboardInset, useSheetSwipe, type SheetSize } from "@/registry/werewolf/angular/lib/sheet/swipe"
import { Dialog, dialogCloseClassName, dialogDescriptionClassName, dialogFooterClassName, dialogHeaderClassName, dialogOverlayClassName, dialogTitleClassName } from "@/registry/werewolf/angular/ui/dialog"
import { cn } from "@/registry/werewolf/lib/utils"

export { Portal }
export type { SheetSize }

// Token bindings mirror components/sheet.spec.json. A dialog that slides in from an edge of the screen and fills it
// along that edge: Dialog's scrim, raised surface, shadow-high and close button, with the border and the page corners
// only on the side that faces the content.
export const sheetContentCva = cva(
  [
    "fixed z-overlay flex flex-col gap-lg",
    "border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xl font-sans text-text-primary shadow-high",
    "outline-hidden focus-visible:focus-ring",
    // Slides in from its edge on open, only when the user allows motion; otherwise it fades in. On close it slides back
    // out to the same edge (duration-medium, ease-exit), or fades out. A bottom sheet moves on the spring instead: below.
    "transition-[translate,opacity] duration-slow ease-enter starting:opacity-0",
    // Swipe to dismiss (side bottom): the panel follows the finger with no transition, then settles back on the spring
    // (duration-spring, ease-spring). Under reduced motion it jumps back without moving.
    "data-[swipe=dragging]:transition-none data-[swipe=settling]:duration-spring data-[swipe=settling]:ease-spring motion-reduce:data-[swipe=settling]:transition-none",
  ],
  {
    variants: {
      // Each side adds the safe area insets of the screen edges it touches to its spacing-xl padding.
      side: {
        top: "inset-x-0 top-0 overflow-y-auto border-b pt-[calc(var(--spacing-xl)+var(--spacing-safe-top))] pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] pr-[calc(var(--spacing-xl)+var(--spacing-safe-right))] motion-safe:starting:-translate-y-full data-[state=closed]:animate-exit-slide-top",
        right: "inset-y-0 right-0 w-full overflow-y-auto border-s pr-[calc(var(--spacing-xl)+var(--spacing-safe-right))] pt-[calc(var(--spacing-xl)+var(--spacing-safe-top))] pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))] motion-safe:starting:translate-x-full data-[state=closed]:animate-exit-slide-right",
        // Like the iOS system sheet, a bottom sheet presents and dismisses on a critically damped spring (duration-spring,
        // ease-spring) and never fades while it moves. Under reduced motion it fades in and out like the other sides.
        // On wide screens it caps at size-panel-xl (640px) and centers horizontally. At rest it hugs content up to its
        // size cap; taller content can expand up to the viewport minus the top safe area and spacing-lg.
        // While the on-screen keyboard is open (data-keyboard, lib/sheet-keyboard) the sheet reaches down behind it. The
        // covered part is a clear bottom border, which shows the sheet's own fill and stays out of the scrolling area. The
        // rest is no taller than the visible viewport minus the top safe area. When the header and the footer leave a field
        // too little room (tight), the whole sheet scrolls.
        // Write data-[keyboard], not data-keyboard: only the bracket form sorts after data-[detent=expanded] and caps it too.
        bottom: [
          "inset-x-0 mx-auto bottom-0 w-full max-w-panel-xl overflow-hidden border-t sm:border-x pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))] pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] pr-[calc(var(--spacing-xl)+var(--spacing-safe-right))]",
          "motion-safe:starting:translate-y-full motion-safe:transition-[translate,height,max-height] motion-safe:duration-spring motion-safe:ease-spring data-[state=closed]:animate-exit-spring-bottom",
          "data-[detent=expanded]:max-h-[calc(100dvh-var(--spacing-safe-top)-var(--spacing-lg))]",
          "data-[resizing=true]:max-h-[calc(100dvh-var(--spacing-safe-top)-var(--spacing-lg))]",
          "data-[keyboard]:max-h-[calc(var(--sheet-visible-height)+var(--sheet-keyboard-inset)-var(--spacing-safe-top)-var(--spacing-lg))] data-[keyboard]:border-b-(length:--sheet-keyboard-inset) data-[keyboard]:border-b-transparent data-[keyboard]:pb-xl",
          "data-[keyboard=tight]:overflow-y-auto motion-safe:scroll-smooth",
        ],
        left: "inset-y-0 left-0 w-full overflow-y-auto border-e pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] pt-[calc(var(--spacing-xl)+var(--spacing-safe-top))] pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))] motion-safe:starting:-translate-x-full data-[state=closed]:animate-exit-slide-left",
      },
      // Width for left and right, resting height cap for top and bottom. full uses the expanded detent on bottom
      // (reserving the top safe area and spacing-lg) and covers the full side elsewhere.
      size: {
        sm: "",
        md: "",
        lg: "",
        full: "",
      },
    },
    compoundVariants: [
      { side: ["left", "right"], size: "sm", className: "max-w-panel-sm" },
      { side: ["left", "right"], size: "md", className: "max-w-panel-lg" },
      { side: ["left", "right"], size: "lg", className: "max-w-2xl" },
      { side: ["top", "bottom"], size: "sm", className: "max-h-1/3" },
      { side: ["top", "bottom"], size: "md", className: "max-h-1/2" },
      { side: ["top", "bottom"], size: "lg", className: "max-h-3/4" },
      { side: "top", size: "full", className: "h-dvh" },
      {
        side: "bottom",
        size: "full",
        className:
          "h-[calc(100dvh-var(--spacing-safe-top)-var(--spacing-lg))] data-[keyboard]:h-[calc(var(--sheet-visible-height)+var(--sheet-keyboard-inset)-var(--spacing-safe-top)-var(--spacing-lg))]",
      },
      // Deep shell corners on the two corners that face the content. Bottom full keeps shell corners because it stops
      // below the top safe area and spacing-lg; top, left and right full stay flush with the screen edges.
      { side: "top", size: ["sm", "md", "lg"], className: "rounded-b-shell" },
      { side: "right", size: ["sm", "md", "lg"], className: "rounded-s-shell" },
      { side: "bottom", size: ["sm", "md", "lg", "full"], className: "rounded-t-shell" },
      { side: "left", size: ["sm", "md", "lg"], className: "rounded-e-shell" },
    ],
    defaultVariants: {
      side: "right",
      size: "md",
    },
  }
)

export const sheetContentVariants = (...args: Parameters<typeof sheetContentCva>) => cn(sheetContentCva(...args))

export const sheetContentClassName = sheetContentVariants()

// The footer sits at the end of the panel, however short the content is.
export const sheetFooterClassName = cn(dialogFooterClassName, "mt-auto")

// The scrim follows the swipe: no transition while the finger moves, so its opacity tracks the offset. Behind a bottom
// sheet it is the lighter dim of the iOS system sheet (color-overlay-scrim-sheet) and fades on the sheet's spring.
export const sheetOverlayClassName = cn(
  dialogOverlayClassName,
  "data-[swipe=dragging]:transition-none",
  "data-[side=bottom]:bg-overlay-scrim-sheet data-[side=bottom]:motion-safe:duration-spring data-[side=bottom]:motion-safe:ease-spring data-[side=bottom]:data-[state=closed]:animate-exit-spring-fade"
)

// The drag handle of a bottom sheet, like the system grabber: a centered row, and in it a small rounded bar. When the
// sheet has two detents (resting and expanded), tapping or activating it toggles between them; when it has only one
// detent, it stays a decorative drag cue. The row is where a drag can always start, and the bar's hit area keeps it easy
// to grab.
export const sheetHandleRowClassName = "flex touch-none select-none justify-center self-stretch pt-2xs"

export const sheetHandleClassName = [
  "relative w-11 h-(--spacing-xs) shrink-0 cursor-grab rounded-full bg-(--color-border-strong)",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
].join(" ")

export type SheetSide = "top" | "right" | "bottom" | "left"

/**
 * A dialog that slides in from an edge:
 * `<ng-container wwSheet><button wwButton wwSheetTrigger>Filters</button><ww-sheet-content *wwPortal side="right">…</ww-sheet-content></ng-container>`.
 */
@Directive({
  selector: "[wwSheet]",
  providers: [
    { provide: Dialog, useExisting: Sheet },
    { provide: OVERLAY_ROOT, useExisting: Sheet },
    { provide: DIALOG_STATE, useExisting: Sheet },
  ],
})
export class Sheet extends Dialog {}

@Directive({ selector: "[wwSheetTrigger]" })
export class SheetTrigger extends DialogTriggerPart {
  constructor() {
    super()
    useSlot("sheet-trigger")
    inject(Dialog).trigger.set(this.element)
  }
}

@Directive({ selector: "[wwSheetClose]" })
export class SheetClose extends DialogClosePart {
  constructor() {
    super()
    useSlot("sheet-close")
  }
}

/**
 * The panel and the scrim behind it, drawn at the end of the page while the sheet is open. A wwSheetHeader and a
 * wwSheetFooter stay put, and what is between them scrolls. Write it with `*wwPortal`.
 */
@Component({
  selector: "ww-sheet-content",
  imports: [Icon, IfContent, NoContent, Rest],
  template: `
    @if (state.modal()) {<div #overlay data-slot="sheet-overlay" [attr.data-state]="dataState()" [attr.data-side]="side()" [class]="scrimClasses"></div>}
    <div
      #panel
      role="dialog"
      tabindex="-1"
      data-slot="sheet-content"
      [id]="state.contentId"
      [attr.data-state]="dataState()"
      [attr.data-side]="side()"
      [attr.data-size]="size()"
      [attr.data-detent]="bottom() ? swipe.detent() : null"
      [attr.aria-labelledby]="dialog.titleId()"
      [attr.aria-describedby]="described() ? dialog.descriptionId() : null"
      [class]="classes()"
      [wwRest]="rest"
      (pointerdown)="swipe.onPointerDown($event)"
      (pointermove)="swipe.onPointerMove($event)"
      (pointerup)="swipe.onPointerEnd($event)"
      (pointercancel)="swipe.onPointerEnd($event)"
    >
      @if (showHandle()) {
        <div data-slot="sheet-handle-row" [class]="handleRowClasses">
          @if (swipe.canExpand()) {
            <div
              data-slot="sheet-handle"
              role="slider"
              tabindex="0"
              aria-orientation="vertical"
              [attr.aria-label]="handleLabel()"
              aria-valuemin="0"
              aria-valuemax="1"
              [attr.aria-valuenow]="swipe.detent() === 'expanded' ? 1 : 0"
              [attr.aria-valuetext]="swipe.detent() === 'expanded' ? 'Expanded' : 'Collapsed'"
              [class]="handleButtonClasses"
              (click)="swipe.onHandleClick($event)"
              (keydown)="swipe.onHandleKeyDown($event)"
            ></div>
          } @else {
            <!-- Single-detent sheets keep the handle as a decorative drag cue only; a tap does nothing. -->
            <div data-slot="sheet-handle" aria-hidden="true" [class]="handleClasses"></div>
          }
          <!-- Out of sight and of the accessibility tree: a swipe past the release rule presses it. -->
          @if (swipeToDismiss()) {<button #close type="button" hidden tabindex="-1" data-slot="sheet-swipe-close" (click)="state.setOpen(false)"></button>}
        </div>
      }
      <ng-content select="[wwSheetHeader]" />
      <div *wwIfContent #body data-slot="sheet-body" [class]="bodyClasses()" (wheel)="swipe.onBodyWheel($event)" (focusin)="!opening && swipe.onBodyFocus()"><ng-content><ng-container wwNoContent /></ng-content></div>
      <ng-content select="[wwSheetFooter]" />
      @if (showCloseButton()) {
        <button type="button" data-slot="sheet-close-button" [class]="closeClasses()" (click)="state.setOpen(false)">
          <svg [wwIcon]="IconX" size="16"></svg>
          <span class="sr-only">{{ closeLabel() }}</span>
        </button>
      }
    </div>
  `,
  providers: [Layer],
  viewProviders: [ContentState],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SheetContent extends DialogPanelPart {
  readonly side = input<SheetSide>("right")
  readonly size = input<SheetSize>("md")
  /** The corner close button. Hide it only when the footer has a Cancel or Close. */
  readonly showCloseButton = input(true, { transform: booleanAttribute })
  /** side bottom only: drag the sheet down to close it, with a drag handle at the top, like the iOS system sheet. */
  readonly swipeToDismiss = input(true, { transform: booleanAttribute })
  /** Accessible name of the drag handle when the sheet can resize between resting and expanded detents. */
  readonly handleLabel = input("Resize sheet")
  /** Name of the corner close button. Default "Close". */
  readonly closeLabel = input("Close")

  protected readonly dialog = inject(Dialog)
  /** The descriptions inside the panel, which it points at only while there is one. */
  readonly described = signal(0)
  protected readonly bottom = computed(() => this.side() === "bottom")
  private readonly body = viewChild<ElementRef<HTMLElement>>("body")
  private readonly overlay = viewChild<ElementRef<HTMLElement>>("overlay")
  private readonly close = viewChild<ElementRef<HTMLElement>>("close")
  private readonly element = () => this.panel().nativeElement
  protected readonly swipe = useSheetSwipe(
    { content: this.element, body: () => this.body()?.nativeElement, overlay: () => this.overlay()?.nativeElement, close: () => this.close()?.nativeElement },
    this.bottom,
    this.swipeToDismiss,
    this.size,
  )
  protected readonly showHandle = computed(() => this.bottom() && (this.swipeToDismiss() || this.swipe.canExpand()))
  protected readonly classes = computed(() => cn(sheetContentVariants({ side: this.side(), size: this.size() }), this.showHandle() && "pt-xs", this.class()))
  protected readonly bodyClasses = computed(() => {
    const tokens = this.classes().split(/\s+/)
    const bleedX = !tokens.includes("p-0") && !tokens.includes("px-0")
    const bleedY = !tokens.includes("p-0") && !tokens.includes("py-0")
    return cn(
      "flex min-h-0 flex-1 flex-col overscroll-y-contain motion-safe:scroll-smooth",
      "in-data-[keyboard=tight]:grid in-data-[keyboard=tight]:grid-cols-1 in-data-[keyboard=tight]:flex-none in-data-[keyboard=tight]:auto-rows-max in-data-[keyboard=tight]:overflow-visible",
      !tokens.includes("gap-0") && "gap-lg",
      bleedX && "-mx-xl px-xl",
      bleedY && "-my-sm py-sm",
      this.bottom() && this.swipe.canExpand() && this.swipe.detent() === "resting" ? "overflow-y-hidden touch-none in-data-[keyboard=open]:overflow-y-auto in-data-[keyboard=open]:touch-auto" : "overflow-y-auto",
    )
  })
  protected readonly closeClasses = computed(() => cn(dialogCloseClassName, this.bottom() && "top-xl right-[calc(var(--spacing-xl)+var(--spacing-safe-right))]"))
  protected readonly scrimClasses = sheetOverlayClassName
  protected readonly handleRowClasses = cn("shrink-0", sheetHandleRowClassName)
  protected readonly handleClasses = sheetHandleClassName
  protected readonly handleButtonClasses = cn(sheetHandleClassName, "cursor-pointer outline-hidden transition-control duration-fast ease-standard focus-visible:focus-ring")
  protected readonly IconX = IconX
  protected opening = true

  constructor() {
    super()
    this.start()
    afterNextRender(() => {
      this.opening = false
    })
    useKeyboardInset(this.bottom, this.element)
    useAgentControl(() => layerControl(this.element, { kind: "sheet" }))
  }
}

@Directive({ selector: "[wwSheetHeader]", host: { "data-slot": "sheet-header" } })
export class SheetHeader extends StyledPart {
  protected readonly base = () => ["shrink-0", dialogHeaderClassName]
}

@Directive({ selector: "[wwSheetFooter]", host: { "data-slot": "sheet-footer" } })
export class SheetFooter extends StyledPart {
  protected readonly base = () => ["shrink-0", sheetFooterClassName]
}

@Directive({ selector: "h2[wwSheetTitle]", host: { "data-slot": "sheet-title", "[id]": "id()" } })
export class SheetTitle extends StyledPart {
  protected readonly base = dialogTitleClassName
  protected readonly id = inject(Dialog).titleId
}

@Directive({ selector: "p[wwSheetDescription]", host: { "data-slot": "sheet-description", "[id]": "id()" } })
export class SheetDescription extends StyledPart {
  protected readonly base = dialogDescriptionClassName
  protected readonly id = inject(Dialog).descriptionId

  constructor() {
    super()
    const { described } = inject(SheetContent)
    described.update((count) => count + 1)
    inject(DestroyRef).onDestroy(() => described.update((count) => count - 1))
  }
}
