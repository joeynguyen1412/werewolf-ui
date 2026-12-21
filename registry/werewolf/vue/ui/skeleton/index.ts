import { onScopeDispose, ref, toValue, watch, type HTMLAttributes, type MaybeRefOrGetter } from "vue"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

export { default as Skeleton } from "./Skeleton.vue"
export { default as SkeletonGroup } from "./SkeletonGroup.vue"

// Token bindings mirror components/skeleton.spec.json. A block in the soft gray fill that holds the place of content
// while it loads, at the size of what replaces it, so nothing moves when the content comes in. The soft gray, because
// the sunken fill is one step darker than the dark page and barely shows. The pulse takes its cycle from duration-loop
// and does not run at all under prefers-reduced-motion. Hidden from screen readers: the region that loads sets
// aria-busy and says "Loading" (SkeletonGroup does both).
export const skeletonCva = cva("shrink-0 motion-safe:animate-pulse", {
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

export const skeletonVariants = (...args: Parameters<typeof skeletonCva>) => cn(skeletonCva(...args))

// Several text lines: a column with no gap, so the lines sit at the line height of real text; the last line shorter,
// like the end of a paragraph.
export const skeletonLinesClassName = "flex w-full flex-col"
export const skeletonLastLineClassName = "w-2/3"

export type SkeletonProps = {
  shape?: NonNullable<VariantProps<typeof skeletonCva>["shape"]>
  size?: NonNullable<VariantProps<typeof skeletonCva>["size"]>
  /** Width for a value known only at runtime, such as a column width. Otherwise use a size class (w-48). */
  width?: number | string
  /** Height for a value known only at runtime. Otherwise use a size class (h-24). With lines, the height of each line. */
  height?: number | string
  /** Text only: that many lines in a column, the last one shorter. class, style and width go on the column. */
  lines?: number
  class?: HTMLAttributes["class"]
}

// The region that loads: aria-busy while it loads, and "Loading" in a polite status next to it, so a screen reader hears that
// something is coming instead of an empty region. The skeletons inside stay hidden from it.
export const skeletonGroupClassName = "relative"
export const skeletonGroupStatusClassName = "sr-only"

export type SkeletonGroupProps = {
  /** Read by screen readers while the region loads. Default "Loading". */
  label?: string
  class?: HTMLAttributes["class"]
}

/** A number is pixels, as in an inline style. */
export const cssLength = (value: number | string | undefined) => (typeof value === "number" ? `${value}px` : value)

/**
 * Whether to show a skeleton for work that is loading. Nothing for the first `delay` ms, so a fast load never flashes
 * a skeleton; once shown, at least `minDuration` ms, so it never blinks. Turns false again when both are over.
 */
export function useSkeletonDelay(loading: MaybeRefOrGetter<boolean>, { delay = 150, minDuration = 300 }: { delay?: number; minDuration?: number } = {}) {
  const shown = ref(false)
  let shownAt = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  watch(
    [() => toValue(loading), shown],
    ([isLoading, isShown]) => {
      clearTimeout(timer)
      if (typeof window === "undefined") return
      if (isLoading && !isShown) {
        timer = setTimeout(() => {
          shownAt = Date.now()
          shown.value = true
        }, delay)
      } else if (!isLoading && isShown) {
        timer = setTimeout(() => (shown.value = false), Math.max(0, shownAt + minDuration - Date.now()))
      }
    },
    { immediate: true },
  )
  onScopeDispose(() => clearTimeout(timer), true)
  return shown
}
