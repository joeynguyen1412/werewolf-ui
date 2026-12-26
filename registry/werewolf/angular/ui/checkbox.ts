import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, ElementRef, TemplateRef, computed, contentChild, input, model, viewChild } from "@angular/core"
import IconCheck from "@tabler/icons-angular/icons/IconCheck"
import IconMinus from "@tabler/icons-angular/icons/IconMinus"

import { toggleControl, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import type { Content } from "@/registry/werewolf/angular/lib/content"
import { FormPart, useAnnounce, useFormReset } from "@/registry/werewolf/angular/lib/form"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Rest } from "@/registry/werewolf/angular/lib/part"
import { useInitial, usePresence } from "@/registry/werewolf/angular/lib/presence"
import { LabelRow } from "@/registry/werewolf/angular/ui/label"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/checkbox.spec.json. A 16px box: raised with a light edge and low shadow when off, the
// accent with an on-accent check when on, a minus when partly on. Overlays layer on the fill, and a checked box takes
// the accent's own pair, so its states are joined with aria-checked (aria-checked:hover:) and outrank the plain ones.
export const checkboxClassName = [
  // A 20px box in a 24px frame (m-2xs), so it lines up with the 24px RadioGroup ring.
  "relative inline-flex size-5 m-2xs shrink-0 items-center justify-center",
  "rounded-inner border border-border-control bg-background-sunken shadow-inset",
  // Hit area: a transparent ::before, never smaller than size-target-min (24px on mouse, 44px on touch).
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  // transition-control, not transition-colors: it fades the hover and pressed overlays, never the focus ring.
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden focus-visible:focus-ring",
  "hover:border-border-strong hover:overlay-hover active:overlay-pressed",
  "aria-invalid:border-border-danger",
  // On and partly on: the accent fill reaches the edge with a subtle ambient glow.
  "aria-checked:border-transparent aria-checked:bg-accent aria-checked:inset-shadow-none aria-checked:glow-accent aria-checked:hover:overlay-hover-on-accent aria-checked:active:overlay-pressed-on-accent",
  "aria-[checked=mixed]:border-transparent aria-[checked=mixed]:bg-accent aria-[checked=mixed]:inset-shadow-none aria-[checked=mixed]:glow-accent aria-[checked=mixed]:hover:overlay-hover-on-accent aria-[checked=mixed]:active:overlay-pressed-on-accent",
  "[&_svg]:pointer-events-none [&_svg]:text-icon-on-accent",
  "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:shadow-none disabled:inset-shadow-none disabled:[&_svg]:text-icon-disabled",
  "aria-checked:disabled:bg-background-disabled aria-checked:disabled:shadow-none aria-[checked=mixed]:disabled:bg-background-disabled aria-[checked=mixed]:disabled:shadow-none",
].join(" ")

// The mark moves with the fill, so checking reads as one change: half size to full on, a fade off.
export const checkboxIndicatorClassName = [
  "flex items-center justify-center",
  "transition-[opacity,scale] duration-fast ease-standard not-data-initial:starting:opacity-0 motion-safe:not-data-initial:starting:scale-50",
  "data-[state=unchecked]:animate-exit-fade",
].join(" ")

export type CheckboxChecked = boolean | "indeterminate"

/** `<ww-checkbox label="Remember me" [(checked)]="remember" />` */
@Component({
  selector: "ww-checkbox",
  imports: [Icon, LabelRow, NgTemplateOutlet, Rest],
  template: `
    <ng-template #box>
      <button
        #button
        type="button"
        role="checkbox"
        data-slot="checkbox"
        [attr.id]="controlId()"
        [attr.aria-checked]="indeterminate() ? 'mixed' : checked()"
        [attr.aria-required]="required()"
        [attr.data-state]="state()"
        [attr.data-disabled]="disabled() ? '' : null"
        [disabled]="disabled()"
        [value]="value()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledby()"
        [attr.aria-describedby]="describedBy()"
        [attr.aria-invalid]="showInvalid()"
        [class]="boxClasses()"
        [wwRest]="rest"
        (click)="toggle($event)"
        (keydown.enter)="$event.preventDefault()"
        (blur)="leave()"
      >
        @if (mounted()) {
          <span
            #indicator
            [attr.data-state]="state()"
            [attr.data-disabled]="disabled() ? '' : null"
            data-slot="checkbox-indicator"
            [attr.data-initial]="initial() || null"
            [class]="indicatorClasses"
            style="pointer-events: none"
          >
            <!-- The indicator shows on and partly on; the box's data-state picks the glyph. Icons as in a 16px control. -->
            <svg [wwIcon]="IconCheck" size="16" class="in-data-[state=indeterminate]:hidden"></svg>
            <svg [wwIcon]="IconMinus" size="16" class="hidden in-data-[state=indeterminate]:block"></svg>
          </span>
        }
      </button>
      <!-- Takes part in a form like a native checkbox: the button is what people press. -->
      <input
        #native
        type="checkbox"
        aria-hidden="true"
        tabindex="-1"
        style="position: absolute; pointer-events: none; opacity: 0; margin: 0; transform: translateX(-100%)"
        [attr.name]="name()"
        [value]="value()"
        [checked]="checked() && !indeterminate()"
        [required]="required()"
        [disabled]="disabled()"
      />
    </ng-template>
    @if (text(); as text) {
      <ww-label-row [for]="controlId()!" [label]="text" [description]="detail()" [descriptionId]="descriptionId" [required]="required()" [requiredText]="requiredText()" [disabled]="disabled()" [class]="class()">
        <ng-container [ngTemplateOutlet]="box" />
      </ww-label-row>
    } @else {
      <ng-container [ngTemplateOutlet]="box" />
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Checkbox extends FormPart {
  /** On or off: bind it with [(checked)]. */
  readonly checked = model(false)
  /** Partly on, for a box that stands for several: bind it with [(indeterminate)]. A press turns it on. */
  readonly indeterminate = model(false)
  /** What a form sends when it is on. */
  readonly value = input("on")
  /** The visible name, after the control. A press on it toggles the control. An <ng-template #label> takes richer content. */
  readonly label = input<Content>()
  /** A second line under the label, linked to the control with aria-describedby. Only with a label. */
  readonly description = input<Content>()
  /** The Required note shown with required, for a page in another language. Default "Required". */
  readonly requiredText = input("Required")
  /** The visible name, after the control. A press on it toggles the control. An <ng-template #label> takes richer content. */
  readonly labelTemplate = contentChild("label", { read: TemplateRef, descendants: false })
  /** A second line under the label, linked to the control with aria-describedby. Only with a label. */
  readonly descriptionTemplate = contentChild("description", { read: TemplateRef, descendants: false })

  private readonly buttonRef = viewChild<ElementRef<HTMLButtonElement>>("button")
  private readonly nativeRef = viewChild<ElementRef<HTMLInputElement>>("native")
  private readonly indicatorRef = viewChild<ElementRef<HTMLElement>>("indicator")
  private readonly uid = useId("checkbox")
  protected readonly descriptionId = useId("checkbox-description")
  protected readonly text = computed(() => this.labelTemplate() ?? this.label())
  protected readonly detail = computed(() => this.descriptionTemplate() ?? this.description())
  protected readonly controlId = computed(() => this.id() ?? (this.text() ? this.uid : undefined))
  protected readonly describedBy = computed(() => [this.ariaDescribedby(), this.text() && this.detail() ? this.descriptionId : null].filter(Boolean).join(" ") || null)
  private readonly on = computed(() => this.checked() || this.indeterminate())
  protected readonly state = computed(() => (this.indeterminate() ? "indeterminate" : this.checked() ? "checked" : "unchecked"))
  protected readonly initial = useInitial(this.on)
  protected readonly mounted = usePresence(this.on, () => this.indicatorRef()?.nativeElement)
  protected readonly boxClasses = computed(() => cn(checkboxClassName, !this.text() && this.class()))
  protected readonly indicatorClasses = checkboxIndicatorClassName
  protected readonly IconCheck = IconCheck
  protected readonly IconMinus = IconMinus
  private readonly announce = useAnnounce(() => this.nativeRef()?.nativeElement)

  constructor() {
    super()
    const element = () => this.buttonRef()?.nativeElement
    useAgentControl(() => toggleControl(() => element() ?? null, { kind: "checkbox" }))
    useFormReset(() => this.nativeRef()?.nativeElement, this.state, (initial) => {
      this.checked.set(initial === "checked")
      this.indeterminate.set(initial === "indeterminate")
    })
  }

  focus(options?: FocusOptions) {
    this.buttonRef()?.nativeElement.focus(options)
  }

  protected toggle(event: Event) {
    if (event.defaultPrevented) return
    this.checked.set(this.indeterminate() || !this.checked())
    this.indeterminate.set(false)
    this.announce()
  }
}
