import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, Directive, ElementRef, Renderer2, afterRenderEffect, booleanAttribute, computed, effect, inject, input, signal, untracked, viewChild, type Signal } from "@angular/core"
import IconAlertCircle from "@tabler/icons-angular/icons/IconAlertCircle"
import { cva } from "class-variance-authority"

import { FIELD_CONTROL, type FieldControlState } from "@/registry/werewolf/angular/lib/form"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Part, Rest, StyledPart } from "@/registry/werewolf/angular/lib/part"
import { Reveal } from "@/registry/werewolf/angular/lib/reveal"
import { FIELD_LABEL } from "@/registry/werewolf/angular/ui/label"
import { cn } from "@/registry/werewolf/lib/utils"

// A <ww-…> control draws the element that the grid places inside a tag of its own, which has display: contents.
// Token bindings mirror components/field.spec.json. One form field: label, control, description and error. Field
// owns the ids, so the label points at the control and the control points at its description and error, and it
// passes required, disabled and invalid down once.
export const fieldCva = cva("min-w-0", {
  variants: {
    orientation: {
      // Label to field and field to helper text are one unit: gap-xs (DESIGN.md 15, rule 6).
      vertical: "flex flex-col gap-xs",
      // The label takes the first third and sits level with the control; the control, description and error share
      // the other two thirds, one per row.
      horizontal: [
        "grid grid-cols-3 items-center gap-x-md gap-y-xs",
        "[&>:not([data-slot=field-label])]:col-span-2 [&>:not([data-slot=field-label])]:col-start-2",
        // A control such as <ww-input> draws what the grid places inside its own tag, which has display: contents.
        "[&>[style*=contents]>:not([data-slot=field-label])]:col-span-2 [&>[style*=contents]>:not([data-slot=field-label])]:col-start-2",
        "[&>*>[style*=contents]>*]:col-span-2 [&>*>[style*=contents]>*]:col-start-2",
      ].join(" "),
    },
  },
  defaultVariants: {
    orientation: "vertical",
  },
})

export const fieldVariants = (...args: Parameters<typeof fieldCva>) => cn(fieldCva(...args))

// The alert icon keeps the error from reading by color alone.
export const fieldDescriptionClassName = "font-sans text-xs text-text-secondary"

export const fieldErrorClassName = "flex items-start gap-xs font-sans text-xs text-text-danger"

// The error opens its own space, so the fields below move with it.
export const fieldErrorRevealClassName = "-mt-xs *:pt-xs"

export const fieldErrorIconClassName = "flex h-lh shrink-0 items-center"

/**
 * One form field. It links the label, the messages and the control, and passes required, disabled and invalid down once:
 * `<div wwField><ww-label wwFieldLabel>Email</ww-label><ww-input wwFieldControl type="email" /><ww-field-description>…</ww-field-description></div>`.
 */
@Directive({
  selector: "[wwField]",
  host: {
    "data-slot": "field",
    // The id and the name go to the control.
    "[attr.id]": "null",
    "[attr.name]": "null",
    "[attr.data-orientation]": "orientation()",
    "[attr.data-disabled]": "disabled() ? '' : null",
    "[attr.data-invalid]": "isInvalid() ? '' : null",
  },
})
export class Field extends StyledPart {
  readonly orientation = input<"vertical" | "horizontal">("vertical")
  /** Id of the control. Generated when left out. */
  readonly idInput = input<string>(undefined, { alias: "id" })
  /** Form name of the control. */
  readonly name = input<string>()
  /** Marks the label and sets required on the control. */
  readonly required = input(false, { transform: booleanAttribute })
  /** Dims the label and disables the control. */
  readonly disabled = input(false, { transform: booleanAttribute })
  /** The control is wrong. A FieldError with text says so by itself. */
  readonly invalid = input(false, { transform: booleanAttribute })

  private readonly controlId = useId("field-control")
  readonly id = computed(() => this.idInput() ?? this.controlId)
  readonly descriptionId = useId("field-description")
  readonly errorId = useId("field-error")
  // How many descriptions and errors show text now.
  private readonly counts = { description: signal(0), error: signal(0) }
  readonly isInvalid = computed(() => this.invalid() || this.counts.error() > 0)
  readonly describedBy = computed(() => [this.counts.description() > 0 && this.descriptionId, this.counts.error() > 0 && this.errorId].filter(Boolean).join(" ") || null)
  protected readonly base = () => fieldVariants({ orientation: this.orientation() })
  /** False during the first render: an error that is already there shows at once. */
  opened = false

  constructor() {
    super()
    afterRenderEffect(() => {
      this.opened = true
    })
  }

  /** A description or an error counts itself while it has text. */
  count(part: "description" | "error", shown: Signal<boolean>) {
    const count = this.counts[part]
    effect((onCleanup) => {
      if (!shown()) return
      untracked(() => count.update((n) => n + 1))
      onCleanup(() => count.update((n) => n - 1))
    })
  }
}

/** On the Label of a Field: `<ww-label wwFieldLabel>Email</ww-label>`. It points at the control and says whether it is required. */
@Directive({ selector: "ww-label[wwFieldLabel]", host: { "data-slot": "field-label" }, providers: [{ provide: FIELD_LABEL, useExisting: Field }] })
export class FieldLabel {}

/**
 * On the one control of a Field: a `<ww-input>`, a `<button wwSelectTrigger>`, a native `<input>`. It gets the field's id,
 * name, state and messages. What you set on the control itself wins.
 */
@Directive({ selector: "[wwFieldControl]", providers: [{ provide: FIELD_CONTROL, useExisting: FieldControl }] })
export class FieldControl implements FieldControlState {
  private readonly field = inject(Field)
  readonly id = this.field.id
  readonly name = this.field.name
  readonly required = this.field.required
  readonly disabled = this.field.disabled
  readonly invalid = this.field.isInvalid
  readonly describedBy = this.field.describedBy
  private claimed = false

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
    const renderer = inject(Renderer2)
    const own = new Set(Array.from(element.attributes, (attribute) => attribute.name))
    effect(() => {
      if (this.claimed) return
      const attributes: Record<string, string | null | undefined> = {
        id: this.id(),
        name: this.name(),
        required: this.required() ? "" : null,
        disabled: this.disabled() ? "" : null,
        "aria-invalid": this.invalid() ? "true" : null,
        "aria-describedby": this.describedBy(),
      }
      for (const [name, value] of Object.entries(attributes)) {
        if (own.has(name)) continue
        if (value == null) renderer.removeAttribute(element, name)
        else renderer.setAttribute(element, name, value)
      }
    })
  }

  claim() {
    this.claimed = true
  }
}

/** Whether a message has text, read from the element that holds it. True at first, so the server draws the message. */
@Directive()
abstract class FieldText extends Part {
  protected readonly field = inject(Field)
  protected readonly shown = signal(true)
  private readonly holder = viewChild<ElementRef<HTMLElement>>("holder")

  constructor() {
    super()
    afterRenderEffect((onCleanup) => {
      const element = this.holder()?.nativeElement
      if (!element) return
      const update = () => this.shown.set((element.textContent ?? "").trim() !== "")
      update()
      const observer = new MutationObserver(update)
      observer.observe(element, { characterData: true, childList: true, subtree: true })
      onCleanup(() => observer.disconnect())
    })
  }
}

/** Help under the control. With no text it draws nothing, and comes back as soon as it has some. */
@Component({
  selector: "ww-field-description",
  imports: [NgTemplateOutlet, Rest],
  template: `
    <ng-template #content><ng-content /></ng-template>
    @if (shown()) {
      <p #holder data-slot="field-description" [id]="field.descriptionId" [class]="classes()" [wwRest]="rest"><ng-container [ngTemplateOutlet]="content" /></p>
    } @else {
      <span #holder hidden><ng-container [ngTemplateOutlet]="content" /></span>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldDescription extends FieldText {
  protected readonly classes = computed(() => cn(fieldDescriptionClassName, this.class()))

  constructor() {
    super()
    this.field.count("description", this.shown)
  }
}

/** What is wrong and how to fix it. With text it marks the control invalid; without any it draws nothing. */
@Component({
  selector: "ww-field-error",
  imports: [Icon, NgTemplateOutlet, Rest, Reveal],
  template: `
    <ng-template #content><ng-content /></ng-template>
    <ww-reveal [open]="shown()" [arrives]="arrives" [class]="revealClasses">
      <p data-slot="field-error" [id]="field.errorId" [class]="classes()" [wwRest]="rest">
        <span data-slot="field-error-icon" aria-hidden="true" [class]="iconClasses"><svg [wwIcon]="IconAlertCircle" size="12"></svg></span>
        @if (shown()) {<span #holder><ng-container [ngTemplateOutlet]="content" /></span>}
      </p>
    </ww-reveal>
    @if (!shown()) {<span #holder hidden><ng-container [ngTemplateOutlet]="content" /></span>}
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldError extends FieldText {
  protected readonly classes = computed(() => cn(fieldErrorClassName, this.class()))
  protected readonly revealClasses = fieldErrorRevealClassName
  protected readonly iconClasses = fieldErrorIconClassName
  protected readonly IconAlertCircle = IconAlertCircle
  // An error that is there at the first render shows at once; one that comes later opens its space.
  protected readonly arrives = this.field.opened

  constructor() {
    super()
    this.field.count("error", this.shown)
  }
}
