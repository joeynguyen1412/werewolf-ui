import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, ElementRef, InjectionToken, TemplateRef, booleanAttribute, computed, contentChild, inject, input, type Signal } from "@angular/core"
import IconLoader2 from "@tabler/icons-angular/icons/IconLoader2"
import { cva, type VariantProps } from "class-variance-authority"

import { Icon } from "@/registry/werewolf/angular/lib/icon"
import type { ClassValue } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/button.spec.json. Every color, radius, height, spacing, font and motion value
// is a token class.
export const buttonVariants = cva(
  [
    "relative inline-flex shrink-0 items-center justify-center whitespace-nowrap select-none",
    "rounded-element border border-transparent font-sans font-medium tracking-body",
    // Hit area: a transparent ::before, never smaller than size-target-min (24px on mouse, 44px on touch),
    // so sm stays 28px tall but is still a 44px target for a finger.
    "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
    // transition-control, not transition-colors: it fades the hover and pressed overlays, never the focus ring.
    // box-shadow: a glossy button settles from shadow-med to shadow-low when pressed.
    "transition-control duration-fast ease-standard",
    // Press feedback: shrink to scale-pressed, unless the user asked for reduced motion.
    "motion-safe:active:scale-pressed",
    "outline-hidden focus-visible:focus-ring",
    // Disabled is flat on every variant: bg-none drops the gloss sheen, the shadow classes its drop shadow and edges.
    "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:bg-none disabled:shadow-none disabled:inset-shadow-none disabled:text-text-disabled disabled:[&_svg]:text-icon-disabled",
    // A loading button is aria-disabled and aria-busy: it keeps its colors, so the disabled look skips aria-busy.
    "aria-disabled:not-aria-busy:pointer-events-none aria-disabled:not-aria-busy:border-transparent aria-disabled:not-aria-busy:bg-background-disabled aria-disabled:not-aria-busy:bg-none aria-disabled:not-aria-busy:shadow-none aria-disabled:not-aria-busy:inset-shadow-none aria-disabled:not-aria-busy:text-text-disabled aria-disabled:not-aria-busy:[&_svg]:text-icon-disabled",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      // Hover and pressed layer an overlay on the variant's own fill. Solids use the layer made for them:
      // the generic one barely shows on a near-white or near-black accent.
      variant: {
        // Primary CTA: uses color-accent (warm alabaster/obsidian with neutral default seed, or user's chosen brand accent).
        solid: "bg-accent shadow-low text-text-on-accent [&_svg]:text-icon-on-accent pointer-fine:hover:overlay-hover-on-accent active:overlay-pressed-on-accent",
        // Sculpted metallic key: lifts cleanly off both page canvas and surface cards with a top specular rim.
        secondary: "surface-seat text-text-primary [&_svg]:text-icon-secondary pointer-fine:hover:overlay-hover active:overlay-pressed",
        // Liquid glass: material-chrome with the control drop so it lifts off a dark page; the lit rim and refraction come from the material item.
        glass: "border-0 material-chrome [--werewolf-glass-drop:var(--werewolf-glass-drop-control)] text-text-primary [&_svg]:text-icon-primary pointer-fine:hover:overlay-hover active:overlay-pressed",
        // A strong action that is not the main one: the muted accent fill with its own on-muted text.
        soft: "bg-accent-muted text-text-on-muted [&_svg]:text-text-on-muted pointer-fine:hover:overlay-hover active:overlay-pressed",
        // A text-only action inside running text: always underlined (text-accent equals text-primary in dark), no
        // fill, no height or padding of its own. The hit area still reaches size-target-min.
        link: "h-auto bg-transparent px-0 text-text-accent underline underline-offset-4 [&_svg]:text-icon-accent pointer-fine:hover:decoration-2 disabled:bg-transparent aria-disabled:bg-transparent",
        destructive: "bg-danger text-text-on-danger [&_svg]:text-icon-on-danger pointer-fine:hover:overlay-hover-on-danger active:overlay-pressed-on-danger",
        // Lighter destructive actions. The soft pair holds 4.5:1 in every state.
        "destructive-soft": "border-border-danger bg-background-danger text-text-danger [&_svg]:text-text-danger pointer-fine:hover:overlay-hover active:overlay-pressed",
        // No fill and no border until hover: toolbars, icon buttons, actions inside a card or row that would be noisy
        // as secondary. Quieter than secondary at rest: the label rises to primary on hover.
        ghost: "bg-transparent text-text-secondary [&_svg]:text-icon-secondary pointer-fine:hover:overlay-hover pointer-fine:hover:text-text-primary pointer-fine:hover:[&_svg]:text-icon-primary active:overlay-pressed",
        // Raised versions of solid and destructive: the same fill and on-colors under a sheen lit from above, with
        // inner edges and a med shadow that drops to low when pressed.
        glossy: "border-0 bg-accent gloss-on-accent shadow-med text-text-on-accent [&_svg]:text-icon-on-accent pointer-fine:hover:overlay-hover-on-accent active:overlay-pressed-on-accent active:shadow-low",
        "destructive-glossy": "border-0 bg-danger gloss-on-danger shadow-med text-text-on-danger [&_svg]:text-icon-on-danger pointer-fine:hover:overlay-hover-on-danger active:overlay-pressed-on-danger active:shadow-low",
      },
      // One step per element height: text 14px in sm, md and lg, 16px in xl; icons 16px up to lg, 20px in xl.
      // Icon sizes must match the size prop passed to the icon (DESIGN.md 9.1), because CSS width and
      // height override the icon's own attributes.
      size: {
        sm: "h-element-sm gap-xs px-md text-sm [&_svg:not([class*='size-'])]:size-icon-md",
        md: "h-element-md gap-sm px-md text-sm [&_svg:not([class*='size-'])]:size-icon-md",
        lg: "h-element-lg gap-sm px-lg text-sm [&_svg:not([class*='size-'])]:size-icon-md",
        xl: "h-element-xl gap-sm px-xl text-md [&_svg:not([class*='size-'])]:size-icon-lg",
      },
      // Square: as wide as the size makes it tall, the icon centered.
      iconOnly: {
        true: "aspect-square px-0",
        false: "",
      },
      // A true circle for an icon-only button. rounded-full is not a radius step, so the corner-shape smoothing rule
      // in tailwind.css never applies to it, and the focus ring and overlays follow the same circle.
      shape: {
        default: "",
        circle: "rounded-full",
      },
      fullWidth: {
        true: "w-full",
        false: "",
      },
    },
    // A link sits in running text: it takes the text size and line around it, not a control height.
    compoundVariants: [
      { variant: "link", size: ["sm", "md", "lg", "xl"], className: "h-auto px-0" },
    ],
    defaultVariants: {
      variant: "solid",
      size: "md",
      iconOnly: false,
      shape: "default",
      fullWidth: false,
    },
  }
)

// One Tabler icon per side, sized by the button (16px up to lg, 20px in xl). Spinner sizes follow the icon.
export const SPINNER_SIZE = { sm: 16, md: 16, lg: 16, xl: 20 } as const

// The gap between a mark and its label inside the label cell, the same step as the root's gap for each size, and the
// space the spinner takes, so the loading label's measure matches what is drawn.
export const LABEL_GAP = { sm: "gap-xs", md: "gap-sm", lg: "gap-sm", xl: "gap-sm" } as const

export const SPINNER_BOX = { sm: "size-icon-md", md: "size-icon-md", lg: "size-icon-md", xl: "size-icon-lg" } as const

export type ButtonGroupContext = { readonly size: ButtonSize; readonly variant: ButtonVariant }

export type ButtonVariant = NonNullable<VariantProps<typeof buttonVariants>["variant"]>

export type ButtonSize = NonNullable<VariantProps<typeof buttonVariants>["size"]>

/** What a ButtonGroup passes to the Buttons inside it. A Button's own size and variant win. */
export const BUTTON_GROUP = new InjectionToken<{ readonly size: Signal<ButtonSize>; readonly variant: Signal<ButtonVariant> }>("werewolf-button-group")

/**
 * On a `<button>`, or on an `<a>` for a link that looks like one: `<a wwButton href="/docs">`. An
 * `<ng-template #leadingIcon>` holds the icon before the label, so loading can swap it for the spinner.
 */
@Component({
  selector: "button[wwButton], a[wwButton]",
  imports: [Icon, NgTemplateOutlet],
  template: `
    @let s = size();
    <ng-template #label><ng-content /></ng-template>
    <ng-template #spinner let-paused>
      <svg [wwIcon]="IconLoader2" [size]="SPINNER_SIZE[s]" data-slot="button-spinner" aria-hidden="true" [class]="cn('shrink-0 motion-safe:animate-spin', paused && '[animation-play-state:paused]')"></svg>
    </ng-template>
    @if (crossFade()) {
      <span data-slot="button-labels" class="relative flex items-center overflow-x-clip [interpolate-size:allow-keywords]">
        <!-- min-w-0: a flex item would otherwise stop at its content while the width moves. -->
        <span
          data-slot="button-label"
          [attr.aria-hidden]="busy() || null"
          [class]="cn('flex min-w-0 items-center transition-[width,opacity] duration-fast ease-standard motion-reduce:transition-opacity', busy() && 'w-0 opacity-0')"
        >
          <span [class]="cn('inline-flex shrink-0 items-center', LABEL_GAP[s])"><ng-container [ngTemplateOutlet]="leadingIcon() ?? null" /><ng-container [ngTemplateOutlet]="label" /></span>
        </span>
        <span
          data-slot="button-loading-measure"
          aria-hidden="true"
          [class]="cn('invisible flex min-w-0 transition-[width] duration-fast ease-standard motion-reduce:transition-none', !busy() && 'w-0')"
        >
          <span [class]="cn('inline-flex shrink-0 items-center', LABEL_GAP[s])"><span [class]="cn('shrink-0', SPINNER_BOX[s])"></span>{{ loadingText() }}</span>
        </span>
        <span
          data-slot="button-loading-label"
          [attr.aria-hidden]="!busy() || null"
          [class]="cn('absolute inset-y-0 start-0 flex items-center transition-opacity duration-fast ease-standard', LABEL_GAP[s], !busy() && 'opacity-0')"
        >
          <ng-container [ngTemplateOutlet]="spinner" [ngTemplateOutletContext]="{ $implicit: !busy() }" />{{ loadingText() }}
        </span>
      </span>
    } @else {
      @if (busy() && !overlaySpinner()) {
        <ng-container [ngTemplateOutlet]="spinner" />
      } @else {
        <ng-container [ngTemplateOutlet]="leadingIcon() ?? null" />
      }
      @if (overlaySpinner()) {
        <span class="contents text-transparent [&_svg]:opacity-0"><ng-container [ngTemplateOutlet]="label" /></span>
        <span data-slot="button-loading" aria-hidden="true" class="absolute inset-0 flex items-center justify-center"><ng-container [ngTemplateOutlet]="spinner" /></span>
      } @else if (busy() && loadingText()) {
        {{ loadingText() }}
      } @else {
        <ng-container [ngTemplateOutlet]="label" />
      }
    }
    <ng-container [ngTemplateOutlet]="trailingIcon() ?? null" />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "data-slot": "button",
    "[attr.data-variant]": "variant()",
    "[attr.data-size]": "size()",
    "[attr.data-icon-only]": "iconOnly() || null",
    "[attr.data-shape]": "circle() ? 'circle' : null",
    "[attr.data-loading]": "busy() || null",
    "[attr.aria-busy]": "busy() || ariaBusy()",
    "[attr.aria-disabled]": "busy() || ariaDisabled()",
    // A plain <button> defaults to type="button" so it never submits a form by accident.
    "[attr.type]": "type_()",
    "[class]": "classes()",
  },
})
export class Button {
  readonly class = input<ClassValue>()
  readonly variantInput = input<ButtonVariant | undefined>(undefined, { alias: "variant" })
  readonly sizeInput = input<ButtonSize | undefined>(undefined, { alias: "size" })
  /** Square, as wide as it is tall. Give it an aria-label. */
  readonly iconOnly = input(false, { transform: booleanAttribute })
  /** circle: a true circle (radius-full, no corner smoothing) for an icon in a bar. Only with iconOnly. */
  readonly shape = input<"default" | "circle">("default")
  /** Fills the width of its container. */
  readonly fullWidth = input(false, { transform: booleanAttribute })
  /** Work in progress: a spinner takes the leading icon's place, presses are ignored, colors stay. Ignored on a link. */
  readonly loading = input(false, { transform: booleanAttribute })
  /** Label while loading, such as "Saving". It is also the accessible name. Without it the label and name stay. */
  readonly loadingText = input<string>()
  readonly type = input<"button" | "submit" | "reset">()
  readonly ariaBusy = input<boolean | "true" | "false" | null>(null, { alias: "aria-busy" })
  readonly ariaDisabled = input<boolean | "true" | "false" | null>(null, { alias: "aria-disabled" })
  /** The icon before the label: `<ng-template #leadingIcon>`. */
  readonly leadingIcon = contentChild("leadingIcon", { read: TemplateRef, descendants: false })
  /** The icon after the label: `<ng-template #trailingIcon>`. */
  readonly trailingIcon = contentChild("trailingIcon", { read: TemplateRef, descendants: false })

  private readonly group = inject(BUTTON_GROUP, { optional: true })
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  private readonly link = this.element.tagName === "A"
  protected readonly variant = computed(() => this.variantInput() ?? this.group?.variant() ?? "solid")
  protected readonly size = computed(() => this.sizeInput() ?? this.group?.size() ?? "md")
  protected readonly busy = computed(() => this.loading() && !this.link)
  // A labelled Button keeps its radius-element corner and ignores the shape.
  protected readonly circle = computed(() => this.iconOnly() && this.shape() === "circle")
  // Without a leading icon (or on an icon-only button) the spinner sits over the label drawn in transparent text, so the
  // width holds and the name stays.
  protected readonly overlaySpinner = computed(() => this.busy() && (this.iconOnly() || !this.leadingIcon()) && !this.loadingText())
  // With loadingText both labels stay mounted and cross-fade in place (DESIGN.md 11, text and marks change in place).
  protected readonly crossFade = computed(() => Boolean(this.loadingText()) && !this.link && !this.iconOnly())
  protected readonly classes = computed(() =>
    cn(
      buttonVariants({ variant: this.variant(), size: this.size(), iconOnly: this.iconOnly(), shape: this.circle() ? "circle" : "default", fullWidth: this.fullWidth() }),
      this.busy() && "cursor-progress",
      this.class(),
    ),
  )
  protected readonly type_ = computed(() => (this.link ? this.type() : this.busy() ? "button" : (this.type() ?? "button")))
  protected readonly cn = cn
  protected readonly IconLoader2 = IconLoader2
  protected readonly SPINNER_SIZE = SPINNER_SIZE
  protected readonly SPINNER_BOX = SPINNER_BOX
  protected readonly LABEL_GAP = LABEL_GAP

  constructor() {
    // Loading is aria-disabled, not disabled: focus stays, and the press goes nowhere, whatever listens for it.
    this.element.addEventListener?.(
      "click",
      (event) => {
        if (!this.busy()) return
        event.preventDefault()
        event.stopImmediatePropagation()
      },
      { capture: true },
    )
  }
}
