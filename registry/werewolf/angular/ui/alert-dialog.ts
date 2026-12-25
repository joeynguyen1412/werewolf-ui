import { ChangeDetectionStrategy, Component, Directive, computed, inject, input, signal } from "@angular/core"

import { layerControl, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { DIALOG_STATE, DialogClosePart, DialogPanelPart, DialogTriggerPart, Layer, OVERLAY_ROOT, Portal } from "@/registry/werewolf/angular/lib/overlay"
import { Rest, StyledPart, useSlot } from "@/registry/werewolf/angular/lib/part"
import { BUTTON_GROUP, type ButtonSize, type ButtonVariant } from "@/registry/werewolf/angular/ui/button"
import { Dialog, dialogContentClassName, dialogDescriptionClassName, dialogFooterClassName, dialogHeaderClassName, dialogOverlayClassName, dialogTitleClassName } from "@/registry/werewolf/angular/ui/dialog"
import { cn } from "@/registry/werewolf/lib/utils"

export { Portal }

// Token bindings mirror components/alert-dialog.spec.json. Same look as Dialog (classes imported, not copied), narrower
// panel. The primitive gives role="alertdialog", aria-labelledby / aria-describedby, the focus trap, Escape to cancel,
// no close on a scrim click, and focus on Cancel when it opens. No corner close: Cancel or Escape are the way out.
export const alertDialogContentClassName = cn(dialogContentClassName, "max-w-md")

// sm narrows the panel to max-w-sm for a one-line question; md (default) is the max-w-md above.
export const alertDialogSizeClassNames = { sm: "max-w-sm", md: "" } as const

// A warning icon above the title, on the danger soft fill: 40px circle, 20px icon.
export const alertDialogMediaClassName = cn(
  "mb-xs inline-flex size-10 shrink-0",
  "items-center justify-center",
  "rounded-full",
  "bg-background-danger text-text-danger",
  "[&_svg]:pointer-events-none",
  "[&_svg]:size-icon-lg [&_svg]:shrink-0"
)

const buttonDefaults = (variant: ButtonVariant) => ({ provide: BUTTON_GROUP, useValue: { size: signal<ButtonSize>("md"), variant: signal(variant) } })

/**
 * A question the person has to answer before going on. A press on the page behind does not close it.
 * `<ng-container wwAlertDialog><button wwButton wwAlertDialogTrigger>Delete</button><ww-alert-dialog-content *wwPortal>…</ww-alert-dialog-content></ng-container>`
 */
@Directive({
  selector: "[wwAlertDialog]",
  providers: [
    { provide: Dialog, useExisting: AlertDialog },
    { provide: OVERLAY_ROOT, useExisting: AlertDialog },
    { provide: DIALOG_STATE, useExisting: AlertDialog },
  ],
})
export class AlertDialog extends Dialog {
  override readonly modal = signal(true)
}

@Directive({ selector: "[wwAlertDialogTrigger]" })
export class AlertDialogTrigger extends DialogTriggerPart {
  constructor() {
    super()
    useSlot("alert-dialog-trigger")
    inject(Dialog).trigger.set(this.element)
  }
}

/** The panel. It has no corner close: Cancel or Escape are the way out. Write it with `*wwPortal`. */
@Component({
  selector: "ww-alert-dialog-content",
  imports: [Rest],
  template: `
    <div data-slot="alert-dialog-overlay" [attr.data-state]="dataState()" [class]="scrimClasses"></div>
    <div
      #panel
      role="alertdialog"
      tabindex="-1"
      data-slot="alert-dialog-content"
      [id]="state.contentId"
      [attr.data-state]="dataState()"
      [attr.data-size]="size()"
      [attr.aria-labelledby]="dialog.titleId()"
      [attr.aria-describedby]="dialog.descriptionId()"
      [class]="classes()"
      [wwRest]="rest"
    ><ng-content /></div>
  `,
  providers: [Layer],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlertDialogContent extends DialogPanelPart {
  readonly size = input<keyof typeof alertDialogSizeClassNames>("md")

  protected readonly dialog = inject(Dialog)
  protected readonly scrimClasses = dialogOverlayClassName
  protected readonly classes = computed(() => cn(alertDialogContentClassName, alertDialogSizeClassNames[this.size()], this.class()))

  constructor() {
    super()
    this.start({
      outside: () => false,
      // Focus goes to Cancel, so a stray Enter loses nothing.
      openFocus: (event) => {
        const cancel = this.panel().nativeElement.querySelector<HTMLElement>('[data-slot="alert-dialog-cancel"]')
        if (!cancel) return
        event.preventDefault()
        cancel.focus({ preventScroll: true })
      },
    })
    useAgentControl(() => layerControl(() => this.panel().nativeElement, { kind: "alertdialog" }))
  }
}

@Directive({ selector: "[wwAlertDialogHeader]", host: { "data-slot": "alert-dialog-header" } })
export class AlertDialogHeader extends StyledPart {
  protected readonly base = dialogHeaderClassName
}

/** Decorative: the title says what is at stake, so the icon is hidden from screen readers. */
@Directive({ selector: "[wwAlertDialogMedia]", host: { "data-slot": "alert-dialog-media", "aria-hidden": "true" } })
export class AlertDialogMedia extends StyledPart {
  protected readonly base = alertDialogMediaClassName
}

/** Cancel first in the markup: left on desktop, bottom on a phone. */
@Directive({ selector: "[wwAlertDialogFooter]", host: { "data-slot": "alert-dialog-footer" } })
export class AlertDialogFooter extends StyledPart {
  protected readonly base = dialogFooterClassName
}

@Directive({ selector: "h2[wwAlertDialogTitle]", host: { "data-slot": "alert-dialog-title", "[id]": "id()" } })
export class AlertDialogTitle extends StyledPart {
  protected readonly base = dialogTitleClassName
  protected readonly id = inject(Dialog).titleId
}

@Directive({ selector: "p[wwAlertDialogDescription]", host: { "data-slot": "alert-dialog-description", "[id]": "id()" } })
export class AlertDialogDescription extends StyledPart {
  protected readonly base = dialogDescriptionClassName
  protected readonly id = inject(Dialog).descriptionId
}

/** Only closes, on a Button that is secondary by default. It takes focus when the dialog opens. */
@Directive({ selector: "button[wwAlertDialogCancel]", providers: [buttonDefaults("secondary")] })
export class AlertDialogCancel extends DialogClosePart {
  constructor() {
    super()
    useSlot("alert-dialog-cancel")
  }
}

/**
 * Does the destructive thing, on a Button that is destructive by default. Label it with the action ("Delete project"),
 * never "Continue" or "OK". Your handler runs first; `preventDefault()` in it keeps the dialog open, for work that may fail.
 */
@Directive({ selector: "button[wwAlertDialogAction]", providers: [buttonDefaults("destructive")] })
export class AlertDialogAction extends DialogClosePart {
  constructor() {
    super()
    useSlot("alert-dialog-action")
  }
}
