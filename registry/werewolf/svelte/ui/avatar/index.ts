import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

export { default as Avatar } from "./Avatar.svelte"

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

export type AvatarProps = {
  variant?: NonNullable<VariantProps<typeof avatarCva>["variant"]>
  color?: NonNullable<VariantProps<typeof avatarCva>["color"]>
  shape?: NonNullable<VariantProps<typeof avatarCva>["shape"]>
  size?: NonNullable<VariantProps<typeof avatarCva>["size"]>
  /** Photo URL. Until it loads, or when it fails, the fallback (children, else the initials) shows instead. */
  src?: string
  /**
   * Name of the person, team or workspace: "Ada Lovelace". It names the avatar whether or not the photo loads.
   * Pass "" when the name is already written next to the avatar; the avatar is then hidden from screen readers.
   */
  alt: string
  /** Derives the initials (when there are no children) and, without color, a stable hue. */
  name?: string
  /** Milliseconds to wait before showing the fallback, so a fast photo never flashes the initials. */
  delayMs?: number
  /** A presence dot on the edge, also named in the avatar's label. */
  status?: AvatarStatus
  /** The status name read out ("Online"); translate it here. */
  statusLabel?: string
  class?: ClassValue
  /** The fallback: one or two initials, or on the soft variant an icon for someone without a name. */
  children?: Snippet
} & Omit<HTMLAttributes<HTMLSpanElement>, "class" | "children">
