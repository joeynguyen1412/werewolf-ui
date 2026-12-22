import type { ClassValue, HTMLAttributes } from "svelte/elements"

export { default as GroupAvatar } from "./GroupAvatar.svelte"

export type Hue = "gray" | "red" | "orange" | "yellow" | "green" | "teal" | "blue" | "purple" | "pink"

export type GroupAvatarMember = {
  /** The member's name. Its first letter shows when there is no src or initials. */
  name: string
  /** A photo URL. */
  src?: string
  /** One or two initials; the first one shows in the tile. */
  initials?: string
  /** The soft hue pair of the tile. Default: blue, green, purple, orange, in member order. */
  color?: Hue
}

// Token bindings mirror components/group-avatar.spec.json. One square the size of an Avatar for a group, holding the
// members as small round avatars that overlap: one member fills it, two sit corner to corner, three make a triangle,
// four or more fill the four corners, the last one "+N" for the rest. Later members are painted over earlier ones,
// with no z-index. Each circle is cut out of the one under it by a 2px ring in the color behind the group: the same
// --ring-offset-color AvatarStack and the focus ring's gap use (the page by default; Card, Popover and other raised
// panels set their own), so no color is guessed.
export const groupAvatarRootClassName = "relative inline-block shrink-0 font-sans font-medium select-none"
export const SIZES = { sm: "size-6", md: "size-8", lg: "size-10" } as const
export const groupAvatarTileClassName = "absolute overflow-hidden rounded-full text-xs leading-none"
export const RING = "shadow-[0_0_0_var(--spacing-2xs)_var(--ring-offset-color,var(--color-background-page))]"
export const DEFAULT_HUES: Hue[] = ["blue", "green", "purple", "orange"]
// A lone member fills the square at Avatar's own initials size.
export const WHOLE_TEXT = { sm: "text-xs", md: "text-sm", lg: "text-md" } as const
// Where each circle sits, by tile count, then tile index. Two circles take two thirds of the side, three and four a
// little over half, so neighbors overlap by about a tenth. Logical insets, so it mirrors right to left.
export const PLACE: Record<number, string[]> = {
  1: ["inset-0 size-full"],
  2: ["top-0 start-0 size-[64%]", "bottom-0 end-0 size-[64%]"],
  3: ["top-0 start-[22%] size-[56%]", "bottom-0 start-0 size-[56%]", "bottom-0 end-0 size-[56%]"],
  4: ["top-0 start-0 size-[56%]", "top-0 end-0 size-[56%]", "bottom-0 start-0 size-[56%]", "bottom-0 end-0 size-[56%]"],
}

export const firstLetter = (member: GroupAvatarMember) => Array.from((member.initials ?? member.name).trim())[0]?.toUpperCase() ?? ""

export interface GroupAvatarProps extends Omit<HTMLAttributes<HTMLDivElement>, "class" | "children"> {
  /** The members to show. The first three or four show; the rest are counted. */
  members: readonly GroupAvatarMember[]
  /** The name of the group: "Design team". Pass "" when the name is written next to it. */
  alt: string
  size?: "sm" | "md" | "lg"
  class?: ClassValue
}
