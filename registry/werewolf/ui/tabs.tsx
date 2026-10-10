"use client"

import * as React from "react"
import * as TabsPrimitive from "@radix-ui/react-tabs"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/tabs.spec.json. The list is the control: it takes the size-element-* height, so a
// tab list lines up with a Button or Input of the same size, and the triggers stretch to fill it.
const tabsRootClassName = "flex flex-col gap-lg"

const tabsListVariants = cva("items-stretch gap-xs", {
  variants: {
    variant: {
      // A baseline under the whole row. pb-xs keeps the hover layer of a tab off the selection bar.
      underline: "flex border-b border-border pb-xs",
      // A sunken track; the selected tab is a raised segment inside it. w-fit: the track hugs its tabs.
      segmented: "inline-flex w-fit rounded-element border border-border bg-background-sunken p-xs",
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
    // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
    "transition-[color,background-color,box-shadow] duration-fast ease-standard",
    "outline-hidden focus-visible:focus-ring",
    "hover:overlay-hover active:overlay-pressed",
    "aria-selected:text-text-primary aria-selected:[&_svg]:text-icon-primary",
    "disabled:pointer-events-none disabled:text-text-disabled disabled:[&_svg]:text-icon-disabled",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        // The selection bar is an ::after on the tab, moved down over the list's baseline: -bottom-xs crosses the
        // list's pb-xs, translate-y-px its 1px border. h-0.5 (2px): no token sets the thickness of a bar.
        underline: [
          "rounded-element",
          "after:absolute after:inset-x-0 after:-bottom-xs after:h-0.5 after:translate-y-px",
          "aria-selected:after:bg-accent",
        ],
        // radius-inner inside the track's radius-element, 4px apart (concentric corners).
        segmented: "rounded-inner aria-selected:bg-background-raised aria-selected:shadow-low",
      },
      // Text and icons step like Button (13px text in sm, 14px in md and lg, 16px in xl; 16px icons up to lg, 20px in
      // xl), padding one step tighter than Button. Icon sizes must match the size prop passed to the Phosphor icon
      // (DESIGN.md 9.1), because CSS width and height override the icon's own attributes.
      size: {
        sm: "gap-xs px-sm text-sm [&_svg:not([class*='size-'])]:size-4",
        md: "gap-sm px-sm text-md [&_svg:not([class*='size-'])]:size-4",
        lg: "gap-sm px-md text-md [&_svg:not([class*='size-'])]:size-4",
        xl: "gap-sm px-lg text-lg [&_svg:not([class*='size-'])]:size-5",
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

// pending: the next tab is still loading. The panel on screen stays (never blanked), dims to opacity-pending with
// duration-medium, and is marked aria-busy; a polite status next to it says pendingLabel. No fade under reduced motion.
const tabsContentClassName = [
  "outline-hidden focus-visible:focus-ring",
  "transition-opacity duration-medium ease-standard motion-reduce:transition-none",
  "data-pending:opacity-pending",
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

function TabsList({ className, variant = "underline", size = "md", fullWidth = false, ...props }: TabsListProps) {
  const context = React.useMemo(
    () => ({ variant: variant ?? "underline", size: size ?? "md", fullWidth: fullWidth ?? false }),
    [variant, size, fullWidth]
  )
  return (
    <TabsListContext.Provider value={context}>
      <TabsPrimitive.List
        data-slot="tabs-list"
        data-variant={context.variant}
        data-size={context.size}
        data-full-width={context.fullWidth || undefined}
        className={cn(tabsListVariants(context), className)}
        {...props}
      />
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
  /** Read by screen readers while pending. Default "Loading". */
  pendingLabel?: string
}

function TabsContent({ className, pending = false, pendingLabel = "Loading", ...props }: TabsContentProps) {
  return (
    <>
      {/* Next to the panel, not inside it: some screen readers hold back what changes inside an aria-busy region. */}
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
  tabsListVariants,
  tabsRootClassName,
  tabsTriggerVariants,
  type TabsContentProps,
  type TabsListProps,
  type TabsTriggerProps,
}
