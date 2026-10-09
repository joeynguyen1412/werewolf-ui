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
    "relative inline-flex shrink-0 items-center justify-center overflow-hidden align-middle select-none",
    "rounded-full font-sans font-medium",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: { soft: "", solid: "" },
      color: Object.fromEntries(HUES.map((hue) => [hue, ""])) as Record<(typeof HUES)[number], string>,
      // 24 / 32 / 40px from the numeric size scale; no size token covers avatars yet (backlog open question 2).
      // Initials scale with the circle (leading-none after the size, so the size's line height never wins); an icon on
      // the soft fill is 12 / 16 / 20px.
      size: {
        sm: "size-6 text-xs leading-none [&_svg:not([class*='size-'])]:size-3",
        md: "size-8 text-sm leading-none [&_svg:not([class*='size-'])]:size-4",
        lg: "size-10 text-lg leading-none [&_svg:not([class*='size-'])]:size-5",
      },
    },
    compoundVariants: [
      ...HUES.map((color) => ({ variant: "soft" as const, color, className: SOFT[color] })),
      ...HUES.map((color) => ({ variant: "solid" as const, color, className: SOLID[color] })),
    ],
    defaultVariants: {
      variant: "soft",
      color: "gray",
      size: "md",
    },
  }
)

const avatarVariants = (...args: Parameters<typeof avatarCva>) => cn(avatarCva(...args))

// The photo is rendered only once it has loaded, and fades in over the initials' fill with duration-medium (from
// @starting-style), so it never pops in. No fade under prefers-reduced-motion.
const avatarImageClassName =
  "size-full object-cover transition-opacity duration-medium ease-standard starting:opacity-0 motion-reduce:transition-none"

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
  }

function Avatar({ className, variant = "soft", color = "gray", size = "md", src, alt, children, ...props }: AvatarProps) {
  return (
    // The name sits on the root, so it is the same for the photo and the initials, and the initials are never read
    // out letter by letter. alt="" hides the avatar instead.
    <AvatarPrimitive.Root
      data-slot="avatar"
      data-variant={variant}
      data-color={color}
      data-size={size}
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      className={cn(avatarVariants({ variant, color, size }), className)}
      {...props}
    >
      {src && <AvatarPrimitive.Image data-slot="avatar-image" src={src} alt="" className={avatarImageClassName} />}
      <AvatarPrimitive.Fallback data-slot="avatar-fallback" className="inline-flex size-full items-center justify-center">
        {children}
      </AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  )
}

export { Avatar, avatarImageClassName, avatarVariants, type AvatarProps }
