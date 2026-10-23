import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"
import { avatarVariants } from "@/registry/werewolf/ui/avatar"

// Token bindings mirror components/avatar-stack.spec.json. A few people as Avatars that overlap in a row, the first on
// top, then a "+N" circle for the rest. Each avatar is cut out of the one under it by a ring in the color behind the
// stack: the same --ring-offset-color the focus ring's gap uses (the page by default; Card, Popover and other raised
// panels set their own), so no color is guessed.
// The avatars are written last to first and laid out reversed, so the first person is painted on top with no
// z-index: each one covers the one after it.
export const avatarStackRootClassName = "inline-flex flex-row-reverse items-center justify-end"
// How far each avatar slides over the next: a quarter of its width or so.
const OVERLAP = { sm: "-me-xs", md: "-me-sm", lg: "-me-sm" } as const
export const avatarStackItemClassName =
  "relative inline-flex shrink-0 rounded-full shadow-[0_0_0_var(--spacing-2xs)_var(--ring-offset-color,var(--color-background-page))] first:me-0"

export type AvatarStackProps = Omit<React.ComponentPropsWithoutRef<"div">, "children"> & {
  /** Avatars of the same size as size. alt="" on each when label or text nearby names them. */
  children: React.ReactNode
  /** How many avatars show before the rest fold into "+N". */
  max?: number
  /** The size of the avatars in it: the overlap and the "+N" circle follow it. Default: the first avatar's size, else md. */
  size?: "sm" | "md" | "lg"
  /** Names the group for screen readers: "Linh, An and 2 others". Without it the stack is hidden from them. */
  label?: string
}

function AvatarStack({ children, max = 3, size: sizeProp, label, className, ...props }: AvatarStackProps) {
  const items = React.Children.toArray(children).filter(React.isValidElement)
  const childSize = (items[0]?.props as { size?: unknown } | undefined)?.size
  const size = sizeProp ?? (childSize === "sm" || childSize === "lg" ? childSize : "md")
  const shown = items.slice(0, Math.max(1, max))
  const rest = items.length - shown.length
  return (
    <div
      data-slot="avatar-stack"
      data-size={size}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className={cn(avatarStackRootClassName, className)}
      {...props}
    >
      {rest > 0 && (
        <span data-slot="avatar-stack-item" className={cn(avatarStackItemClassName, OVERLAP[size])}>
          <span data-slot="avatar-stack-more" className={cn(avatarVariants({ size, color: "gray" }), "tabular-nums")}>
            +{rest}
          </span>
        </span>
      )}
      {shown
        .map((child, index) => (
          <span key={child.key ?? index} data-slot="avatar-stack-item" className={cn(avatarStackItemClassName, OVERLAP[size])}>
            {child}
          </span>
        ))
        .reverse()}
    </div>
  )
}

export { AvatarStack }
