import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/skeleton.spec.json. A block in the soft gray fill that holds the place of content
// while it loads. The soft gray, because the sunken fill is one step darker than the dark page and barely shows.
// It pulses only when the user allows motion, and is hidden from screen readers: the region that loads sets
// aria-busy instead.
const skeletonCva = cva("shrink-0 bg-background-gray motion-safe:animate-pulse", {
  variants: {
    shape: {
      // One line of the text around it: 1em tall, the full width of its parent.
      text: "h-[1em] w-full rounded-inner",
      // An avatar: 32px, the size of a md Avatar.
      circular: "size-8 rounded-full",
      // An image or a block of media: the full width, 16 by 9.
      rectangular: "aspect-video w-full rounded-element",
    },
  },
  defaultVariants: {
    shape: "text",
  },
})

const skeletonVariants = (...args: Parameters<typeof skeletonCva>) => cn(skeletonCva(...args))

// Several text lines: a column at the spacing of body text, the last line shorter, like the end of a paragraph.
const skeletonLinesClassName = "flex w-full flex-col gap-sm"
const skeletonLastLineClassName = "w-2/3"

type SkeletonProps = Omit<React.ComponentProps<"div">, "children"> &
  VariantProps<typeof skeletonCva> & {
    /** Width for a value known only at runtime, such as a column width. Otherwise use a size class (w-48). */
    width?: number | string
    /** Height for a value known only at runtime. Otherwise use a size class (h-24). With lines, the height of each line. */
    height?: number | string
    /** Text only: that many lines in a column, the last one shorter. className, style and width go on the column. */
    lines?: number
  }

function Skeleton({ className, shape = "text", width, height, lines = 1, style, ...props }: SkeletonProps) {
  if (shape === "text" && lines > 1) {
    return (
      <div
        data-slot="skeleton-lines"
        aria-hidden="true"
        className={cn(skeletonLinesClassName, className)}
        style={width === undefined ? style : { width, ...style }}
        {...props}
      >
        {Array.from({ length: lines }, (_, i) => (
          <div
            key={i}
            data-slot="skeleton"
            data-shape="text"
            className={cn(skeletonVariants({ shape }), i === lines - 1 && skeletonLastLineClassName)}
            style={height === undefined ? undefined : { height }}
          />
        ))}
      </div>
    )
  }
  return (
    <div
      data-slot="skeleton"
      data-shape={shape}
      aria-hidden="true"
      className={cn(skeletonVariants({ shape }), className)}
      style={width === undefined && height === undefined ? style : { width, height, ...style }}
      {...props}
    />
  )
}

export { Skeleton, skeletonVariants, skeletonLinesClassName, skeletonLastLineClassName, type SkeletonProps }
