import { ChangeDetectionStrategy, Component, DestroyRef, booleanAttribute, inject, input, numberAttribute, output, signal } from "@angular/core"
import IconCheck from "@tabler/icons-angular/icons/IconCheck"
import IconCopy from "@tabler/icons-angular/icons/IconCopy"
import { cva } from "class-variance-authority"

import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { StyledPart } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/copy-button.spec.json. Ghost, secondary or soft button that copies a string to the
// clipboard, fades and shrinks IconCopy while IconCheck draws its stroke in place, and announces the copied state politely.
export const copyButtonVariants = cva(
  [
    "relative inline-flex shrink-0 items-center justify-center whitespace-nowrap select-none",
    "rounded-element border border-transparent font-sans font-medium",
    // Transparent ::before keeps compact controls at least size-target-min (44px on touch) without inflating visual size.
    "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
    // transition-control fades hover/pressed overlays and scale without fading the focus ring.
    "transition-control duration-fast ease-standard",
    "motion-safe:active:scale-pressed",
    "outline-hidden focus-visible:focus-ring",
    "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:shadow-none disabled:text-text-disabled disabled:[&_svg]:text-icon-disabled",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
    "data-copied:[&_[data-slot=copy-button-check]]:text-text-success data-copied:hover:[&_[data-slot=copy-button-check]]:text-text-success",
  ],
  {
    variants: {
      variant: {
        ghost:
          "bg-transparent text-text-secondary [&_svg]:text-icon-secondary hover:overlay-hover hover:text-text-primary hover:[&_svg]:text-icon-primary active:overlay-pressed",
        secondary:
          "surface-seat text-text-primary [&_svg]:text-icon-secondary hover:overlay-hover active:overlay-pressed",
        soft: "bg-accent-muted text-text-on-muted [&_svg]:text-text-on-muted hover:overlay-hover active:overlay-pressed",
      },
      size: {
        sm: "h-element-sm gap-xs px-md text-sm [&_svg:not([class*='size-'])]:size-icon-md",
        md: "h-element-md gap-sm px-md text-sm [&_svg:not([class*='size-'])]:size-icon-md",
        lg: "h-element-lg gap-sm px-lg text-sm [&_svg:not([class*='size-'])]:size-icon-md",
        xl: "h-element-xl gap-sm px-xl text-md [&_svg:not([class*='size-'])]:size-icon-lg",
      },
      iconOnly: {
        true: "aspect-square px-0",
        false: "",
      },
    },
    defaultVariants: {
      variant: "ghost",
      size: "md",
      iconOnly: true,
    },
  }
)

export const ICON_SIZE = { sm: 16, md: 16, lg: 16, xl: 20 } as const

/** `<button wwCopyButton value="npm install" label="Copy command"></button>` */
@Component({
  selector: "button[wwCopyButton]",
  imports: [Icon],
  template: `
    <!-- Both marks stay mounted in one cell, so the copy icon can shrink and fade while the check draws. -->
    <span data-slot="copy-button-icon" aria-hidden="true" class="grid *:col-start-1 *:row-start-1">
      <svg
        [wwIcon]="IconCopy"
        data-slot="copy-button-copy"
        [size]="ICON_SIZE[size()]"
        [class]="cn('origin-center transition-opacity duration-fast ease-standard motion-safe:transition-[opacity,scale]', copied() && 'opacity-0 motion-safe:icon-leave-scale')"
      ></svg>
      <svg
        [wwIcon]="IconCheck"
        data-slot="copy-button-check"
        [attr.data-copied]="copied() || null"
        [size]="ICON_SIZE[size()]"
        [class]="cn('icon-check-draw transition-opacity duration-fast ease-standard', !copied() && 'opacity-0')"
      ></svg>
    </span>
    @if (!iconOnly()) {
      <span data-slot="copy-button-label" aria-hidden="true" class="grid *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard">
        <span [class]="copied() ? 'opacity-0' : ''">{{ label() }}</span>
        <span [class]="copied() ? '' : 'opacity-0'">{{ copiedLabel() }}</span>
      </span>
    }
    <span data-slot="copy-button-status" role="status" class="sr-only">{{ copied() ? copiedLabel() : "" }}</span>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "data-slot": "copy-button",
    // So a copy button inside a form never submits it by accident.
    "[attr.type]": "type()",
    "[attr.data-variant]": "variant()",
    "[attr.data-size]": "size()",
    "[attr.data-icon-only]": "iconOnly() || null",
    "[attr.data-copied]": "copied() || null",
    "[attr.aria-label]": "copied() ? copiedLabel() : (ariaLabel() ?? label())",
    "[disabled]": "disabled()",
    "(click)": "copy($event)",
  },
})
export class CopyButton extends StyledPart {
  /** Plain text written to the clipboard when pressed. */
  readonly value = input.required<string>()
  /** Idle label: used as aria-label when iconOnly, or shown beside the icon otherwise. Default "Copy". */
  readonly label = input("Copy")
  /** Label shown and announced politely after copying. Default "Copied". */
  readonly copiedLabel = input("Copied")
  /** Visual style of the button. Default "ghost". */
  readonly variant = input<"ghost" | "secondary" | "soft">("ghost")
  /** Button size step. Default "md". */
  readonly size = input<"sm" | "md" | "lg" | "xl">("md")
  /** Square icon-only button by default; pass false to show the text label beside the icon. */
  readonly iconOnly = input(true, { transform: booleanAttribute })
  /** Duration in ms before returning from copied to idle. Default 2000. */
  readonly timeout = input(2000, { transform: numberAttribute })
  readonly disabled = input(false, { transform: booleanAttribute })
  readonly type = input<"button" | "submit" | "reset">("button")
  readonly ariaLabel = input<string | null>(null, { alias: "aria-label" })
  /** Sends the value once it is on the clipboard. */
  readonly copiedValue = output<string>({ alias: "copied" })

  protected readonly base = () => copyButtonVariants({ variant: this.variant(), size: this.size(), iconOnly: this.iconOnly() })
  protected readonly copied = signal(false)
  protected readonly ICON_SIZE = ICON_SIZE
  protected readonly IconCopy = IconCopy
  protected readonly IconCheck = IconCheck
  protected readonly cn = cn
  private timer: ReturnType<typeof setTimeout> | undefined

  constructor() {
    super()
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer))
  }

  protected async copy(event: Event) {
    if (event.defaultPrevented || this.disabled()) return
    const write = navigator.clipboard?.writeText
    if (!write) return
    const value = this.value()
    try {
      await write.call(navigator.clipboard, value)
      this.copied.set(true)
      this.copiedValue.emit(value)
      clearTimeout(this.timer)
      if (this.timeout() > 0) this.timer = setTimeout(() => this.copied.set(false), this.timeout())
    } catch {
      // Blocked clipboard permissions must not report a false copied state.
    }
  }
}
