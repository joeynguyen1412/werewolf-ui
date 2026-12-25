import { ChangeDetectionStrategy, Component, computed, effect, input, numberAttribute, signal, type Signal } from "@angular/core"
import { cva, type VariantProps } from "class-variance-authority"

import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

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

// The region that loads: aria-busy while it loads, and "Loading" in a polite status next to it, so a screen reader hears that
// something is coming instead of an empty region. The skeletons inside stay hidden from it.
export const skeletonGroupClassName = "relative"

export const skeletonGroupStatusClassName = "sr-only"

/** A number is pixels, as in an inline style. */
export const cssLength = (value: number | string | undefined) => (typeof value === "number" ? `${value}px` : value)

/** Hidden from screen readers: the region that loads sets aria-busy and says "Loading" (SkeletonGroup does both). */
@Component({
  selector: "ww-skeleton",
  imports: [Rest],
  template: `
    @if (shape() === "text" && lines() > 1) {
      <div data-slot="skeleton-lines" aria-hidden="true" [class]="linesClasses()" [style.width]="cssLength(width())" [wwRest]="rest">
        @for (line of rows(); track line) {
          <div data-slot="skeleton" data-shape="text" [class]="line === lines() - 1 ? lastLineClasses : lineClasses" [style.height]="cssLength(height())"></div>
        }
      </div>
    } @else {
      <div
        data-slot="skeleton"
        [attr.data-shape]="shape()"
        [attr.data-size]="shape() === 'circular' || shape() === 'control' ? size() : null"
        aria-hidden="true"
        [class]="classes()"
        [style.width]="cssLength(width())"
        [style.height]="cssLength(height())"
        [wwRest]="rest"
      ></div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Skeleton extends Part {
  readonly shape = input<NonNullable<VariantProps<typeof skeletonCva>["shape"]>>("text")
  readonly size = input<NonNullable<VariantProps<typeof skeletonCva>["size"]>>("md")
  /** Width for a value known only at runtime, such as a column width. Otherwise use a size class (w-48). */
  readonly width = input<number | string>()
  /** Height for a value known only at runtime. Otherwise use a size class (h-24). With lines, the height of each line. */
  readonly height = input<number | string>()
  /** Text only: that many lines in a column, the last one shorter. class, style and width go on the column. */
  readonly lines = input(1, { transform: numberAttribute })

  protected readonly rows = computed(() => Array.from({ length: this.lines() }, (_, index) => index))
  protected readonly classes = computed(() => cn(skeletonVariants({ shape: this.shape(), size: this.size() }), this.class()))
  protected readonly linesClasses = computed(() => cn(skeletonLinesClassName, this.class()))
  protected readonly lineClasses = cn(skeletonVariants({ shape: "text" }))
  protected readonly lastLineClasses = cn(skeletonVariants({ shape: "text" }), skeletonLastLineClassName)
  protected readonly cssLength = cssLength
}

/**
 * The status sits next to the busy region, not inside it: some screen readers hold back what changes inside an aria-busy
 * region until it is done.
 */
@Component({
  selector: "ww-skeleton-group",
  imports: [Rest],
  template: `<span data-slot="skeleton-group-status" role="status" aria-live="polite" [class]="statusClasses">{{ label() }}</span>
    <div data-slot="skeleton-group" aria-busy="true" [class]="classes()" [wwRest]="rest"><ng-content /></div>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SkeletonGroup extends Part {
  /** Read by screen readers while the region loads. Default "Loading". */
  readonly label = input("Loading")

  protected readonly statusClasses = skeletonGroupStatusClassName
  protected readonly classes = computed(() => cn(skeletonGroupClassName, this.class()))
}

/**
 * Whether to show a skeleton for work that is loading. Nothing for the first `delay` ms, so a fast load never flashes a
 * skeleton; once shown, at least `minDuration` ms, so it never blinks. Turns false again when both are over. Call it in a
 * field: `readonly skeleton = useSkeletonDelay(this.loading)`, and read `skeleton()`.
 */
export function useSkeletonDelay(loading: () => boolean, { delay = 150, minDuration = 300 }: { delay?: number; minDuration?: number } = {}): Signal<boolean> {
  const shown = signal(false)
  let shownAt = 0
  effect((onCleanup) => {
    const isLoading = loading()
    const isShown = shown()
    let timer: ReturnType<typeof setTimeout> | undefined
    if (isLoading && !isShown) {
      timer = setTimeout(() => {
        shownAt = Date.now()
        shown.set(true)
      }, delay)
    } else if (!isLoading && isShown) {
      timer = setTimeout(() => shown.set(false), Math.max(0, shownAt + minDuration - Date.now()))
    }
    onCleanup(() => clearTimeout(timer))
  })
  return shown.asReadonly()
}
