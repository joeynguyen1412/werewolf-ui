import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, TemplateRef, booleanAttribute, computed, contentChild, input, output } from "@angular/core"
import IconAlertCircle from "@tabler/icons-angular/icons/IconAlertCircle"
import IconAlertTriangle from "@tabler/icons-angular/icons/IconAlertTriangle"
import IconCircleCheck from "@tabler/icons-angular/icons/IconCircleCheck"
import IconInfoCircle from "@tabler/icons-angular/icons/IconInfoCircle"
import IconX from "@tabler/icons-angular/icons/IconX"

import { IfContent, NoContent, isTemplate, type Content } from "@/registry/werewolf/angular/lib/content"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

export type AlertVariant = "info" | "success" | "warning" | "danger"

export const alertClassName = "flex items-start gap-md rounded-container border px-lg py-md font-sans text-sm text-text-primary"

export const alertColors: Record<AlertVariant, string> = {
  info: "border-border-info bg-background-info",
  success: "border-border-success bg-background-success",
  warning: "border-border-warning bg-background-warning",
  danger: "border-border-danger bg-background-danger",
}

export const alertIconColors: Record<AlertVariant, string> = {
  info: "[&_svg]:text-text-info",
  success: "[&_svg]:text-text-success",
  warning: "[&_svg]:text-text-warning",
  danger: "[&_svg]:text-text-danger",
}

// The status color is only on the icon; title and body are primary text. The icon sits in a box one line tall
// (h-lh), so it stays level with the title's first line however the title wraps.
export const alertIconClassName = "flex h-lh shrink-0 items-center"

export const alertCloseClassName = [
  "relative inline-flex size-5 shrink-0 items-center justify-center rounded-inner text-icon-primary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed hover:overlay-hover active:overlay-pressed",
  "outline-hidden focus-visible:focus-ring",
].join(" ")

const alertIcons = { info: IconInfoCircle, success: IconCircleCheck, warning: IconAlertTriangle, danger: IconAlertCircle }

/** `<ww-alert variant="success" title="Saved">Your changes are live.</ww-alert>` */
@Component({
  selector: "ww-alert",
  imports: [Icon, IfContent, NgTemplateOutlet, NoContent, Rest],
  template: `
    <section
      data-slot="alert"
      [attr.data-variant]="variant()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="ariaLabelledby() ?? (ariaLabel() ? null : titleId)"
      [class]="classes()"
      [wwRest]="rest"
    >
      @if (!hideIcon()) {
        <span data-slot="alert-icon" aria-hidden="true" [class]="iconClasses()">
          @if (icon(); as icon) {<ng-container [ngTemplateOutlet]="icon" />} @else {<svg [wwIcon]="icons[variant()]" size="16"></svg>}
        </span>
      }
      <div data-slot="alert-content" class="flex min-w-0 flex-1 flex-col gap-xs">
        @let heading = titleTemplate() ?? title();
        <h3 [id]="titleId" data-slot="alert-title" class="font-medium">@if (isTemplate(heading)) {<ng-container [ngTemplateOutlet]="heading" />} @else {{{ heading }}}</h3>
        <ng-content select="ng-template" />
        <div *wwIfContent data-slot="alert-body" class="text-sm"><ng-content><ng-container wwNoContent /></ng-content></div>
        @if (action(); as action) {<div data-slot="alert-actions" class="py-xs"><ng-container [ngTemplateOutlet]="action" /></div>}
      </div>
      @if (dismissible()) {
        <button data-slot="alert-close" type="button" [attr.aria-label]="dismissLabel()" [class]="closeClasses" (click)="dismiss.emit()">
          <svg [wwIcon]="IconX" size="16" aria-hidden="true"></svg>
        </button>
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Alert extends Part {
  readonly variant = input<AlertVariant>("info")
  /** The heading. An <ng-template #title> takes richer content. */
  readonly title = input<Content>()
  /** Leaves out the status icon. An `<ng-template #icon>` replaces it instead. */
  readonly hideIcon = input(false, { transform: booleanAttribute })
  /** Shows a close button that sends `(dismiss)`. Give it a dismissLabel. */
  readonly dismissible = input(false, { transform: booleanAttribute })
  /** The close button's name, such as "Dismiss". */
  readonly dismissLabel = input<string>()
  readonly dismiss = output<void>()
  readonly ariaLabel = input<string | null>(null, { alias: "aria-label" })
  readonly ariaLabelledby = input<string | null>(null, { alias: "aria-labelledby" })
  /** The heading. An <ng-template #title> takes richer content. */
  readonly titleTemplate = contentChild("title", { read: TemplateRef, descendants: false })
  /** Replaces the status icon. */
  readonly icon = contentChild("icon", { read: TemplateRef, descendants: false })
  /** Actions under the body, such as a Button. */
  readonly action = contentChild("action", { read: TemplateRef, descendants: false })

  protected readonly titleId = useId("alert-title")
  protected readonly icons = alertIcons
  protected readonly IconX = IconX
  protected readonly isTemplate = isTemplate
  protected readonly classes = computed(() => cn(alertClassName, alertColors[this.variant()], this.class()))
  protected readonly iconClasses = computed(() => cn(alertIconClassName, alertIconColors[this.variant()]))
  protected readonly closeClasses = alertCloseClassName
}
