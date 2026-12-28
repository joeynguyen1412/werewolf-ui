"use client"

import * as React from "react"
import * as ToggleGroupPrimitive from "@radix-ui/react-toggle-group"

import { cn } from "@/registry/werewolf/lib/utils"
import { useInsideCompositeFocus } from "@/registry/werewolf/lib/behaviors-focus"
import { composeRefs, useAgentToggleGroup } from "@/registry/werewolf/lib/agent-control"
import { ProvidedDirection, useInheritedDirection } from "@/registry/werewolf/lib/direction"
import { indicatorStyle, useIndicatorBox } from "@/registry/werewolf/lib/indicator"
import { toggleVariants, type ToggleStyleProps, type ToggleIconProps } from "@/registry/werewolf/ui/toggle"

type GroupName =
  | {
      "aria-label": string
    }
  | {
      "aria-labelledby": string
    }
type GroupSelectionProps =
  | Omit<ToggleGroupPrimitive.ToggleGroupSingleProps, "asChild" | "rovingFocus">
  | Omit<ToggleGroupPrimitive.ToggleGroupMultipleProps, "asChild" | "rovingFocus">
type ToggleGroupProps = GroupSelectionProps & ToggleStyleProps & GroupName & React.RefAttributes<HTMLDivElement>
type ToggleGroupItemProps = Omit<React.ComponentProps<typeof ToggleGroupPrimitive.Item>, "asChild"> & ToggleStyleProps & ToggleIconProps

const ToggleGroupContext = React.createContext<ToggleStyleProps>({ variant: "default", size: "md" })

// A single-choice group in the default variant is a segmented control: one seat slides to the item turned on, as in
// Tabs. Outline items each draw an opaque surface, which would hide a seat passing beneath them, so they keep their own
// seat, and so does a multiple-choice group, where several items can be on at once. A disabled item that is on keeps
// its own disabled fill.
const toggleGroupIndicatorClassName =
  "pointer-events-none absolute top-0 left-0 rounded-element surface-seat transition-none motion-safe:transition-[translate,width,height] duration-seat ease-seat"
// Each item's 44px hit area is taller than the row. contain-layout keeps it out of the scroll height, so a group that
// scrolls sideways, or a box around one, never moves up and down under a finger.
const toggleGroupItemClassName = "contain-layout"
const toggleGroupSlidingItemClassName = "in-data-indicator:data-[state=on]:enabled:bg-none in-data-indicator:data-[state=on]:enabled:shadow-none"

function ToggleGroup({ className, variant = "default", size = "md", orientation = "horizontal", loop = true, dir, children, ref, ...props }: ToggleGroupProps) {
  // Inside a Toolbar the toolbar moves focus, so the row keeps one Tab stop instead of one per group.
  const insideComposite = useInsideCompositeFocus()
  const groupRef = React.useRef<HTMLDivElement>(null)
  const setRefs = React.useMemo(() => composeRefs(groupRef, ref), [ref])
  useAgentToggleGroup(groupRef, { type: props.type })
  // As in Tabs: the element keeps only a direction that was asked for, and the primitive gets the inherited one.
  const inherited = useInheritedDirection(groupRef, dir)
  const sliding = props.type === "single" && variant === "default"
  const { box, slide } = useIndicatorBox(groupRef, {
    selected: '[data-slot="toggle-group-item"][data-state="on"]:not(:disabled)',
    items: '[data-slot="toggle-group-item"]',
  })
  const indicator = sliding ? box : null
  return (
    <ToggleGroupContext.Provider value={{ variant, size }}>
      <ToggleGroupPrimitive.Root type="single" rovingFocus={false} asChild>
        <ProvidedDirection>
          {(provided) => {
            const own = dir ?? provided
            return (
              <ToggleGroupPrimitive.Root
                ref={setRefs}
                data-slot="toggle-group"
                data-variant={variant}
                data-size={size}
                orientation={orientation}
                loop={loop}
                rovingFocus={!insideComposite}
                // Once the seat is placed the item that is on stops drawing its own, so the selection never shows twice.
                data-indicator={indicator ? "" : undefined}
                className={cn("relative flex w-fit items-center gap-xs data-[orientation=vertical]:flex-col", className)}
                {...props}
                dir={own ?? inherited}
                asChild
              >
                <div dir={own}>
                  {indicator && (
                    <span data-slot="toggle-group-indicator" aria-hidden="true" className={toggleGroupIndicatorClassName} style={indicatorStyle(indicator, slide, "both")} />
                  )}
                  {children}
                </div>
              </ToggleGroupPrimitive.Root>
            )
          }}
        </ProvidedDirection>
      </ToggleGroupPrimitive.Root>
    </ToggleGroupContext.Provider>
  )
}

function ToggleGroupItem({ className, variant, size, iconOnly = false, type = "button", ...props }: ToggleGroupItemProps) {
  const context = React.useContext(ToggleGroupContext)
  const itemVariant = variant ?? context.variant
  const itemSize = size ?? context.size

  return (
    <ToggleGroupPrimitive.Item
      data-slot="toggle-group-item"
      data-variant={itemVariant}
      data-size={itemSize}
      data-icon-only={iconOnly || undefined}
      data-value={props.value}
      type={type}
      className={cn(toggleVariants({ variant: itemVariant, size: itemSize, iconOnly }), toggleGroupItemClassName, toggleGroupSlidingItemClassName, className)}
      {...props}
    />
  )
}

export { ToggleGroup, ToggleGroupItem, toggleGroupIndicatorClassName, type ToggleGroupProps, type ToggleGroupItemProps }
