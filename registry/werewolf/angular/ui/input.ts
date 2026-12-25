import { NgTemplateOutlet } from "@angular/common"
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  InjectionToken,
  TemplateRef,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
  type Signal,
} from "@angular/core"
import IconEye from "@tabler/icons-angular/icons/IconEye"
import IconEyeOff from "@tabler/icons-angular/icons/IconEyeOff"
import IconLoader2 from "@tabler/icons-angular/icons/IconLoader2"
import IconX from "@tabler/icons-angular/icons/IconX"
import { cva, type VariantProps } from "class-variance-authority"

import { fieldControl, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { isTemplate, type Content } from "@/registry/werewolf/angular/lib/content"
import { FormPart, useFormReset } from "@/registry/werewolf/angular/lib/form"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Rest, StyledPart } from "@/registry/werewolf/angular/lib/part"
import { useInitial } from "@/registry/werewolf/angular/lib/presence"
import { cn } from "@/registry/werewolf/lib/utils"
import {
  fieldDisabledClassName,
  fieldFocusClassName,
  fieldHasDisabledClassName,
  fieldHasFocusClassName,
  fieldHoverClassName,
  fieldSurfaceClassName,
} from "@/registry/werewolf/lib/field-surface"

// Token bindings mirror components/input.spec.json. Every color, radius, height, spacing, font and motion value
// is a token class.
export const inputVariants = cva(
  [
    "flex w-full min-w-0",
    // A raised field with a light edge at rest; the edge steps up to border-control on hover and to the focus-ring
    // color on focus, with a soft ring-border halo (DECISIONS 2026-10-20). Invalid keeps border-danger while focused.
    "rounded-element",
    fieldSurfaceClassName,
    "font-sans text-input tracking-body text-text-primary caret-accent-hot",
    // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    "outline-hidden",
    fieldHoverClassName,
    fieldFocusClassName,
    "placeholder:text-text-secondary",
    fieldDisabledClassName,
    "aria-invalid:border-border-danger",
  ],
  {
    variants: {
      size: {
        sm: "h-element-sm px-md",
        md: "h-element-md px-md",
        lg: "h-element-lg px-md",
        xl: "h-element-xl px-lg",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
)

// With an icon, the group is the field box: same fill, border, radius and height as the input alone. The input's
// own states (focus, disabled, invalid) show on the group through :has().
export const inputGroupVariants = cva(
  [
    "flex w-full min-w-0 cursor-text items-center",
    "rounded-element font-sans text-input tracking-body text-text-primary",
    fieldSurfaceClassName,
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    fieldHoverClassName,
    fieldHasFocusClassName,
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary",
    fieldHasDisabledClassName,
    "has-disabled:[&_svg]:text-icon-disabled",
    "has-aria-invalid:border-border-danger",
  ],
  {
    variants: {
      // Icon sizes must match the size prop passed to the icon (DESIGN.md 9.1), because CSS width and
      // height override the icon's own attributes: 16px up to lg, 20px in xl. Gaps follow Button.
      size: {
        sm: "h-element-sm gap-xs px-md [&_svg:not([class*='size-'])]:size-icon-md",
        md: "h-element-md gap-sm px-md [&_svg:not([class*='size-'])]:size-icon-md",
        lg: "h-element-lg gap-sm px-md [&_svg:not([class*='size-'])]:size-icon-md",
        xl: "h-element-xl gap-sm px-lg [&_svg:not([class*='size-'])]:size-icon-lg",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
)

// The input inside a group fills it and draws no box of its own. Text classes stay on the input itself.
export const inputInGroupClassName = [
  "h-full w-full min-w-0 flex-1 bg-transparent p-0",
  "font-sans text-input tracking-body text-text-primary caret-accent-hot",
  "outline-hidden",
  "placeholder:text-text-secondary",
  "disabled:pointer-events-none disabled:text-text-disabled",
].join(" ")

export const inputIconClassName = "flex shrink-0 items-center"

// Fixed text joined to the field (https://, USD, kg): a sunken segment from edge to edge, split from the value by a
// border-border line. The group drops its padding on that side and clips the segment to its corners.
export const inputTextVariants = cva(
  "flex shrink-0 items-center self-stretch bg-background-sunken font-sans text-input whitespace-nowrap text-text-secondary border-border",
  {
    variants: {
      position: {
        leading: "border-e",
        trailing: "border-s",
      },
      size: {
        sm: "px-sm",
        md: "px-sm",
        lg: "px-md",
        xl: "px-lg",
      },
    },
    defaultVariants: {
      position: "leading",
      size: "md",
    },
  }
)

export const inputTextDisabledClassName = "bg-transparent text-text-disabled"

// A small control inside the field box: a clear button, a show-password toggle, a copy button. 24px square at
// most, ghost look, a transparent ::before that grows the hit area to size-target-min (24px mouse, 44px touch).
export const inputGroupButtonClassName = [
  "relative inline-flex h-inline-md min-w-inline-md shrink-0 items-center justify-center gap-2xs rounded-inner px-2xs",
  "bg-transparent font-sans text-sm font-medium text-text-secondary [&_svg]:text-icon-secondary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "hover:overlay-hover hover:text-text-primary hover:[&_svg]:text-icon-primary active:overlay-pressed",
  "outline-hidden focus-visible:focus-ring",
  "disabled:pointer-events-none disabled:text-text-disabled disabled:[&_svg]:text-icon-disabled",
].join(" ")

export const inputSpinnerClassName =
  "inline-flex shrink-0 items-center text-icon-secondary transition-opacity duration-fast ease-standard not-data-initial:starting:opacity-0"

// The clear button keeps its space while the field is empty, so the text never changes width as it fades.
export const inputClearClassName = "inline-flex shrink-0 transition-opacity duration-fast ease-standard inert:opacity-0"

// A real control or a hint (Kbd) inside an InputGroup. Unlike leadingIcon it is not hidden from screen readers.
export const inputGroupAddonClassName = "flex shrink-0 items-center gap-xs"

export type InputSize = NonNullable<VariantProps<typeof inputVariants>["size"]>

export type InputGroupContext = { readonly size: InputSize }

// WebKit paints a bordered box around a number field's arrows on a coarse pointer. Drop that box and keep the arrows.
export const numberSpinClassName = [
  "[&::-webkit-outer-spin-button]:m-0 [&::-webkit-outer-spin-button]:border-0 [&::-webkit-outer-spin-button]:bg-transparent",
  "[&::-webkit-inner-spin-button]:m-0 [&::-webkit-inner-spin-button]:border-0 [&::-webkit-inner-spin-button]:bg-transparent [&::-webkit-inner-spin-button]:opacity-100",
].join(" ")

/**
 * The group is the visible field, so a press anywhere on it (an icon, the padding) focuses the input, as a press on
 * the input would. preventDefault keeps focus from landing on the body first. Real controls inside are left alone.
 */
export function focusInput(event: PointerEvent) {
  const group = event.currentTarget as HTMLElement
  const input = group.querySelector("input")
  const target = event.target as HTMLElement
  if (!input || input.disabled || target === input || target.closest("button, a, select, textarea")) return
  event.preventDefault()
  input.focus()
}

/** Inside an InputGroup, Input draws no box of its own: the group is the field. */
export const INPUT_GROUP = new InjectionToken<{ readonly size: Signal<InputSize> }>("werewolf-input-group")

/** `<ww-input type="email" placeholder="you@example.com" [(value)]="email" />` */
@Component({
  selector: "ww-input",
  imports: [Icon, NgTemplateOutlet, Rest],
  template: `
    <ng-template #field>
      <input
        #input
        data-slot="input"
        [attr.data-size]="fieldSize()"
        [attr.type]="passwordShown() ? 'text' : type()"
        [attr.id]="id()"
        [attr.name]="name()"
        [attr.placeholder]="placeholder()"
        [attr.autocomplete]="autocomplete()"
        [attr.min]="min()"
        [attr.max]="max()"
        [attr.step]="step()"
        [attr.maxlength]="maxlength()"
        [value]="type() === 'file' ? '' : text()"
        [disabled]="disabled()"
        [readOnly]="readonly()"
        [required]="required()"
        [attr.aria-invalid]="showInvalid()"
        [attr.aria-busy]="loading() || null"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledby()"
        [attr.aria-describedby]="describedBy()"
        [class]="inputClasses()"
        [wwRest]="rest"
        (input)="typed($event)"
        (keydown)="keydown($event)"
        (blur)="leave()"
      />
    </ng-template>
    <ng-template #parts>
      @let start = leadingTextTemplate() ?? leadingText();
      @let end = trailingTextTemplate() ?? trailingText();
      @if (start) {
        <span [id]="leadingTextId" data-slot="input-text" data-position="leading" [class]="textClasses('leading')">@if (isTemplate(start)) {<ng-container [ngTemplateOutlet]="start" />} @else {{{ start }}}</span>
      }
      @if (leadingIcon(); as icon) {<span data-slot="input-icon" data-position="leading" aria-hidden="true" [class]="iconClasses"><ng-container [ngTemplateOutlet]="icon" /></span>}
      <ng-container [ngTemplateOutlet]="field" />
      <!-- The Spinner arc inline (16px, secondary icon color), so Input adds no registry dependency. -->
      @if (loading()) {
        <span role="status" data-slot="input-spinner" [attr.data-initial]="loadingInitially() || null" [class]="spinnerClasses">
          <svg [wwIcon]="IconLoader2" size="16" aria-hidden="true" class="motion-safe:animate-spin"></svg>
          <span class="sr-only">{{ loadingLabel() }}</span>
        </span>
      }
      @if (clearable() && !disabled() && !readonly()) {
        <span data-slot="input-clear-slot" [attr.inert]="text() ? null : ''" [class]="clearClasses">
          <button type="button" data-slot="input-clear" [attr.aria-label]="clearLabel()" [class]="buttonClasses" (click)="empty()">
            <svg [wwIcon]="IconX" [size]="iconSize()" aria-hidden="true"></svg>
          </button>
        </span>
      }
      @if (hasToggle()) {
        <button
          type="button"
          data-slot="input-password-toggle"
          [attr.aria-label]="showPasswordLabel()"
          [attr.aria-pressed]="passwordShown()"
          [disabled]="disabled()"
          [class]="buttonClasses"
          (click)="revealed.set(!revealed())"
        >
          <!-- Both eyes stay mounted in one cell and cross-fade, so the mark changes in place (DESIGN.md 11). -->
          <span aria-hidden="true" class="grid *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard">
            <svg [wwIcon]="IconEye" [size]="iconSize()" [class.opacity-0]="passwordShown()"></svg>
            <svg [wwIcon]="IconEyeOff" [size]="iconSize()" [class.opacity-0]="!passwordShown()"></svg>
          </span>
        </button>
      }
      @if (trailingIcon(); as icon) {<span data-slot="input-icon" data-position="trailing" aria-hidden="true" [class]="iconClasses"><ng-container [ngTemplateOutlet]="icon" /></span>}
      @if (end) {
        <span [id]="trailingTextId" data-slot="input-text" data-position="trailing" [class]="textClasses('trailing')">@if (isTemplate(end)) {<ng-container [ngTemplateOutlet]="end" />} @else {{{ end }}}</span>
      }
    </ng-template>
    @if (bare()) {
      <ng-container [ngTemplateOutlet]="field" />
    } @else if (group) {
      <!-- Inside an InputGroup the group draws the box, so the parts render as they are. -->
      <ng-container [ngTemplateOutlet]="parts" />
    } @else {
      <div data-slot="input-group" [attr.data-size]="fieldSize()" [class]="groupClasses()" (pointerdown)="focusInput($event)"><ng-container [ngTemplateOutlet]="parts" /></div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Input extends FormPart {
  /** The value: bind it with [(value)]. */
  readonly value = model("")
  readonly size = input<InputSize>("md")
  readonly type = input("text")
  readonly placeholder = input<string>()
  readonly autocomplete = input<string>()
  readonly readonly = input(false, { transform: booleanAttribute })
  readonly min = input<string | number>()
  readonly max = input<string | number>()
  readonly step = input<string | number>()
  readonly maxlength = input<string | number>()
  /** Fixed text before the value, such as https:// or a currency. Read out with the field as its description. */
  readonly leadingText = input<Content>()
  /** Fixed text after the value, such as a unit (kg) or a domain (.com). */
  readonly trailingText = input<Content>()
  /** A clear button at the end while the field has a value. Escape clears a search field too. */
  readonly clearable = input(false, { transform: booleanAttribute })
  /** Name of the clear button, such as "Clear search". Default "Clear". */
  readonly clearLabel = input("Clear")
  /** The clear button was pressed, or Escape in a search field. */
  readonly clear = output<void>()
  /** A spinner at the end while the value is checked or searched. Sets aria-busy on the input. */
  readonly loading = input(false, { transform: booleanAttribute })
  /** What the spinner says to a screen reader. Default "Loading". */
  readonly loadingLabel = input("Loading")
  /** On type="password" only: a button at the end that shows the password as text. It is a toggle (aria-pressed). */
  readonly showPasswordToggle = input(false, { transform: booleanAttribute })
  /** Name of the toggle. Default "Show password". */
  readonly showPasswordLabel = input("Show password")
  /**
   * A decorative icon at the start: `<ng-template #leadingIcon><svg [wwIcon]="IconSearch"
   * size="16"></svg></ng-template>`.
   */
  readonly leadingIcon = contentChild("leadingIcon", { read: TemplateRef, descendants: false })
  /** A decorative icon at the end. */
  readonly trailingIcon = contentChild("trailingIcon", { read: TemplateRef, descendants: false })
  /** Fixed text before the value, such as https:// or a currency. Read out with the field as its description. */
  readonly leadingTextTemplate = contentChild("leadingText", { read: TemplateRef, descendants: false })
  /** Fixed text after the value, such as a unit (kg) or a domain (.com). */
  readonly trailingTextTemplate = contentChild("trailingText", { read: TemplateRef, descendants: false })

  protected readonly group = inject(INPUT_GROUP, { optional: true })
  protected readonly leadingTextId = useId("input-leading")
  protected readonly trailingTextId = useId("input-trailing")
  private readonly inputRef = viewChild<ElementRef<HTMLInputElement>>("input")
  protected readonly revealed = signal(false)
  protected readonly hasToggle = computed(() => this.showPasswordToggle() && this.type() === "password")
  protected readonly passwordShown = computed(() => this.hasToggle() && this.revealed())
  // A form can hand over null.
  protected readonly text = computed(() => String(this.value() ?? ""))
  protected readonly loadingInitially = useInitial(this.loading)
  protected readonly fieldSize = computed(() => this.group?.size() ?? this.size())
  protected readonly iconSize = computed(() => (this.fieldSize() === "xl" ? 20 : 16))
  private readonly start = computed(() => this.leadingTextTemplate() ?? this.leadingText())
  private readonly end = computed(() => this.trailingTextTemplate() ?? this.trailingText())
  protected readonly bare = computed(
    () => !this.group && !this.leadingIcon() && !this.trailingIcon() && !this.start() && !this.end() && !this.clearable() && !this.loading() && !this.hasToggle(),
  )
  protected readonly describedBy = computed(
    () => [this.ariaDescribedby(), this.start() ? this.leadingTextId : null, this.end() ? this.trailingTextId : null].filter(Boolean).join(" ") || null,
  )
  protected readonly inputClasses = computed(() => {
    const number = this.type() === "number" && numberSpinClassName
    return this.bare() ? cn(inputVariants({ size: this.fieldSize() }), number, this.class()) : cn(inputInGroupClassName, number, this.group && this.class())
  })
  protected readonly groupClasses = computed(() =>
    cn(inputGroupVariants({ size: this.fieldSize() }), (this.start() || this.end()) && "overflow-hidden", this.start() && "ps-0", this.end() && "pe-0", this.class()),
  )
  protected readonly iconClasses = inputIconClassName
  protected readonly spinnerClasses = inputSpinnerClassName
  protected readonly clearClasses = inputClearClassName
  protected readonly buttonClasses = inputGroupButtonClassName
  protected readonly focusInput = focusInput
  protected readonly isTemplate = isTemplate
  protected readonly IconEye = IconEye
  protected readonly IconEyeOff = IconEyeOff
  protected readonly IconLoader2 = IconLoader2
  protected readonly IconX = IconX

  constructor() {
    super()
    const element = () => this.inputRef()?.nativeElement
    // The type it was given: a password stays out of agent snapshots even while its toggle shows the text.
    useAgentControl(() => fieldControl(() => element() ?? null, { kind: "input", sensitive: this.type() === "password" }))
    useFormReset(element, this.value, (initial) => this.value.set(initial))
  }

  /** The `<input>` itself. */
  get element() {
    return this.inputRef()?.nativeElement
  }
  focus(options?: FocusOptions) {
    this.element?.focus(options)
  }

  protected textClasses(position: "leading" | "trailing") {
    return cn(inputTextVariants({ position, size: this.fieldSize() }), this.disabled() && inputTextDisabledClassName)
  }
  protected typed(event: Event) {
    if (this.type() !== "file") this.value.set((event.target as HTMLInputElement).value)
  }
  protected empty() {
    this.value.set("")
    this.clear.emit()
    this.focus()
  }
  protected keydown(event: KeyboardEvent) {
    if (event.defaultPrevented || !this.clearable() || this.type() !== "search" || event.key !== "Escape" || !this.text()) return
    event.preventDefault()
    this.empty()
  }
}

/** One field made of several parts: an Input with an addon or a button beside it, in one box. */
@Directive({
  selector: "[wwInputGroup]",
  providers: [{ provide: INPUT_GROUP, useExisting: InputGroup }],
  host: { "data-slot": "input-group", "[attr.data-size]": "size()", "(pointerdown)": "press($event)" },
})
export class InputGroup extends StyledPart {
  readonly size = input<InputSize>("md")
  protected readonly base = () => inputGroupVariants({ size: this.size() })

  protected press(event: PointerEvent) {
    if (!event.defaultPrevented) focusInput(event)
  }
}

/** A hint (Kbd) or a control beside the input. */
@Directive({ selector: "[wwInputGroupAddon]", host: { "data-slot": "input-group-addon" } })
export class InputGroupAddon extends StyledPart {
  protected readonly base = inputGroupAddonClassName
}

@Directive({
  selector: "button[wwInputGroupButton]",
  host: { "data-slot": "input-group-button", type: "button", "[attr.data-icon-only]": "iconOnly() || null" },
})
export class InputGroupButton extends StyledPart {
  /** A square button holding only an icon. Give it an aria-label. */
  readonly iconOnly = input(false, { transform: booleanAttribute })
  protected readonly base = () => [inputGroupButtonClassName, this.iconOnly() && "px-0"]
}
