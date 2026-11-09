"use client"

import * as React from "react"
import * as AvatarPrimitive from "@radix-ui/react-avatar"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/avatar.spec.json. A circle with a photo, or initials on a hue pair when there is
// no photo or it fails to load. Soft (background-<hue> + text-<hue>) by default; solid (<hue> + text-on-<hue>) inside
// a Token or on a photo or gradient. Text only on the solid: there is no icon token for a hue solid.
const HUES = ["gray", "red", "orange", "yellow", "green", "teal", "blue", "purple", "pink"] as const

// Written out per hue, so Tailwind finds every class in the source.
const SOFT: Record<(typeof HUES)[number], string> = {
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

const SOLID: Record<(typeof HUES)[number], string> = {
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

const avatarCva = cva(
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

const avatarVariants = (...args: Parameters<typeof avatarCva>) => cn(avatarCva(...args))

// The photo is rendered only once it has loaded, and fades in over the initials' fill with duration-medium (from
// @starting-style), so it never pops in. No fade under prefers-reduced-motion.
const avatarImageClassName =
  "size-full rounded-[inherit] object-cover transition-opacity duration-medium ease-standard starting:opacity-0 motion-reduce:transition-none"

const STATUS = {
  online: { className: "bg-success", label: "Online" },
  // The warning fill is under 3:1 on the light surface, so its edge is drawn in border-warning (3:1 or more in both modes).
  away: { className: "border border-border-warning bg-warning", label: "Away" },
  busy: { className: "bg-danger", label: "Busy" },
  offline: { className: "bg-gray", label: "Offline" },
} as const

type AvatarStatus = keyof typeof STATUS

// The dot on the bottom end edge, a quarter of the circle wide (8px at least). A background-surface rim keeps the dot
// apart from any fill. Ring colors only come from border tokens, so the rim is a background span behind the dot.
const avatarStatusClassName = "absolute end-0 bottom-0 size-1/4 min-h-2 min-w-2"
// The rim sits 2px outside the dot on every side, so the dot keeps its full size-1/4.
const avatarStatusRimClassName = "absolute -inset-2xs rounded-full bg-background-surface"

const avatarStatusDotClassName = "relative block size-full rounded-full"

// One or two initials from a name: "Ada Lovelace" is AL, "Ada" is A.
function initialsFromName(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return ""
  const first = Array.from(words[0])[0] ?? ""
  const last = words.length > 1 ? (Array.from(words[words.length - 1])[0] ?? "") : ""
  return (first + last).toUpperCase()
}

// A stable hue per name (never accent), so the same person always gets the same color.
function hueFromName(name: string): (typeof HUES)[number] {
  let hash = 0
  for (const char of name) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) | 0
  return HUES[Math.abs(hash) % HUES.length]
}

type AvatarProps = Omit<React.ComponentProps<typeof AvatarPrimitive.Root>, "color" | "children"> &
  VariantProps<typeof avatarCva> & {
    /** Photo URL. Until it loads, or when it fails, the children show instead. */
    src?: string
    /**
     * Name of the person, team or workspace: "Ada Lovelace". It names the avatar whether or not the photo loads.
     * Pass "" when the name is already written next to the avatar; the avatar is then hidden from screen readers.
     */
    alt: string
    /** Fallback: one or two initials. On the soft variant, an icon for someone without a name. */
    children?: React.ReactNode
    /** Derives the initials (when there are no children) and, without color, a stable hue. */
    name?: string
    /** Milliseconds to wait before showing the fallback, so a fast photo never flashes the initials. */
    delayMs?: number
    /** A presence dot on the edge, also named in the avatar's label. */
    status?: AvatarStatus
    /** The status name read out ("Online"); translate it here. */
    statusLabel?: string
  }

function Avatar({
  className,
  variant = "soft",
  color,
  shape = "circle",
  size = "md",
  src,
  alt,
  children,
  name,
  delayMs,
  status,
  statusLabel,
  ...props
}: AvatarProps) {
  const hue = color ?? (name ? hueFromName(name) : "gray")
  const statusName = status ? (statusLabel ?? STATUS[status].label) : ""
  const label = alt && status ? `${alt}, ${statusName}` : alt
  // An empty alt hides the avatar, but a status is not written next to it, so it stays readable on its own.
  const hidden = !alt && !status
  return (
    // The name sits on the root, so it is the same for the photo and the initials, and the initials are never read
    // out letter by letter. alt="" hides the avatar instead.
    <AvatarPrimitive.Root
      data-slot="avatar"
      data-variant={variant}
      data-color={hue}
      data-shape={shape}
      data-size={size}
      data-status={status}
      role={alt ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={hidden || undefined}
      className={cn(avatarVariants({ variant, color: hue, shape, size }), className)}
      {...props}
    >
      {src && <AvatarPrimitive.Image data-slot="avatar-image" src={src} alt="" className={avatarImageClassName} />}
      <AvatarPrimitive.Fallback
        data-slot="avatar-fallback"
        delayMs={src ? delayMs : undefined}
        aria-hidden={!alt && status ? true : undefined}
        className="inline-flex size-full items-center justify-center overflow-hidden rounded-[inherit]"
      >
        {children ?? (name ? initialsFromName(name) : null)}
      </AvatarPrimitive.Fallback>
      {status && (
        <span data-slot="avatar-status" aria-hidden="true" className={avatarStatusClassName}>
          <span className={avatarStatusRimClassName} />
          <span className={cn(avatarStatusDotClassName, STATUS[status].className)} />
        </span>
      )}
      {status && !alt && <span className="sr-only">{statusName}</span>}
    </AvatarPrimitive.Root>
  )
}

export { Avatar, avatarImageClassName, avatarStatusClassName, avatarStatusDotClassName, avatarStatusRimClassName, avatarVariants, initialsFromName, hueFromName, type AvatarProps, type AvatarStatus }
