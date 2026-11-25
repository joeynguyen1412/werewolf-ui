"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"
import { CompositeFocusContext, useCompositeFocus } from "@/registry/werewolf/lib/behaviors-focus"

type ToolbarOrientation = "horizontal" | "vertical"

type ToolbarName =
  | {
      "aria-label": string
    }
  | {
      "aria-labelledby": string
    }

export type ToolbarProps = Omit<React.ComponentPropsWithoutRef<"div">, "role" | "dir"> &
  ToolbarName & {
    /** horizontal: a row, moved through with Left and Right. vertical: a column, moved through with Up and Down. */
    orientation?: ToolbarOrientation
    /** Wraps from the last item to the first and back. Default true. */
    loop?: boolean
    /** Writing direction of the arrow keys. Read from the page when left out. */
    dir?: "ltr" | "rtl"
  }

export type ToolbarGroupProps = Omit<React.ComponentPropsWithoutRef<"div">, "role"> & ToolbarName

export type ToolbarSeparatorProps = Omit<React.ComponentPropsWithoutRef<"div">, "role" | "children">

// Token bindings mirror components/toolbar.spec.json. A row (or column) of controls with a small gap. Separators are
// 1px lines in the divider color that run across the toolbar.
export const toolbarClassName = "flex w-fit items-center gap-xs font-sans data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch"
export const toolbarGroupClassName = "flex items-center gap-xs in-data-[orientation=vertical]:flex-col in-data-[orientation=vertical]:items-stretch"
export const toolbarSeparatorClassName = [
  "shrink-0 border-border",
  "in-data-[orientation=horizontal]:mx-2xs in-data-[orientation=horizontal]:self-stretch in-data-[orientation=horizontal]:border-s",
  "in-data-[orientation=vertical]:my-2xs in-data-[orientation=vertical]:border-t",
].join(" ")

const OrientationContext = React.createContext<ToolbarOrientation>("horizontal")

/**
 * A row of Buttons, Toggles and ToggleGroups that takes one Tab stop. The arrow keys, Home and End move between its
 * controls in the order they are written; a ToggleGroup inside leaves its own arrow keys to the toolbar.
 */
function Toolbar({ orientation = "horizontal", loop = true, dir, className, onFocus, onKeyDown, children, ...props }: ToolbarProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const { containerProps } = useCompositeFocus(ref, { orientation, loop, dir })
  return (
    <OrientationContext.Provider value={orientation}>
      <CompositeFocusContext.Provider value>
        <div
          ref={ref}
          role="toolbar"
          aria-orientation={orientation}
          dir={dir}
          data-slot="toolbar"
          data-orientation={orientation}
          data-composite-focus=""
          className={cn(toolbarClassName, className)}
          onFocus={(event) => {
            onFocus?.(event)
            containerProps.onFocus(event)
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event)
            containerProps.onKeyDown(event)
          }}
          {...props}
        >
          {children}
        </div>
      </CompositeFocusContext.Provider>
    </OrientationContext.Provider>
  )
}

/** A named cluster inside a toolbar, such as the text styles. Its controls stay in the toolbar's single Tab stop. */
function ToolbarGroup({ className, ...props }: ToolbarGroupProps) {
  return <div role="group" data-slot="toolbar-group" className={cn(toolbarGroupClassName, className)} {...props} />
}

/** A line between groups of controls. It runs across the toolbar: vertical in a row, horizontal in a column. */
function ToolbarSeparator({ className, ...props }: ToolbarSeparatorProps) {
  const orientation = React.useContext(OrientationContext)
  return (
    <div
      role="separator"
      aria-orientation={orientation === "horizontal" ? "vertical" : "horizontal"}
      data-slot="toolbar-separator"
      className={cn(toolbarSeparatorClassName, className)}
      {...props}
    />
  )
}

export { Toolbar, ToolbarGroup, ToolbarSeparator }
