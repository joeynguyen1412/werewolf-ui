import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"

import type { AvatarProps } from "@/registry/werewolf/svelte/ui/avatar"

export { default as AvatarStack } from "./AvatarStack.svelte"

// Token bindings mirror components/avatar-stack.spec.json. A few people as Avatars that overlap in a row, the first on
// top, then a "+N" circle for the rest. Each avatar is cut out of the one under it by a ring in the color behind the
// stack: the same --ring-offset-color the focus ring's gap uses (the page by default; Card, Popover and other raised
// panels set their own), so no color is guessed.
// The avatars are written last to first and laid out reversed, so the first person is painted on top with no
// z-index: each one covers the one after it.
export const avatarStackRootClassName = "inline-flex flex-row-reverse items-center justify-end"
// How far each avatar slides over the next: a quarter of its width or so.
export const OVERLAP = { sm: "-me-xs", md: "-me-sm", lg: "-me-sm" } as const
export const avatarStackItemClassName =
  "relative inline-flex shrink-0 rounded-full shadow-[0_0_0_var(--spacing-2xs)_var(--ring-offset-color,var(--color-background-page))] first:me-0"

export type AvatarStackProps = {
  /** The people, first on top: the props of each Avatar. alt "" on each when label or text nearby names them. */
  avatars: AvatarProps[]
  /** Draws one avatar in place of the default Avatar, for an avatar with its own fallback. */
  avatar?: Snippet<[avatar: AvatarProps, index: number]>
  /** How many avatars show before the rest fold into "+N". */
  max?: number
  /** The size of the avatars in it: the overlap and the "+N" circle follow it. Default: the first avatar's size, else md. */
  size?: "sm" | "md" | "lg"
  /** Names the group for screen readers: "Linh, An and 2 others". Without it the stack is hidden from them. */
  label?: string
  class?: ClassValue
} & Omit<HTMLAttributes<HTMLDivElement>, "class" | "children">
