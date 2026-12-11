"use client"

import * as React from "react"
import * as ToggleGroupPrimitive from "@radix-ui/react-toggle-group"

import { cn } from "@/registry/werewolf/lib/utils"
import { useInsideCompositeFocus } from "@/registry/werewolf/lib/behaviors-focus"
import { composeRefs, useAgentToggleGroup } from "@/registry/werewolf/lib/agent-control"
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

function ToggleGroup({ className, variant = "default", size = "md", orientation = "horizontal", loop = true, children, ref, ...props }: ToggleGroupProps) {
  // Inside a Toolbar the toolbar moves focus, so the row keeps one Tab stop instead of one per group.
  const insideComposite = useInsideCompositeFocus()
  const groupRef = React.useRef<HTMLDivElement>(null)
  const setRefs = React.useMemo(() => composeRefs(groupRef, ref), [ref])
  useAgentToggleGroup(groupRef, { type: props.type })
  return (
    <ToggleGroupContext.Provider value={{ variant, size }}>
      <ToggleGroupPrimitive.Root
        ref={setRefs}
        data-slot="toggle-group"
        data-variant={variant}
        data-size={size}
        orientation={orientation}
        loop={loop}
        rovingFocus={!insideComposite}
        className={cn("flex w-fit items-center gap-xs data-[orientation=vertical]:flex-col", className)}
        {...props}
      >
        {children}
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
      className={cn(toggleVariants({ variant: itemVariant, size: itemSize, iconOnly }), className)}
      {...props}
    />
  )
}

export { ToggleGroup, ToggleGroupItem, type ToggleGroupProps, type ToggleGroupItemProps }
