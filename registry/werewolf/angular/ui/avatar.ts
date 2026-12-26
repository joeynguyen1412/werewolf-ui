import { ChangeDetectionStrategy, Component, afterRenderEffect, computed, inject, input, numberAttribute, signal } from "@angular/core"
import { cva, type VariantProps } from "class-variance-authority"

import { ContentState, NoContent } from "@/registry/werewolf/angular/lib/content"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/avatar.spec.json. A circle with a photo, or initials on a hue pair when there is
// no photo or it fails to load. Soft (background-<hue> + text-<hue>) by default; solid (<hue> + text-on-<hue>) inside
// a Token or on a photo or gradient. Text only on the solid: there is no icon token for a hue solid.
export const HUES = ["gray", "red", "orange", "yellow", "green", "teal", "blue", "purple", "pink"] as const

// Written out per hue, so Tailwind finds every class in the source.
export const SOFT: Record<(typeof HUES)[number], string> = {
  gray: "bg-background-gray text-text-gray [&_svg]:text-text-gray",
  red: "bg-background-red text-text-red [&_svg]:text-text-red",
  orange: "bg-background-orange text-text-orange [&_svg]:text-text-orange",
  yellow: "bg-background-yellow text-text-yellow [&_svg]:text-text-yellow",
  green: "bg-background-green text-text-green [&_svg]:text-text-green",
  teal: "bg-background-teal text-text-teal [&_svg]:text-text-teal",
  blue: "bg-background-blue text-text-blue [&_svg]:text-text-blue",
  purple: "bg-background-purple text-text-purple [&_svg]:text-text-purple",
  pink: "bg-background-pink text-text-pink [&_svg]:text-text-pink",
}

export const SOLID: Record<(typeof HUES)[number], string> = {
  gray: "bg-gray text-text-on-gray",
  red: "bg-red text-text-on-red",
  orange: "bg-orange text-text-on-orange",
  yellow: "bg-yellow text-text-on-yellow",
  green: "bg-green text-text-on-green",
  teal: "bg-teal text-text-on-teal",
  blue: "bg-blue text-text-on-blue",
  purple: "bg-purple text-text-on-purple",
  pink: "bg-pink text-text-on-pink",
}

export const avatarCva = cva(
  [
    // No overflow-hidden on the root, so the status dot can sit on the edge; the photo and fallback take its corners.
    "relative inline-flex shrink-0 items-center justify-center align-middle select-none",
    "font-sans font-medium",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: { soft: "", solid: "" },
      color: Object.fromEntries(HUES.map((hue) => [hue, ""])) as Record<(typeof HUES)[number], string>,
      // 24 / 32 / 40px from the numeric size scale; no size token covers avatars yet (backlog open question 2).
      // Initials scale with the circle (leading-none after the size, so the size's line height never wins); an icon on
      // the soft fill is 12 / 16 / 20px.
      // circle for people; square (radius-element) for workspaces and orgs.
      shape: { circle: "rounded-full", square: "rounded-element" },
      size: {
        // 20px for dense lists; initials stay at text-xs, the smallest text token.
        xs: "size-5 text-xs leading-none [&_svg:not([class*='size-'])]:size-icon-sm",
        sm: "size-6 text-xs leading-none [&_svg:not([class*='size-'])]:size-icon-sm",
        md: "size-8 text-sm leading-none [&_svg:not([class*='size-'])]:size-icon-md",
        lg: "size-10 text-md leading-none [&_svg:not([class*='size-'])]:size-icon-lg",
        // 48px for profile headers.
        xl: "size-12 text-lg leading-none [&_svg:not([class*='size-'])]:size-6",
      },
    },
    compoundVariants: [
      ...HUES.map((color) => ({ variant: "soft" as const, color, className: SOFT[color] })),
      ...HUES.map((color) => ({ variant: "solid" as const, color, className: SOLID[color] })),
    ],
    defaultVariants: {
      variant: "soft",
      color: "gray",
      shape: "circle",
      size: "md",
    },
  }
)

export const avatarVariants = (...args: Parameters<typeof avatarCva>) => cn(avatarCva(...args))

// The photo is rendered only once it has loaded, and fades in over the initials' fill with duration-medium (from
// @starting-style), so it never pops in. No fade under prefers-reduced-motion.
export const avatarImageClassName =
  "size-full rounded-[inherit] object-cover transition-opacity duration-medium ease-standard starting:opacity-0 motion-reduce:transition-none"

export const STATUS = {
  online: { className: "bg-success", label: "Online" },
  // The warning fill is under 3:1 on the light surface, so its edge is drawn in border-warning (3:1 or more in both modes).
  away: { className: "border border-border-warning bg-warning", label: "Away" },
  busy: { className: "bg-danger", label: "Busy" },
  offline: { className: "bg-gray", label: "Offline" },
} as const

export type AvatarStatus = keyof typeof STATUS

// The dot on the bottom end edge, a quarter of the circle wide (8px at least). A background-surface rim keeps the dot
// apart from any fill. Ring colors only come from border tokens, so the rim is a background span behind the dot.
export const avatarStatusClassName = "absolute end-0 bottom-0 size-1/4 min-h-2 min-w-2"

// The rim sits 2px outside the dot on every side, so the dot keeps its full size-1/4.
export const avatarStatusRimClassName = "absolute -inset-2xs rounded-full bg-background-surface"

export const avatarStatusDotClassName = "relative block size-full rounded-full"

// One or two initials from a name: "Ada Lovelace" is AL, "Ada" is A.
export function initialsFromName(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return ""
  const first = Array.from(words[0])[0] ?? ""
  const last = words.length > 1 ? (Array.from(words[words.length - 1])[0] ?? "") : ""
  return (first + last).toUpperCase()
}

// A stable hue per name (never accent), so the same person always gets the same color.
export function hueFromName(name: string): (typeof HUES)[number] {
  let hash = 0
  for (const char of name) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) | 0
  return HUES[Math.abs(hash) % HUES.length]
}

export type AvatarColor = (typeof HUES)[number]

/** `<ww-avatar name="Ada Lovelace" alt="Ada Lovelace" src="/ada.jpg" />`. Its content is the fallback: an icon, or initials of your own. */
@Component({
  selector: "ww-avatar",
  imports: [NoContent, Rest],
  template: `
    <!-- The name sits on the root, so it is the same for the photo and the initials, and the initials are never read out
         letter by letter. alt="" hides the avatar instead. -->
    <span
      data-slot="avatar"
      [attr.data-variant]="variant()"
      [attr.data-color]="hue()"
      [attr.data-shape]="shape()"
      [attr.data-size]="size()"
      [attr.data-status]="status()"
      [attr.role]="alt() ? 'img' : null"
      [attr.aria-label]="label() || null"
      [attr.aria-hidden]="!alt() && !status() ? true : null"
      [class]="classes()"
      [wwRest]="rest"
    >
      @if (src() && loaded()) {
        <img data-slot="avatar-image" [src]="src()" alt="" role="presentation" [class]="imageClasses" />
      } @else if (waited()) {
        <span data-slot="avatar-fallback" [attr.aria-hidden]="!alt() && status() ? true : null" class="inline-flex size-full items-center justify-center overflow-hidden rounded-[inherit]"
          ><ng-content><ng-container wwNoContent /></ng-content>@if (content.empty()) {{{ initials() }}}</span
        >
      }
      @if (status(); as status) {
        <span data-slot="avatar-status" aria-hidden="true" [class]="statusClasses">
          <span [class]="rimClasses"></span>
          <span [class]="dotClasses()"></span>
        </span>
        @if (!alt()) {<span class="sr-only">{{ statusName() }}</span>}
      }
    </span>
  `,
  viewProviders: [ContentState],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Avatar extends Part {
  readonly variant = input<NonNullable<AvatarProps["variant"]>>("soft")
  readonly color = input<AvatarColor>()
  readonly shape = input<NonNullable<AvatarProps["shape"]>>("circle")
  readonly size = input<NonNullable<AvatarProps["size"]>>("md")
  /**
   * Photo URL. Until it loads, or when it fails, the fallback (what you put inside, else the initials) shows instead.
   */
  readonly src = input<string>()
  /**
   * Name of the person, team or workspace: "Ada Lovelace". It names the avatar whether or not the photo loads.
   * Pass "" when the name is already written next to the avatar; the avatar is then hidden from screen readers.
   */
  readonly alt = input.required<string>()
  /** Derives the initials (when nothing is put inside) and, without color, a stable hue. */
  readonly name = input<string>()
  /** Milliseconds to wait before showing the fallback, so a fast photo never flashes the initials. */
  readonly delayMs = input(undefined, { transform: (value: unknown) => (value === undefined ? undefined : numberAttribute(value)) })
  /** A presence dot on the edge, also named in the avatar's label. */
  readonly status = input<AvatarStatus>()
  /** The status name read out ("Online"); translate it here. */
  readonly statusLabel = input<string>()

  protected readonly content = inject(ContentState, { self: true })
  protected readonly hue = computed(() => {
    const name = this.name()
    return this.color() ?? (name ? hueFromName(name) : "gray")
  })
  protected readonly initials = computed(() => initialsFromName(this.name() ?? ""))
  protected readonly statusName = computed(() => {
    const status = this.status()
    return status ? (this.statusLabel() ?? STATUS[status].label) : ""
  })
  protected readonly label = computed(() => (this.alt() && this.status() ? `${this.alt()}, ${this.statusName()}` : this.alt()))
  // The photo shows once it has loaded; until then, and when it fails, the fallback does. With delayMs the fallback
  // waits that long, so a fast photo never flashes the initials.
  private readonly loadedSrc = signal<string | undefined>(undefined)
  protected readonly loaded = computed(() => this.loadedSrc() === this.src())
  private readonly waitedFor = signal<string | undefined>(undefined)
  protected readonly waited = computed(() => !this.src() || this.delayMs() === undefined || this.waitedFor() === this.src())
  protected readonly classes = computed(() => cn(avatarVariants({ variant: this.variant(), color: this.hue(), shape: this.shape(), size: this.size() }), this.class()))
  protected readonly dotClasses = computed(() => cn(avatarStatusDotClassName, STATUS[this.status() ?? "offline"].className))
  protected readonly imageClasses = avatarImageClassName
  protected readonly statusClasses = avatarStatusClassName
  protected readonly rimClasses = avatarStatusRimClassName

  constructor() {
    super()
    afterRenderEffect((onCleanup) => {
      const src = this.src()
      if (!src) return
      const image = new Image()
      image.onload = () => this.loadedSrc.set(src)
      image.src = src
      onCleanup(() => {
        image.onload = null
        this.loadedSrc.set(undefined)
      })
    })
    afterRenderEffect((onCleanup) => {
      const src = this.src()
      const delay = this.delayMs()
      if (!src || delay === undefined) return
      const timer = setTimeout(() => this.waitedFor.set(src), delay)
      onCleanup(() => clearTimeout(timer))
    })
  }
}

/** One person, for a list of avatars drawn from data (AvatarStack). */
export type AvatarProps = {
  variant?: VariantProps<typeof avatarCva>["variant"]
  color?: AvatarColor
  shape?: VariantProps<typeof avatarCva>["shape"]
  size?: VariantProps<typeof avatarCva>["size"]
  src?: string
  alt: string
  name?: string
  delayMs?: number
  status?: AvatarStatus
  statusLabel?: string
}
