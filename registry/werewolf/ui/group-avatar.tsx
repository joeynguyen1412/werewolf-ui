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

// Token bindings mirror components/group-avatar.spec.json. One circle the size of an Avatar for a group, split
// into tiles rather than stacked: one member fills it, two split it down the middle, three take a half and two
// quarters, four or more take four quarters, the last one "+N" for the rest. The tiles are Avatar's soft hue pairs or
// photos, with a spacing-2xs gap that shows the surface behind.
export const groupAvatarRootClassName = "grid shrink-0 gap-2xs overflow-hidden rounded-full font-sans font-medium select-none"
const SIZES = { sm: "size-6", md: "size-8", lg: "size-10" } as const
const LAYOUTS = ["", "", "grid-cols-2", "grid-cols-2 grid-rows-2", "grid-cols-2 grid-rows-2"]
export const groupAvatarTileClassName = "flex size-full min-h-0 min-w-0 items-center justify-center overflow-hidden rounded-none text-xs leading-none"
const DEFAULT_HUES: Hue[] = ["blue", "green", "purple", "orange"]
// A lone member fills the circle at Avatar's own initials size.
const WHOLE_TEXT = { sm: "text-xs", md: "text-sm", lg: "text-md" } as const
// The circle cuts each tile's outer corner, so a letter sits toward the center: halves at their inner edge, quarters
// in their inner corner. Logical alignment, so it holds right to left. By tile count, then tile index.
const PLACE: Record<number, string[]> = {
  2: ["justify-end pe-2xs", "justify-start ps-2xs"],
  3: ["justify-end pe-2xs", "items-end justify-start", "items-start justify-start"],
  4: ["items-end justify-end", "items-end justify-start", "items-start justify-end", "items-start justify-start"],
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
  // In the 24px circle a split tile is narrower than a letter, so it shows its color alone.
  const letters = size !== "sm" || tiles === 1
  return (
    <div
      data-slot="group-avatar"
      data-size={size}
      data-count={tiles}
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      className={cn(groupAvatarRootClassName, SIZES[size], LAYOUTS[tiles], className)}
      {...props}
    >
      {shown.map((member, index) => (
        <span
          key={`${index}${member.name}`}
          data-slot="group-avatar-tile"
          className={cn(
            avatarVariants({ color: member.color ?? DEFAULT_HUES[index % DEFAULT_HUES.length], size }),
            groupAvatarTileClassName,
            tiles === 1 && WHOLE_TEXT[size],
            tiles === 3 && index === 0 && "row-span-2",
            PLACE[tiles]?.[index]
          )}
        >
          {member.src ? <img src={member.src} alt="" className={avatarImageClassName} /> : letters ? firstLetter(member) : null}
        </span>
      ))}
      {many && (
        <span data-slot="group-avatar-tile" data-more="" className={cn(avatarVariants({ color: "gray", size }), groupAvatarTileClassName, PLACE[4][3], "tabular-nums")}>
          {/* A quarter of the 40px circle holds two characters, of the 32px one a single digit. */}
          {letters ? (size === "lg" ? (rest > 9 ? "9+" : `+${rest}`) : rest > 9 ? "+" : rest) : null}
        </span>
      )}
    </div>
  )
}

export { GroupAvatar }
