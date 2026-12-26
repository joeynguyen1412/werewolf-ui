import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, ElementRef, TemplateRef, computed, contentChild, input, model, viewChild } from "@angular/core"
import { cva, type VariantProps } from "class-variance-authority"

import { toggleControl, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import type { Content } from "@/registry/werewolf/angular/lib/content"
import { FormPart, useAnnounce, useFormReset } from "@/registry/werewolf/angular/lib/form"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Rest } from "@/registry/werewolf/angular/lib/part"
import { LabelRow } from "@/registry/werewolf/angular/ui/label"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/switch.spec.json. A track with a thumb that slides to the end when on. Off: the
// soft gray fill inside a light border-strong edge that steps up to border-control on hover, like Checkbox; on: the accent. The track is recessed (shadow-inset)
// and the thumb is a raised knob (a low shadow) in both states. Disabled flattens the thumb to the track's icon-disabled color.
export const switchCva = cva(
  [
    "relative inline-flex shrink-0 items-center",
    "rounded-full border border-transparent bg-background-track shadow-inset",
    // Hit area: a transparent ::before, never shorter than size-target-min (24px on mouse, 44px on touch).
    "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
    // transition-control, not transition-colors: it fades the hover and pressed overlays, never the focus ring.
    "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
    "outline-hidden focus-visible:focus-ring",
    "hover:overlay-hover active:overlay-pressed",
    "aria-invalid:border-border-danger",
    "aria-checked:border-transparent aria-checked:hover:border-transparent aria-checked:surface-heat-track aria-checked:inset-shadow-none aria-checked:glow-accent aria-checked:hover:overlay-hover-on-accent aria-checked:active:overlay-pressed-on-accent",
    "aria-checked:aria-invalid:border-border-danger",
    "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:bg-none disabled:shadow-none disabled:text-icon-disabled",
    "aria-checked:disabled:bg-background-disabled aria-checked:disabled:bg-none aria-checked:disabled:shadow-none",
  ],
  {
    variants: {
      // Sizes come from the element scale, so they follow touch like Button: the track is as wide as size-element-*
      // and as tall as half of it plus the two borders, so the inside of the track is 2:1. On mouse: md 32 by 18,
      // lg 36 by 20 and xl 44 by 24; on touch md is 36 by 20, lg 44 by 24 and xl 48 by 26. lg is the default.
      size: {
        md: "w-element-md h-[calc(var(--size-element-md)/2+2*var(--border-width))]",
        lg: "w-element-lg h-[calc(var(--size-element-lg)/2+2*var(--border-width))]",
        xl: "w-element-xl h-[calc(var(--size-element-xl)/2+2*var(--border-width))]",
      },
    },
    defaultVariants: {
      size: "lg",
    },
  }
)

export const switchVariants = (...args: Parameters<typeof switchCva>) => cn(switchCva(...args))

// The thumb keeps half of spacing-xs (2px) from the inside edge all round: it is the inside height minus spacing-xs,
// starts half of spacing-xs in, and travels the track's width minus its height when on. Slides on transform only, and
// not at all under prefers-reduced-motion. In a right-to-left page it starts at the right and travels left.
export const switchThumbCva = cva(
  [
    "pointer-events-none block rounded-full bg-current text-text-tertiary shadow-low data-[state=checked]:bg-background-knob data-[state=checked]:shadow-med data-disabled:bg-current data-disabled:text-icon-disabled data-disabled:shadow-none motion-safe:transition-[transform,background-color] motion-safe:duration-tactile motion-safe:ease-tactile",
    "translate-x-[calc(var(--spacing-xs)/2)] rtl:-translate-x-[calc(var(--spacing-xs)/2)]",
  ],
  {
    variants: {
      size: {
        md: [
          "size-[calc(var(--size-element-md)/2-var(--spacing-xs))]",
          "data-[state=checked]:translate-x-[calc(var(--size-element-md)/2-2*var(--border-width)+var(--spacing-xs)/2)]",
          "rtl:data-[state=checked]:-translate-x-[calc(var(--size-element-md)/2-2*var(--border-width)+var(--spacing-xs)/2)]",
        ],
        lg: [
          "size-[calc(var(--size-element-lg)/2-var(--spacing-xs))]",
          "data-[state=checked]:translate-x-[calc(var(--size-element-lg)/2-2*var(--border-width)+var(--spacing-xs)/2)]",
          "rtl:data-[state=checked]:-translate-x-[calc(var(--size-element-lg)/2-2*var(--border-width)+var(--spacing-xs)/2)]",
        ],
        xl: [
          "size-[calc(var(--size-element-xl)/2-var(--spacing-xs))]",
          "data-[state=checked]:translate-x-[calc(var(--size-element-xl)/2-2*var(--border-width)+var(--spacing-xs)/2)]",
          "rtl:data-[state=checked]:-translate-x-[calc(var(--size-element-xl)/2-2*var(--border-width)+var(--spacing-xs)/2)]",
        ],
      },
    },
    defaultVariants: {
      size: "lg",
    },
  }
)

export const switchThumbVariants = (...args: Parameters<typeof switchThumbCva>) => cn(switchThumbCva(...args))

/** `<ww-switch label="Email me" [(checked)]="emails" />` */
@Component({
  selector: "ww-switch",
  imports: [LabelRow, NgTemplateOutlet, Rest],
  template: `
    <ng-template #track>
      <button
        #button
        type="button"
        role="switch"
        data-slot="switch"
        [attr.id]="controlId()"
        [attr.aria-checked]="checked()"
        [attr.aria-required]="required() || null"
        [attr.data-state]="state()"
        [attr.data-disabled]="disabled() ? '' : null"
        [disabled]="disabled()"
        [value]="value()"
        [attr.data-size]="size()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledby()"
        [attr.aria-describedby]="describedBy()"
        [attr.aria-invalid]="showInvalid()"
        [class]="trackClasses()"
        [wwRest]="rest"
        (click)="toggle($event)"
        (blur)="leave()"
      >
        <span [attr.data-state]="state()" [attr.data-disabled]="disabled() ? '' : null" data-slot="switch-thumb" [class]="thumbClasses()"></span>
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
        [checked]="checked()"
        [required]="required()"
        [disabled]="disabled()"
      />
    </ng-template>
    @if (text(); as text) {
      <ww-label-row
        [for]="controlId()!"
        [label]="text"
        [description]="detail()"
        [descriptionId]="descriptionId"
        [required]="required()"
        [requiredText]="requiredText()"
        [disabled]="disabled()"
        [size]="size() === 'md' ? 'md' : 'lg'"
        [class]="class()"
      >
        <ng-container [ngTemplateOutlet]="track" />
      </ww-label-row>
    } @else {
      <ng-container [ngTemplateOutlet]="track" />
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Switch extends FormPart {
  /** On or off: bind it with [(checked)]. */
  readonly checked = model(false)
  readonly size = input<NonNullable<VariantProps<typeof switchCva>["size"]>>("lg")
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
  private readonly uid = useId("switch")
  protected readonly descriptionId = useId("switch-description")
  protected readonly text = computed(() => this.labelTemplate() ?? this.label())
  protected readonly detail = computed(() => this.descriptionTemplate() ?? this.description())
  protected readonly controlId = computed(() => this.id() ?? (this.text() ? this.uid : undefined))
  protected readonly describedBy = computed(() => [this.ariaDescribedby(), this.text() && this.detail() ? this.descriptionId : null].filter(Boolean).join(" ") || null)
  protected readonly state = computed(() => (this.checked() ? "checked" : "unchecked"))
  protected readonly trackClasses = computed(() => cn(switchVariants({ size: this.size() }), !this.text() && this.class()))
  protected readonly thumbClasses = computed(() => switchThumbVariants({ size: this.size() }))
  private readonly announce = useAnnounce(() => this.nativeRef()?.nativeElement)

  constructor() {
    super()
    const element = () => this.buttonRef()?.nativeElement
    useAgentControl(() => toggleControl(() => element() ?? null, { kind: "switch" }))
    useFormReset(() => this.nativeRef()?.nativeElement, this.checked, (initial) => this.checked.set(initial))
  }

  focus(options?: FocusOptions) {
    this.buttonRef()?.nativeElement.focus(options)
  }

  protected toggle(event: Event) {
    if (event.defaultPrevented) return
    this.checked.update((on) => !on)
    this.announce()
  }
}
