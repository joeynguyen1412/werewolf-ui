import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"
import { avatarImageClassName, avatarVariants } from "@/registry/werewolf/ui/avatar"

type Hue = "gray" | "red" | "orange" | "yellow" | "green" | "teal" | "blue" | "purple" | "pink"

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
const SIZES = { sm: "size-6", md: "size-8", lg: "size-10" } as const
export const groupAvatarTileClassName = "absolute overflow-hidden rounded-full text-xs leading-none"
const RING = "shadow-[0_0_0_var(--spacing-2xs)_var(--ring-offset-color,var(--color-background-page))]"
const DEFAULT_HUES: Hue[] = ["blue", "green", "purple", "orange"]
// A lone member fills the square at Avatar's own initials size.
const WHOLE_TEXT = { sm: "text-xs", md: "text-sm", lg: "text-md" } as const
// Where each circle sits, by tile count, then tile index. Two circles take two thirds of the side, three and four a
// little over half, so neighbors overlap by about a tenth. Logical insets, so it mirrors right to left.
const PLACE: Record<number, string[]> = {
  1: ["inset-0 size-full"],
  2: ["top-0 start-0 size-[64%]", "bottom-0 end-0 size-[64%]"],
  3: ["top-0 start-[22%] size-[56%]", "bottom-0 start-0 size-[56%]", "bottom-0 end-0 size-[56%]"],
  4: ["top-0 start-0 size-[56%]", "top-0 end-0 size-[56%]", "bottom-0 start-0 size-[56%]", "bottom-0 end-0 size-[56%]"],
}

const firstLetter = (member: GroupAvatarMember) => Array.from((member.initials ?? member.name).trim())[0]?.toUpperCase() ?? ""

export type GroupAvatarProps = Omit<React.ComponentPropsWithoutRef<"div">, "children"> & {
  /** The members to show. The first three or four show; the rest are counted. */
  members: readonly GroupAvatarMember[]
  /** The name of the group: "Design team". Pass "" when the name is written next to it. */
  alt: string
  size?: "sm" | "md" | "lg"
}

function GroupAvatar({ members, alt, size = "md", className, ...props }: GroupAvatarProps) {
  const many = members.length > 4
  const shown = members.slice(0, many ? 3 : 4)
  const tiles = shown.length + (many ? 1 : 0)
  const rest = members.length - 3
  // In the 24px square a small circle is narrower than a letter, so it shows its color alone.
  const letters = size !== "sm" || tiles === 1
  return (
    <div
      data-slot="group-avatar"
      data-size={size}
      data-count={tiles}
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      className={cn(groupAvatarRootClassName, SIZES[size], className)}
      {...props}
    >
      {shown.map((member, index) => (
        <span
          key={`${index}${member.name}`}
          data-slot="group-avatar-tile"
          className={cn(
            avatarVariants({ color: member.color ?? DEFAULT_HUES[index % DEFAULT_HUES.length], size }),
            groupAvatarTileClassName,
            PLACE[tiles][index],
            tiles === 1 ? WHOLE_TEXT[size] : RING
          )}
        >
          {member.src ? <img src={member.src} alt="" className={avatarImageClassName} /> : letters ? firstLetter(member) : null}
        </span>
      ))}
      {many && (
        <span data-slot="group-avatar-tile" data-more="" className={cn(avatarVariants({ color: "gray", size }), groupAvatarTileClassName, PLACE[4][3], RING, "tabular-nums")}>
          {/* A small circle in the 40px square holds two characters, in the 32px one a single digit. */}
          {letters ? (size === "lg" ? (rest > 9 ? "9+" : `+${rest}`) : rest > 9 ? "+" : rest) : null}
        </span>
      )}
    </div>
  )
}

export { GroupAvatar }
