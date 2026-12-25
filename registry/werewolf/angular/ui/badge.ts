import { ChangeDetectionStrategy, Component, booleanAttribute, computed, inject, input } from "@angular/core"
import { cva, type VariantProps } from "class-variance-authority"

import { ContentState, NoContent } from "@/registry/werewolf/angular/lib/content"
import type { ClassValue } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/badge.spec.json. Soft fills or outline; never a hue solid.
// Status variants (destructive, success, warning, info) for state; hues for categories. Icon 12px regular, before the label.
export const badgeCva = cva(
  [
    "inline-flex shrink-0 items-center justify-center whitespace-nowrap",
    "rounded-element border border-transparent font-sans text-xs font-medium",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-icon-sm",
  ],
  {
    variants: {
      variant: {
        default: "bg-background-gray text-text-gray [&_svg]:text-text-gray",
        accent: "bg-accent-muted text-text-on-muted [&_svg]:text-icon-accent",
        // Soft danger, like Button destructive-soft. Variant named like Button; tokens stay danger.
        // A badge is a status, not an action: never bg-danger + text-on-danger.
        destructive: "bg-background-danger text-text-danger [&_svg]:text-text-danger",
        success: "bg-background-success text-text-success [&_svg]:text-text-success",
        warning: "bg-background-warning text-text-warning [&_svg]:text-text-warning",
        info: "bg-background-info text-text-info [&_svg]:text-text-info",
        // Decorative outline: the text carries the meaning and a badge is not a control, so WCAG 1.4.11 does not apply.
        outline: "border-border bg-transparent text-text-primary [&_svg]:text-icon-primary",
        red: "bg-background-red text-text-red [&_svg]:text-text-red",
        orange: "bg-background-orange text-text-orange [&_svg]:text-text-orange",
        yellow: "bg-background-yellow text-text-yellow [&_svg]:text-text-yellow",
        green: "bg-background-green text-text-green [&_svg]:text-text-green",
        teal: "bg-background-teal text-text-teal [&_svg]:text-text-teal",
        blue: "bg-background-blue text-text-blue [&_svg]:text-text-blue",
        purple: "bg-background-purple text-text-purple [&_svg]:text-text-purple",
        // Every hue Token and Avatar have, so a category keeps its color across components.
        pink: "bg-background-pink text-text-pink [&_svg]:text-text-pink",
      },
      // Heights from the size-inline tokens; the label centers in it, no block padding.
      // md is 24px. sm is 20px, like Token, for dense tables and a count inside a tab.
      size: {
        sm: "h-inline-sm gap-xs px-xs",
        md: "h-inline-md gap-xs px-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  }
)

// Run through cn so outline's border-border replaces the base border-transparent even when badgeVariants is
// called on its own (for example to style a static span in a table cell). Badges are never links or buttons.
export const badgeVariants = (...args: Parameters<typeof badgeCva>) => cn(badgeCva(...args))

// The status dot is the only solid in a badge: 6px, on the solid of the badge's hue. Decorative, so the label still
// carries the meaning and color is never the only cue.
export const badgeDotColors = {
  default: "bg-gray",
  accent: "bg-accent-hot glow-accent",
  destructive: "bg-danger",
  success: "bg-success",
  warning: "bg-warning",
  info: "bg-info",
  outline: "bg-gray",
  red: "bg-red",
  orange: "bg-orange",
  yellow: "bg-yellow",
  green: "bg-green",
  teal: "bg-teal",
  blue: "bg-blue",
  purple: "bg-purple",
  pink: "bg-pink",
} as const

export const badgeDotClassName = "size-1.5 shrink-0 rounded-full"

// The ring is the color behind the dot, so it reads on a photo, an icon or any surface: the same --ring-offset-color
// AvatarStack cuts its avatars with (the page by default; raised surfaces set their own).
export const badgeDotRingClassName = "shadow-[0_0_0_var(--spacing-2xs)_var(--ring-offset-color,var(--color-background-page))]"

/**
 * `<span wwBadge variant="green">Active</span>`. With `dot` and nothing inside it is the dot alone: no pill, padding or
 * height. With aria-label that dot is an image with that name (a notification dot that means something); without one it is
 * decorative, for a parent that names it.
 */
@Component({
  selector: "span[wwBadge]",
  imports: [NoContent],
  template: `@if (dot() && !dotOnly()) {<span data-slot="badge-dot" aria-hidden="true" [class]="dotClasses()"></span>}<ng-content><ng-container wwNoContent /></ng-content>`,
  viewProviders: [ContentState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "data-slot": "badge",
    "[attr.data-variant]": "variant()",
    "[attr.data-size]": "dotOnly() ? null : size()",
    "[attr.data-dot-only]": "dotOnly() ? '' : null",
    "[attr.role]": "dotOnly() && ariaLabel() ? 'img' : role()",
    "[attr.aria-label]": "ariaLabel()",
    "[attr.aria-hidden]": "dotOnly() && !ariaLabel() ? 'true' : ariaHidden()",
    "[class]": "classes()",
  },
})
export class Badge {
  readonly class = input<ClassValue>()
  readonly variant = input<NonNullable<VariantProps<typeof badgeCva>["variant"]>>("default")
  readonly size = input<NonNullable<VariantProps<typeof badgeCva>["size"]>>("md")
  /** A status dot on the hue's solid. With a label it leads the label and is decorative. Without one it is the whole badge. */
  readonly dot = input(false, { transform: booleanAttribute })
  /** Dot-only badge: a ring in the color behind it (the page by default), so the dot reads on any surface. */
  readonly ring = input(false, { transform: booleanAttribute })
  readonly ariaLabel = input<string | null>(null, { alias: "aria-label" })
  readonly ariaHidden = input<boolean | "true" | "false" | null>(null, { alias: "aria-hidden" })
  readonly role = input<string | null>(null)

  private readonly content = inject(ContentState, { self: true })
  protected readonly dotOnly = computed(() => this.dot() && this.content.empty())
  protected readonly dotClasses = computed(() => cn(badgeDotClassName, badgeDotColors[this.variant()]))
  protected readonly classes = computed(() =>
    this.dotOnly()
      ? cn(badgeDotClassName, "inline-block", badgeDotColors[this.variant()], this.ring() && badgeDotRingClassName, this.class())
      : cn(badgeVariants({ variant: this.variant(), size: this.size() }), this.class()),
  )
}
