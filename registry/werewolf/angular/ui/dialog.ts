import { ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, afterNextRender, booleanAttribute, computed, inject, input, model, signal, type Signal } from "@angular/core"
import IconX from "@tabler/icons-angular/icons/IconX"
import { cva, type VariantProps } from "class-variance-authority"

import { layerControl, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { DIALOG_STATE, DialogClosePart, DialogPanelPart, DialogTriggerPart, Layer, OVERLAY_ROOT, Portal, type DialogState } from "@/registry/werewolf/angular/lib/overlay"
import { Rest, StyledPart, useSlot, type ClassValue } from "@/registry/werewolf/angular/lib/part"
import { Button } from "@/registry/werewolf/angular/ui/button"
import { cn } from "@/registry/werewolf/lib/utils"

export { Portal }

// Token bindings mirror components/dialog.spec.json.

export const dialogOverlayClassName =
  // Fades in with the content on open, and out on close (duration-fast, ease-exit).
  "fixed inset-0 z-overlay bg-overlay-scrim transition-[opacity] duration-slow ease-enter starting:opacity-0 data-[state=closed]:animate-exit-fade"

export const dialogContentVariants = cva(
  [
    "fixed top-1/2 left-1/2 z-overlay grid w-[calc(100%-2*var(--spacing-lg))] -translate-x-1/2 -translate-y-1/2",
    // At least spacing-lg from every viewport edge; taller content scrolls inside the panel.
    "max-h-[calc(100dvh-2*var(--spacing-lg))] overflow-y-auto",
    // With a DialogBody the panel stops scrolling and becomes a column: header and footer stay put, the body scrolls.
    "has-[>[data-slot=dialog-body]]:flex has-[>[data-slot=dialog-body]]:flex-col has-[>[data-slot=dialog-body]]:overflow-hidden",
    "gap-lg rounded-shell border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xl font-sans text-text-primary shadow-high",
    "outline-hidden focus-visible:focus-ring",
    // Fades and scales in on open, only when the user allows motion; otherwise it fades in. On close it does the same
    // in reverse, faster (duration-fast, ease-exit). Centered in the viewport, so it scales from its center.
    "transition-[scale,opacity] duration-slow ease-enter starting:opacity-0 motion-safe:starting:scale-95",
    "data-[state=closed]:animate-exit-scale",
  ],
  {
    variants: {
      // Widest the panel gets; on a narrow screen every size is the viewport minus spacing-lg on each side.
      size: {
        sm: "max-w-md",
        md: "max-w-lg",
        lg: "max-w-2xl",
        xl: "max-w-4xl",
        // The whole viewport minus spacing-lg on each side, in both directions: editors and previews.
        full: "h-[calc(100dvh-2*var(--spacing-lg))] max-w-none",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
)

export const dialogContentClassName = dialogContentVariants()

export const dialogHeaderClassName = "flex flex-col gap-sm text-left"

export const dialogFooterClassName = "flex flex-col-reverse gap-sm sm:flex-row sm:justify-end"

export const dialogTitleClassName = "text-heading-3 font-medium tracking-heading text-text-primary"

export const dialogDescriptionClassName = "text-sm tracking-body text-text-secondary"

// Scrolls on its own between the header and the footer. The edge fade shows only while the content overflows, so a
// short body is never dimmed.
export const dialogBodyClassName = "-mx-xl min-h-0 flex-1 overflow-y-auto data-overflow:mask-scroll-y px-xl py-sm"

export const dialogCloseClassName = [
  "absolute top-md right-md inline-flex h-element-sm aspect-square items-center justify-center",
  "rounded-element text-icon-secondary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary",
].join(" ")

/**
 * Holds a trigger and its panel, and draws nothing of its own:
 * `<ng-container wwDialog><button wwButton wwDialogTrigger>Edit</button><ww-dialog-content *wwPortal>…</ww-dialog-content></ng-container>`.
 */
@Directive({
  selector: "[wwDialog]",
  providers: [
    { provide: OVERLAY_ROOT, useExisting: Dialog },
    { provide: DIALOG_STATE, useExisting: Dialog },
  ],
})
export class Dialog implements DialogState {
  /** [(open)] to control it; otherwise it starts from defaultOpen. */
  readonly open = model(false)
  /** false lets the page behind take focus and scroll. Default true. */
  readonly modalInput = input(true, { alias: "modal", transform: booleanAttribute })
  readonly modal: Signal<boolean> = this.modalInput

  readonly trigger = signal<HTMLElement | null>(null)
  readonly contentId = useId("dialog")
  readonly titleId = signal(useId("dialog-title"))
  readonly descriptionId = signal<string | null>(useId("dialog-description"))

  setOpen(open: boolean) {
    this.open.set(open)
  }
}

/** Opens the dialog, from your own button: `<button wwButton wwDialogTrigger>`. */
@Directive({ selector: "[wwDialogTrigger]" })
export class DialogTrigger extends DialogTriggerPart {
  constructor() {
    super()
    useSlot("dialog-trigger")
    inject(Dialog).trigger.set(this.element)
  }
}

/** Closes the dialog, from your own button: `<button wwButton variant="secondary" wwDialogClose>Cancel</button>`. */
@Directive({ selector: "[wwDialogClose]" })
export class DialogClose extends DialogClosePart {
  constructor() {
    super()
    useSlot("dialog-close")
  }
}

/** The panel and the scrim behind it, drawn at the end of the page while the dialog is open. Write it with `*wwPortal`. */
@Component({
  selector: "ww-dialog-content",
  imports: [Icon, Rest],
  template: `
    <!-- A dialog that is not modal has no scrim, and the page behind it still takes presses. -->
    @if (state.modal()) {<div data-slot="dialog-overlay" [attr.data-state]="dataState()" [class]="scrimClasses()"></div>}
    <div
      #panel
      role="dialog"
      tabindex="-1"
      data-slot="dialog-content"
      [id]="state.contentId"
      [attr.data-state]="dataState()"
      [attr.data-size]="size()"
      [attr.data-dismissible]="dismissible() ? null : 'false'"
      [attr.aria-labelledby]="dialog.titleId()"
      [attr.aria-describedby]="dialog.descriptionId()"
      [class]="classes()"
      [wwRest]="rest"
    >
      <ng-content />
      @if (showCloseButton()) {
        <button type="button" data-slot="dialog-close-button" [class]="closeClasses" (click)="state.setOpen(false)">
          <svg [wwIcon]="IconX" size="16"></svg>
          <span class="sr-only">{{ closeLabel() }}</span>
        </button>
      }
    </div>
  `,
  providers: [Layer],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DialogContent extends DialogPanelPart {
  readonly size = input<NonNullable<VariantProps<typeof dialogContentVariants>["size"]>>("md")
  /** Adds a Close button at the end. Hide the corner close (showCloseButton={false} on DialogContent) only when the footer has one. */
  readonly showCloseButton = input(true, { transform: booleanAttribute })
  /** Classes for the scrim behind the panel, merged after its own. */
  readonly overlayClass = input<ClassValue>()
  /**
   * false stops a click on the scrim (or anywhere outside) from closing the dialog, for a form with unsaved input.
   * Escape, the close button and Cancel still close it.
   */
  readonly dismissible = input(true, { transform: booleanAttribute })
  /** The name of the corner close button, for a page in another language. Default "Close". */
  readonly closeLabel = input("Close")

  protected readonly dialog = inject(Dialog)
  protected readonly classes = computed(() => cn(dialogContentVariants({ size: this.size() }), this.class()))
  protected readonly scrimClasses = computed(() => cn(dialogOverlayClassName, this.overlayClass()))
  protected readonly closeClasses = dialogCloseClassName
  protected readonly IconX = IconX

  constructor() {
    super()
    this.start({ outside: this.dismissible })
    useAgentControl(() => layerControl(() => this.panel().nativeElement, { kind: "dialog" }))
  }
}

@Directive({ selector: "[wwDialogHeader]", host: { "data-slot": "dialog-header" } })
export class DialogHeader extends StyledPart {
  protected readonly base = dialogHeaderClassName
}

/** Scrolls on its own between the header and the footer. The edge fade shows only while the content overflows. */
@Directive({ selector: "[wwDialogBody]", host: { "data-slot": "dialog-body", "[attr.data-overflow]": "overflowing() ? '' : null" } })
export class DialogBody extends StyledPart {
  protected readonly base = dialogBodyClassName
  protected readonly overflowing = signal(false)

  constructor() {
    super()
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      if (typeof ResizeObserver === "undefined") return
      const update = () => this.overflowing.set(element.scrollHeight > element.clientHeight + 1)
      const observer = new ResizeObserver(update)
      const watchChildren = () => {
        observer.disconnect()
        observer.observe(element)
        for (const child of Array.from(element.children)) observer.observe(child)
        update()
      }
      watchChildren()
      const mutations = new MutationObserver(watchChildren)
      mutations.observe(element, { childList: true })
      destroyRef.onDestroy(() => {
        mutations.disconnect()
        observer.disconnect()
      })
    })
  }
}

/** Cancel first in the markup: left on desktop, bottom on a phone. */
@Component({
  selector: "[wwDialogFooter]",
  imports: [Button],
  template: `<ng-content />@if (showCloseButton()) {<button wwButton variant="secondary" (click)="dialog.setOpen(false)">{{ closeLabel() }}</button>}`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "data-slot": "dialog-footer" },
})
export class DialogFooter extends StyledPart {
  /** Adds a Close button at the end. Hide the corner close (showCloseButton={false} on DialogContent) only when the footer has one. */
  readonly showCloseButton = input(false, { transform: booleanAttribute })
  /** The name of the corner close button, for a page in another language. Default "Close". */
  readonly closeLabel = input("Close")
  protected readonly dialog = inject(DIALOG_STATE)
  protected readonly base = dialogFooterClassName
}

/** Names the dialog. */
@Directive({ selector: "h2[wwDialogTitle]", host: { "data-slot": "dialog-title", "[id]": "id()" } })
export class DialogTitle extends StyledPart {
  protected readonly base = dialogTitleClassName
  protected readonly id = inject(Dialog).titleId
}

@Directive({ selector: "p[wwDialogDescription]", host: { "data-slot": "dialog-description", "[id]": "id()" } })
export class DialogDescription extends StyledPart {
  protected readonly base = dialogDescriptionClassName
  protected readonly id = inject(Dialog).descriptionId
}
