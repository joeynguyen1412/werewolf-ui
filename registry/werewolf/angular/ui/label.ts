import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, InjectionToken, TemplateRef, booleanAttribute, computed, contentChild, inject, input } from "@angular/core"
import IconInfoCircle from "@tabler/icons-angular/icons/IconInfoCircle"

import { isTemplate, type Content } from "@/registry/werewolf/angular/lib/content"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { Part, Rest, type ClassValue } from "@/registry/werewolf/angular/lib/part"
import { Tooltip } from "@/registry/werewolf/angular/ui/tooltip"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/label.spec.json. The visible name of a form control: 14px medium secondary text
// (labels are font-medium), so the value in the control stays louder. A label has no :disabled, so disabled is a prop that sets data-disabled.
export const labelClassName = [
  "inline-flex items-baseline gap-xs",
  "font-sans text-sm font-medium text-text-secondary",
  "data-disabled:text-text-disabled",
].join(" ")

// The text beside a checkbox, switch or radio is the value, so it stays primary.
export const choiceLabelColorClassName = "text-text-primary"

export const choiceLabelClassName = cn(labelClassName, choiceLabelColorClassName)

// Required and Optional are quiet notes at the end of the label row, set apart by place and size, not by color.
// ms-auto pushes the note to the far edge when the label spans its field (a vertical Field stretches it).
export const labelNoteClassName = "ms-auto font-regular text-xs text-text-tertiary in-data-disabled:text-text-disabled"

export const labelOptionalClassName = labelNoteClassName

export const labelMarkerClassName = labelNoteClassName

// A decorative 16px icon before the text, level with the first line. self-center: the row is items-baseline, and a
// baseline-aligned box with no text would drop the icon to the text bottom.
export const labelIconClassName = "flex h-lh shrink-0 self-center items-center [&_svg]:text-icon-secondary [&_svg:not([class*='size-'])]:size-icon-md"

// With a tooltip, the label and its info button sit side by side. The button stays outside the <label>, or its name
// would become part of the control's name ("Email More about Email").
export const labelGroupClassName = "inline-flex items-center gap-xs"

// A 20px circle around the 16px info icon, with the neutral hover and pressed overlays and a size-target-min hit area,
// like Token's remove button. Not transition-colors: it would fade the focus ring in from the text color.
export const labelInfoClassName = [
  "relative inline-flex h-icon-lg w-icon-lg shrink-0 items-center justify-center rounded-full text-icon-secondary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
].join(" ")

// A checkbox, radio or switch with its label after it and an optional description under the label. The row is
// text-sm, so the control's slot (h-lh) is one label line tall and the control sits level with the first line however
// the label wraps.
export const labelRowClassName = "flex items-start gap-sm text-sm"

export const labelRowControlClassName = "flex h-lh shrink-0 items-center"

export const labelRowTextClassName = "flex min-w-0 flex-col gap-xs"

export const labelDescriptionClassName = "font-sans text-sm text-text-secondary"

// A control with a size prop (Switch) steps its label and description one font size per size step: xs at sm, the
// default sm at md, md at lg (Switch passes lg for xl too). The row takes the same size, so its h-lh slot stays one label line
// tall. md adds nothing, so a row without a size (Checkbox, RadioGroup) renders exactly as before.
export const labelRowSizeClassName = {
  sm: "text-xs",
  md: "",
  lg: "text-sm",
} as const

/** What a Field tells the label in it that has `wwFieldLabel`. */
export type FieldLabelState = { readonly id: () => string; readonly required: () => boolean; readonly disabled: () => boolean }
export const FIELD_LABEL = new InjectionToken<FieldLabelState>("werewolf-field-label")

/** `<ww-label for="email" required>Email</ww-label>` */
@Component({
  selector: "ww-label",
  imports: [Icon, NgTemplateOutlet, Rest, Tooltip],
  template: `
    <ng-template #text>
      @if (leadingIcon(); as icon) {<span data-slot="label-icon" aria-hidden="true" [class]="iconClasses"><ng-container [ngTemplateOutlet]="icon" /></span>}
      <ng-content />
      <!-- Hidden from screen readers: the control's required attribute says it once, in their words. -->
      @if (required()) {<span data-slot="label-marker" aria-hidden="true" [class]="markerClasses">{{ requiredText() }}</span>}
      @if (optional()) {<span data-slot="label-optional" [class]="optionalClasses">{{ optionalText() }}</span>}
    </ng-template>
    @let hint = tooltipTemplate() ?? tooltip();
    @if (!hint) {
      <label data-slot="label" [attr.data-disabled]="disabled() ? '' : null" [attr.for]="for()" [class]="classes()" [wwRest]="rest"><ng-container [ngTemplateOutlet]="text" /></label>
    } @else {
      <!-- The info button stays outside the <label>, or its name would become part of the control's name. A data-slot
           passed in (FieldLabel's) goes on the outer element, so a Field lays out the label and its button as one part. -->
      <span [attr.data-slot]="slot" [class]="groupClasses()">
        <label data-slot="label-text" [attr.data-disabled]="disabled() ? '' : null" [attr.for]="for()" [class]="labelClasses" [wwRest]="textRest"><ng-container [ngTemplateOutlet]="text" /></label>
        <button type="button" data-slot="label-info" [attr.aria-label]="tooltipLabel()" [class]="infoClasses" [wwTooltip]="hint" tooltipOnPress>
          <svg [wwIcon]="IconInfoCircle" size="16"></svg>
        </button>
      </span>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Label extends Part {
  /** The control the label names. */
  readonly forInput = input<string>(undefined, { alias: "for" })
  /** Matches a disabled control next to it. */
  readonly disabledInput = input(false, { alias: "disabled", transform: booleanAttribute })
  /** Shows a Required note at the end of the row. Also set required on the control: that is what screen readers announce. */
  readonly requiredInput = input(false, { alias: "required", transform: booleanAttribute })
  /** Shows an Optional note at the end of the row, for a form where most fields are required. */
  readonly optionalInput = input(false, { alias: "optional", transform: booleanAttribute })
  /** The required note, for a page in another language. Default "Required". */
  readonly requiredText = input("Required")
  /** The optional note, for a page in another language. Default "Optional". */
  readonly optionalText = input("Optional")
  /** Extra help behind an info button after the label. Keep what the user needs to fill the field in a description. */
  readonly tooltip = input<Content>()
  /** Name of the info button, with the field in it: "About API keys". */
  readonly tooltipLabel = input<string>()
  /** A decorative Tabler icon before the text, size={16}. Hidden from screen readers. */
  readonly leadingIcon = contentChild("leadingIcon", { read: TemplateRef, descendants: false })
  /** Extra help behind an info button after the label. Keep what the user needs to fill the field in a description. */
  readonly tooltipTemplate = contentChild("tooltip", { read: TemplateRef, descendants: false })

  private readonly field = inject(FIELD_LABEL, { self: true, optional: true })
  protected readonly for = computed(() => this.forInput() ?? this.field?.id())
  protected readonly disabled = computed(() => this.disabledInput() || Boolean(this.field?.disabled()))
  protected readonly required = computed(() => this.requiredInput() || Boolean(this.field?.required()))
  // A required field shows no Optional note.
  protected readonly optional = computed(() => this.optionalInput() && !this.field?.required())
  protected readonly slot = this.rest["data-slot"] ?? "label"
  protected readonly textRest = Object.fromEntries(Object.entries(this.rest).filter(([name]) => name !== "data-slot"))
  protected readonly IconInfoCircle = IconInfoCircle
  protected readonly classes = computed(() => cn(labelClassName, this.class()))
  protected readonly groupClasses = computed(() => cn(labelGroupClassName, this.class()))
  protected readonly labelClasses = labelClassName
  protected readonly iconClasses = labelIconClassName
  protected readonly markerClasses = labelMarkerClassName
  protected readonly optionalClasses = labelOptionalClassName
  protected readonly infoClasses = labelInfoClassName
}

/**
 * A control with its label after it and an optional description under the label, for Checkbox, Switch and RadioGroupItem.
 * The description sits outside the <label>, so it describes the control instead of joining its name.
 */
@Component({
  selector: "ww-label-row",
  imports: [Label, NgTemplateOutlet],
  template: `
    <div data-slot="label-row" [class]="classes()">
      <span [class]="controlClasses"><ng-content /></span>
      <div [class]="textClasses">
        @let name = label();
        <ww-label [for]="for()" [required]="required()" [requiredText]="requiredText()" [disabled]="disabled()" [class]="labelClasses()">
          @if (isTemplate(name)) {<ng-container [ngTemplateOutlet]="name" />} @else {{{ name }}}
        </ww-label>
        @if (description(); as text) {
          <p [id]="descriptionId()" data-slot="label-description" [class]="descriptionClasses()">@if (isTemplate(text)) {<ng-container [ngTemplateOutlet]="text" />} @else {{{ text }}}</p>
        }
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class LabelRow {
  /** The control's id. The control must also carry `descriptionId` in aria-describedby. */
  readonly for = input.required<string>()
  readonly label = input<Content>()
  readonly description = input<Content>()
  readonly descriptionId = input.required<string>()
  /** Shows a Required note at the end of the row. Also set required on the control: that is what screen readers announce. */
  readonly required = input(false, { transform: booleanAttribute })
  /** The Required note, for a page in another language. */
  readonly requiredText = input("Required")
  /** Matches a disabled control next to it. */
  readonly disabled = input(false, { transform: booleanAttribute })
  /** The control's size; the label and description text follow it. Default md (14px). */
  readonly size = input<keyof typeof labelRowSizeClassName>("md")
  readonly class = input<ClassValue>()

  protected readonly isTemplate = isTemplate
  protected readonly classes = computed(() => cn(labelRowClassName, labelRowSizeClassName[this.size()], this.class()))
  protected readonly labelClasses = computed(() => cn(choiceLabelColorClassName, labelRowSizeClassName[this.size()] || undefined))
  protected readonly descriptionClasses = computed(() => cn(labelDescriptionClassName, labelRowSizeClassName[this.size()]))
  protected readonly controlClasses = labelRowControlClassName
  protected readonly textClasses = labelRowTextClassName
}
