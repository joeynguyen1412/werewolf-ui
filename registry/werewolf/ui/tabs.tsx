"use client"

import * as React from "react"
import { flushSync } from "react-dom"
import * as TabsPrimitive from "@radix-ui/react-tabs"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import { useAgentChoice } from "@/registry/werewolf/lib/agent-control"

// Token bindings mirror components/tabs.spec.json. The list is the control: it takes the size-element-* height, so a
// tab list lines up with a Button or Input of the same size, and the triggers stretch to fill it.
// Vertical orientation: the list stands at the start, the panel beside it (a settings page with sections).
const tabsRootClassName = "flex flex-col gap-lg data-[orientation=vertical]:flex-row"

const tabsListBaseClassName =
  "relative items-stretch gap-xs data-[orientation=vertical]:h-auto data-[orientation=vertical]:flex-col data-[orientation=vertical]:self-start"

// relative: the moving selection mark (tabsIndicatorVariants) is placed inside the list. Vertical: the tabs stack,
// each as tall as the size's element height, and the list hugs them.
const tabsListVariants = cva(tabsListBaseClassName, {
  variants: {
    variant: {
      // A baseline under the whole row. pb-xs keeps the hover layer of a tab off the selection bar.
      // Vertical: the baseline moves to the end edge and pe-xs keeps the hover layer off the bar.
      underline: [
        "flex border-b border-border pb-xs",
        "data-[orientation=vertical]:border-b-0 data-[orientation=vertical]:border-e data-[orientation=vertical]:pb-0 data-[orientation=vertical]:pe-xs",
      ],
      // A sunken track; the selected tab is a raised segment inside it. w-fit: the track hugs its tabs. p-2xs and gap-2xs:
      // the segment keeps 22px of a 28px sm track for 14px text.
      segmented: "inline-flex w-fit gap-2xs rounded-element border border-border bg-background-sunken p-2xs shadow-inset",
    },
    size: {
      sm: "h-element-sm",
      md: "h-element-md",
      lg: "h-element-lg",
      xl: "h-element-xl",
    },
    // The list fills its container and the tabs share it equally: a segmented control across a phone screen.
    fullWidth: {
      true: "flex w-full",
      false: "",
    },
  },
  defaultVariants: {
    variant: "underline",
    size: "md",
    fullWidth: false,
  },
})

const tabsTriggerVariants = cva(
  [
    "relative inline-flex shrink-0 items-center justify-center whitespace-nowrap select-none",
    "font-sans font-medium text-text-secondary [&_svg]:text-icon-secondary",
    // Hit area: a transparent ::before, never smaller than size-target-min (24px on mouse, 44px on touch).
    "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
    // transition-control, not transition-colors: it fades the hover and pressed overlays, never the focus ring.
    // Press feedback: shrink to scale-pressed, unless the user asked for reduced motion.
    "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
    "outline-hidden focus-visible:focus-ring",
    "aria-selected:text-text-primary aria-selected:[&_svg]:text-icon-primary",
    "disabled:pointer-events-none disabled:text-text-disabled disabled:[&_svg]:text-icon-disabled",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
    "data-[orientation=vertical]:justify-start",
  ],
  {
    variants: {
      variant: {
        // Until the list has measured its tabs (the first paint, or no script yet), the selected tab draws its own
        // mark on its ::after; then the list's indicator takes over and slides between tabs. The bar sits over the
        // list's baseline: -bottom-xs crosses the list's pb-xs, translate-y-px its 1px border. It is h-0.5 (2px)
        // because no token sets the thickness of a bar.
        underline: [
          "rounded-element hover:overlay-hover active:overlay-pressed",
          "after:absolute after:inset-x-0 after:-bottom-xs after:h-0.5 after:translate-y-px",
          "aria-selected:after:bg-accent in-data-indicator:after:hidden",
          // Vertical: the bar stands on the end edge, over the list's end border.
          "data-[orientation=vertical]:after:inset-x-auto data-[orientation=vertical]:after:inset-y-0 data-[orientation=vertical]:after:-end-xs",
          "data-[orientation=vertical]:after:h-auto data-[orientation=vertical]:after:w-0.5 data-[orientation=vertical]:after:translate-y-0",
          "data-[orientation=vertical]:after:translate-x-px rtl:data-[orientation=vertical]:after:-translate-x-px",
        ],
        // The segment's corner is the track's radius-element minus the track's padding and border, so the corners stay
        // concentric at every radius preset; radius-inner stops at 6px and would leave square segments in a pill track.
        // The raised segment carries a 1px border so it reads on
        // the sunken track in dark, where raised and sunken are close. It is the ::after, behind the label (isolate keeps it above the track), until the indicator takes over.
        // Hover lights the label only: an overlay over the whole segment would flash under the raised mark as it
        // slides in on a click.
        segmented: [
          "isolate rounded-[calc(var(--radius-element)-var(--spacing-2xs)-var(--border-width))] hover:text-text-primary hover:[&_svg]:text-icon-primary",
          "after:absolute after:inset-0 after:-z-1 after:rounded-[calc(var(--radius-element)-var(--spacing-2xs)-var(--border-width))]",
          "aria-selected:after:border aria-selected:after:border-border aria-selected:after:bg-background-raised aria-selected:after:shadow-low in-data-indicator:after:hidden",
        ],
      },
      // Text and icons step like Button (14px text in sm, md and lg, 16px in xl; 16px icons up to lg, 20px in
      // xl), padding one step tighter than Button. Icon sizes must match the size prop passed to the icon
      // (DESIGN.md 9.1), because CSS width and height override the icon's own attributes.
      size: {
        sm: "gap-xs px-sm text-sm [&_svg:not([class*='size-'])]:size-icon-md data-[orientation=vertical]:h-element-sm",
        md: "gap-sm px-sm text-sm [&_svg:not([class*='size-'])]:size-icon-md data-[orientation=vertical]:h-element-md",
        lg: "gap-sm px-md text-sm [&_svg:not([class*='size-'])]:size-icon-md data-[orientation=vertical]:h-element-lg",
        xl: "gap-sm px-lg text-md [&_svg:not([class*='size-'])]:size-icon-lg data-[orientation=vertical]:h-element-xl",
      },
      // Square: as wide as the list makes it tall, the icon centered.
      iconOnly: {
        true: "aspect-square px-0",
        false: "",
      },
      // Equal shares of a full-width list: flex-basis 0, so a long label does not take more than its share.
      fullWidth: {
        true: "min-w-0 flex-1",
        false: "",
      },
    },
    defaultVariants: {
      variant: "underline",
      size: "md",
      iconOnly: false,
      fullWidth: false,
    },
  }
)

// The selection mark that slides from tab to tab: the accent bar over the baseline (underline), or the raised segment
// (segmented). The list measures the selected tab and places it there. It moves only when the user allows motion,
// over duration-medium. Width and height animate as well as translate: scaling would bend the segment's corners and
// shadow, and the mark is a single empty box, so the cost is small.
const tabsIndicatorVariants = cva(
  [
    "pointer-events-none absolute",
    "motion-safe:transition-[translate,width,height] duration-medium ease-standard",
  ],
  {
    variants: {
      variant: {
        // Over the list's 1px baseline: -bottom-px puts the bar's lower pixel on the border.
        underline: "-bottom-px h-0.5 bg-accent",
        segmented: "top-0 rounded-[calc(var(--radius-element)-var(--spacing-2xs)-var(--border-width))] border border-border bg-background-raised shadow-low",
      },
    },
    defaultVariants: {
      variant: "underline",
    },
  }
)

// Horizontal bars start at the physical left: the measured offset is a translate-x from there.
const tabsIndicatorHorizontalClassName = "left-0"

// Vertical underline: the 2px bar on the list's end border (logical, so RTL needs no override), as tall as the tab.
const tabsIndicatorVerticalClassName = "top-0 bottom-auto -end-px h-auto w-0.5"

// A newly shown panel fades in over duration-fast. pending: the next tab is still loading. The panel on screen stays
// (never blanked), dims to opacity-pending with duration-medium, and is marked aria-busy; a polite status next to it
// says pendingLabel. No fade under reduced motion.
const tabsContentClassName = [
  "outline-hidden focus-visible:focus-ring",
  "transition-opacity duration-fast ease-standard starting:opacity-0 motion-reduce:transition-none",
  "data-pending:opacity-pending data-pending:duration-medium",
].join(" ")
const tabsPendingStatusClassName = "sr-only"

type TabsListVariant = NonNullable<VariantProps<typeof tabsListVariants>["variant"]>
type TabsListSize = NonNullable<VariantProps<typeof tabsListVariants>["size"]>

// The list owns variant, size and fullWidth; its triggers read them here, so they are set once per list.
const TabsListContext = React.createContext<{ variant: TabsListVariant; size: TabsListSize; fullWidth: boolean }>({
  variant: "underline",
  size: "md",
  fullWidth: false,
})

function Tabs({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return <TabsPrimitive.Root data-slot="tabs" className={cn(tabsRootClassName, className)} {...props} />
}

type TabsListProps = React.ComponentProps<typeof TabsPrimitive.List> & VariantProps<typeof tabsListVariants>

type TabBox = { x: number; y: number; width: number; height: number; vertical: boolean }

const sameBox = (a: TabBox | null, b: TabBox | null) =>
  a === b || (a !== null && b !== null && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height && a.vertical === b.vertical)

// Where the selected tab sits in the list, in layout pixels: offsets, which ignore the press scale on the tab. It
// follows the selection and any change of size (a web font arriving, a narrower screen). Null until it has measured,
// and wherever there is no layout, so the selected tab keeps drawing its own mark.
function useSelectedTabBox(listRef: React.RefObject<HTMLDivElement | null>) {
  const [box, setBox] = React.useState<TabBox | null>(null)
  React.useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    // From the observers the new box is applied at once (flushSync), so the indicator starts moving in the same frame
    // as the tab's own color change instead of a render later.
    const measure = (now = false) => {
      const tab = [...list.querySelectorAll<HTMLElement>("[role=tab]")].find((t) => t.dataset.state === "active")
      let next: TabBox | null = null
      if (tab && tab.offsetWidth > 0) {
        let x = 0
        let y = 0
        for (let node: HTMLElement | null = tab; node && node !== list; node = node.offsetParent as HTMLElement | null) {
          x += node.offsetLeft
          y += node.offsetTop
        }
        const vertical = list.getAttribute("aria-orientation") === "vertical"
        next = { x, y, width: tab.offsetWidth, height: tab.offsetHeight, vertical }
      }
      const update = () => setBox((previous) => (sameBox(previous, next) ? previous : next))
      if (now) flushSync(update)
      else update()
    }
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => measure(true))
    const observeSizes = () => {
      if (!resize) return
      resize.disconnect()
      resize.observe(list)
      for (const tab of list.querySelectorAll("[role=tab]")) resize.observe(tab)
    }
    const mutation = new MutationObserver((records) => {
      if (records.some((r) => r.type === "childList")) observeSizes()
      measure(true)
    })
    measure()
    observeSizes()
    // Any attribute: the selection shows as the tabs' data-state. Measuring again with nothing moved changes nothing.
    mutation.observe(list, { subtree: true, childList: true, attributes: true })
    return () => {
      resize?.disconnect()
      mutation.disconnect()
    }
  }, [listRef])
  return box
}

function TabsList({ className, variant = "underline", size = "md", fullWidth = false, children, ref, ...props }: TabsListProps) {
  const context = React.useMemo(
    () => ({ variant: variant ?? "underline", size: size ?? "md", fullWidth: fullWidth ?? false }),
    [variant, size, fullWidth]
  )
  const listRef = React.useRef<HTMLDivElement | null>(null)
  const setRefs = React.useCallback(
    (node: HTMLDivElement | null) => {
      listRef.current = node
      if (typeof ref === "function") ref(node)
      else if (ref) ref.current = node
    },
    [ref]
  )
  const box = useSelectedTabBox(listRef)
  useAgentChoice(listRef, {
    kind: "tabs",
    option: '[role="tab"]',
    selected: (element) => element.getAttribute("aria-selected") === "true",
    valueOf: (element) => element.getAttribute("data-value") ?? "",
  })
  // The first box is already the selected tab. A transition would slide the mark in from the first tab.
  const [slide, setSlide] = React.useState(false)
  React.useEffect(() => {
    if (box) setSlide(true)
  }, [box])
  const segmented = context.variant === "segmented"
  // A vertical underline bar stands on the end edge and follows the tab down; the segment moves both ways.
  const verticalBar = box?.vertical === true && !segmented
  return (
    <TabsListContext.Provider value={context}>
      <TabsPrimitive.List
        ref={setRefs}
        data-slot="tabs-list"
        data-variant={context.variant}
        data-size={context.size}
        data-full-width={context.fullWidth || undefined}
        // Once the indicator is placed the tabs stop drawing their own mark, so the selection never shows twice.
        data-indicator={box ? "" : undefined}
        className={cn(tabsListVariants(context), className)}
        {...props}
      >
        {box && (
          <span
            data-slot="tabs-indicator"
            aria-hidden="true"
            className={cn(tabsIndicatorVariants({ variant: context.variant }), verticalBar ? tabsIndicatorVerticalClassName : tabsIndicatorHorizontalClassName)}
            style={{
              translate: `${verticalBar ? 0 : box.x}px ${segmented || verticalBar ? box.y : 0}px`,
              width: verticalBar ? undefined : box.width,
              height: segmented || verticalBar ? box.height : undefined,
              transition: slide ? undefined : "none",
            }}
          />
        )}
        {children}
      </TabsPrimitive.List>
    </TabsListContext.Provider>
  )
}

// An icon-only tab has no visible text, so it must carry its name in aria-label.
type TabsTriggerProps = React.ComponentProps<typeof TabsPrimitive.Trigger> &
  (
    | { iconOnly?: false }
    | {
        iconOnly: true
        "aria-label": string
      }
  )

function TabsTrigger({ className, iconOnly = false, ...props }: TabsTriggerProps) {
  const { variant, size, fullWidth } = React.useContext(TabsListContext)
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      data-value={props.value}
      data-icon-only={iconOnly || undefined}
      className={cn(tabsTriggerVariants({ variant, size, iconOnly, fullWidth }), className)}
      {...props}
    />
  )
}

type TabsContentProps = React.ComponentProps<typeof TabsPrimitive.Content> & {
  /**
   * The tab the user picked is still loading. Switch tabs in a transition (useTransition) so this panel stays on
   * screen, and pass its isPending here: the panel dims and is marked busy instead of going blank.
   */
  pending?: boolean
  /** Announced while pending so screen reader users know the panel is busy. Default "Loading". */
  pendingLabel?: string
}

function TabsContent({ className, pending = false, pendingLabel = "Loading", ...props }: TabsContentProps) {
  return (
    <>
      {/* Outside the panel because some screen readers hold back what changes inside an aria-busy region. */}
      {/* Always there, empty until pending, so screen readers are already listening when the label arrives. */}
      <span data-slot="tabs-pending-status" role="status" aria-live="polite" className={tabsPendingStatusClassName}>
        {pending ? pendingLabel : null}
      </span>
      <TabsPrimitive.Content
        data-slot="tabs-content"
        data-pending={pending || undefined}
        aria-busy={pending || undefined}
        className={cn(tabsContentClassName, className)}
        {...props}
      />
    </>
  )
}

export {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  tabsContentClassName,
  tabsIndicatorVariants,
  tabsListVariants,
  tabsRootClassName,
  tabsTriggerVariants,
  type TabsContentProps,
  type TabsListProps,
  type TabsTriggerProps,
}
