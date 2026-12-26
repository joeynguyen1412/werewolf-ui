import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core"

import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { avatarImageClassName, avatarVariants } from "@/registry/werewolf/angular/ui/avatar"
import { cn } from "@/registry/werewolf/lib/utils"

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

/** `<ww-group-avatar alt="Design team" [members]="[{ name: 'Linh' }, { name: 'An' }]" />` */
@Component({
  selector: "ww-group-avatar",
  imports: [Rest],
  template: `
    <div
      data-slot="group-avatar"
      [attr.data-size]="size()"
      [attr.data-count]="tiles().length"
      [attr.role]="alt() ? 'img' : null"
      [attr.aria-label]="alt() || null"
      [attr.aria-hidden]="alt() ? null : true"
      [class]="classes()"
      [wwRest]="rest"
    >
      @for (tile of tiles(); track $index) {
        <span data-slot="group-avatar-tile" [attr.data-more]="tile.more" [class]="tile.classes">@if (tile.src) {<img [src]="tile.src" alt="" [class]="imageClasses" />} @else {{{ tile.text }}}</span>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GroupAvatar extends Part {
  /** The members to show. The first three or four show; the rest are counted. */
  readonly members = input.required<readonly GroupAvatarMember[]>()
  /** The name of the group: "Design team". Pass "" when the name is written next to it. */
  readonly alt = input.required<string>()
  readonly size = input<"sm" | "md" | "lg">("md")

  protected readonly classes = computed(() => cn(groupAvatarRootClassName, SIZES[this.size()], this.class()))
  protected readonly imageClasses = avatarImageClassName
  protected readonly tiles = computed(() => {
    const members = this.members()
    const size = this.size()
    const many = members.length > 4
    const shown = members.slice(0, many ? 3 : 4)
    const count = shown.length + (many ? 1 : 0)
    // In the 24px square a small circle is narrower than a letter, so it shows its color alone.
    const letters = size !== "sm" || count === 1
    const tiles: { src?: string; text: string; more: "" | null; classes: string }[] = shown.map((member, index) => ({
      src: member.src,
      text: letters ? firstLetter(member) : "",
      more: null,
      classes: cn(avatarVariants({ color: member.color ?? DEFAULT_HUES[index % DEFAULT_HUES.length], size }), groupAvatarTileClassName, PLACE[count][index], count === 1 ? WHOLE_TEXT[size] : RING),
    }))
    if (many) {
      const left = members.length - 3
      // A small circle in the 40px square holds two characters, in the 32px one a single digit.
      const more = !letters ? "" : size === "lg" ? (left > 9 ? "9+" : `+${left}`) : left > 9 ? "+" : String(left)
      tiles.push({ text: more, more: "", classes: cn(avatarVariants({ color: "gray", size }), groupAvatarTileClassName, PLACE[4][3], RING, "tabular-nums") })
    }
    return tiles
  })
}
