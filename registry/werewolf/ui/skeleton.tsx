import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/skeleton.spec.json. A block in the soft gray fill that holds the place of content
// while it loads, at the size of what replaces it, so nothing moves when the content comes in. The soft gray, because
// the sunken fill is one step darker than the dark page and barely shows. The pulse takes its cycle from duration-loop
// and does not run at all under prefers-reduced-motion. Hidden from screen readers: the region that loads sets
// aria-busy and says "Loading" (SkeletonGroup does both).
const skeletonCva = cva("shrink-0 motion-safe:animate-pulse", {
  variants: {
    shape: {
      // One line of the text around it: a box one line tall (h-lh, the line height of its own font size), with a bar
      // one em tall in the middle. Lines stack at the height of real text, and the bars keep a gap between them.
      text: [
        "relative h-lh w-full",
        "before:absolute before:inset-x-0 before:top-1/2 before:h-[1em] before:-translate-y-1/2",
        "before:rounded-inner before:bg-background-gray",
      ],
      // An avatar: the sizes of Avatar (size sets 24, 32 or 40px).
      circular: "rounded-full bg-background-gray",
      // An image or a block of media: the full width, 16 by 9.
      rectangular: "aspect-video w-full rounded-container bg-background-gray",
      // A control: a Button, Input or Select of the same size, element height and element corners.
      control: "w-full rounded-element bg-background-gray",
    },
    // Only circular and control have sizes: they follow Avatar and the element heights.
    size: { sm: "", md: "", lg: "", xl: "" },
  },
  compoundVariants: [
    { shape: "circular", size: "sm", className: "size-6" },
    { shape: "circular", size: "md", className: "size-8" },
    { shape: "circular", size: "lg", className: "size-10" },
    // Avatar has no xl, so an xl circle is the lg one (40px).
    { shape: "circular", size: "xl", className: "size-10" },
    { shape: "control", size: "sm", className: "h-element-sm" },
    { shape: "control", size: "md", className: "h-element-md" },
    { shape: "control", size: "lg", className: "h-element-lg" },
    { shape: "control", size: "xl", className: "h-element-xl" },
  ],
  defaultVariants: {
    shape: "text",
    size: "md",
  },
})

const skeletonVariants = (...args: Parameters<typeof skeletonCva>) => cn(skeletonCva(...args))

// Several text lines: a column with no gap, so the lines sit at the line height of real text; the last line shorter,
// like the end of a paragraph.
const skeletonLinesClassName = "flex w-full flex-col"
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

function Skeleton({ className, shape = "text", size = "md", width, height, lines = 1, style, ...props }: SkeletonProps) {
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
      data-size={shape === "circular" || shape === "control" ? size : undefined}
      aria-hidden="true"
      className={cn(skeletonVariants({ shape, size }), className)}
      style={width === undefined && height === undefined ? style : { width, height, ...style }}
      {...props}
    />
  )
}

// The region that loads: aria-busy while it loads, and "Loading" in a polite status next to it, so a screen reader hears that
// something is coming instead of an empty region. The skeletons inside stay hidden from it.
const skeletonGroupClassName = "relative"
const skeletonGroupStatusClassName = "sr-only"

type SkeletonGroupProps = React.ComponentProps<"div"> & {
  /** Read by screen readers while the region loads. Default "Loading". */
  label?: string
}

function SkeletonGroup({ className, label = "Loading", children, ...props }: SkeletonGroupProps) {
  return (
    // The status sits next to the busy region, not inside it: some screen readers hold back what changes inside an
    // aria-busy region until it is done.
    <>
      <span data-slot="skeleton-group-status" role="status" aria-live="polite" className={skeletonGroupStatusClassName}>
        {label}
      </span>
      <div data-slot="skeleton-group" aria-busy="true" className={cn(skeletonGroupClassName, className)} {...props}>
        {children}
      </div>
    </>
  )
}

/**
 * Whether to show a skeleton for work that is loading. Nothing for the first `delay` ms, so a fast load never flashes
 * a skeleton; once shown, at least `minDuration` ms, so it never blinks. Returns false again when both are over.
 */
function useSkeletonDelay(loading: boolean, { delay = 150, minDuration = 300 }: { delay?: number; minDuration?: number } = {}) {
  const [shown, setShown] = React.useState(false)
  const shownAt = React.useRef(0)
  React.useEffect(() => {
    if (loading && !shown) {
      const timer = setTimeout(() => {
        shownAt.current = Date.now()
        setShown(true)
      }, delay)
      return () => clearTimeout(timer)
    }
    if (!loading && shown) {
      const timer = setTimeout(() => setShown(false), Math.max(0, shownAt.current + minDuration - Date.now()))
      return () => clearTimeout(timer)
    }
  }, [loading, shown, delay, minDuration])
  return shown
}

export {
  Skeleton,
  SkeletonGroup,
  useSkeletonDelay,
  skeletonVariants,
  skeletonLinesClassName,
  skeletonLastLineClassName,
  skeletonGroupClassName,
  type SkeletonProps,
  type SkeletonGroupProps,
}
