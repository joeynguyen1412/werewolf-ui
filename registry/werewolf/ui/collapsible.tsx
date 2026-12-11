"use client"

import * as React from "react"

import { pressElement, useAgentControl } from "@/registry/werewolf/lib/agent-control"
import { useControllableState } from "@/registry/werewolf/lib/behaviors-state"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/collapsible.spec.json. Single disclosure section without Accordion's heading wrapper.
const collapsibleClassName = "flex w-full flex-col"

const collapsibleTriggerClassName = [
  "relative inline-flex w-fit items-center gap-xs rounded-element px-sm py-xs min-h-(--size-element-sm) text-start",
  "font-sans text-sm font-medium text-text-primary",
  // Transparent ::before keeps compact triggers at least size-target-min (44px on touch) without inflating visual height.
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  // transition-control fades overlays and scale without fading the focus ring.
  "transition-control duration-fast ease-standard",
  "motion-safe:active:scale-pressed",
  "outline-hidden hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "disabled:pointer-events-none disabled:text-text-disabled",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary disabled:[&_svg]:text-icon-disabled",
].join(" ")

// Height animates to and from auto where interpolate-size is supported; elsewhere it opens in one step and fades on exit.
const collapsibleContentClassName = [
  "overflow-hidden font-sans text-sm text-text-secondary",
  "[interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter",
  "starting:opacity-0 motion-safe:starting:h-0",
  "data-[state=closed]:animate-exit-collapse",
].join(" ")

// Padding sits inside the animated container so nothing peeks out while height starts or ends at zero.
const collapsibleBodyClassName = "py-sm"

type CollapsibleContextValue = {
  open: boolean
  setOpen: (next: boolean) => void
  disabled: boolean
  contentId: string
  registerId: (id: string | undefined) => void
}

const CollapsibleContext = React.createContext<CollapsibleContextValue | null>(null)

function useCollapsibleContext() {
  const ctx = React.useContext(CollapsibleContext)
  if (!ctx) throw new Error("CollapsibleTrigger and CollapsibleContent must sit inside a Collapsible")
  return ctx
}

// Escaped hyphens/colon keep this media query out of the class scanner, which reads quoted strings.
const REDUCED_MOTION_QUERY = "(prefers\x2dreduced\x2dmotion\x3a reduce)"

// Keeps closing content mounted while CSS exit-collapse runs, and unmounts immediately under reduced motion or no CSS animation.
function usePresence(open: boolean, nodeRef: React.RefObject<HTMLElement | null>) {
  const [mounted, setMounted] = React.useState(open)
  if (open && !mounted) setMounted(true)

  React.useLayoutEffect(() => {
    if (open || !mounted) return
    const node = nodeRef.current
    const reduced = typeof window !== "undefined" && window.matchMedia?.(REDUCED_MOTION_QUERY).matches
    const animation = node ? getComputedStyle(node).animationName : ""
    if (!node || reduced || !animation || animation === "none") {
      setMounted(false)
      return
    }
    const done = (event: AnimationEvent) => {
      if (event.target === node) setMounted(false)
    }
    node.addEventListener("animationend", done)
    node.addEventListener("animationcancel", done)
    return () => {
      node.removeEventListener("animationend", done)
      node.removeEventListener("animationcancel", done)
    }
  }, [open, mounted, nodeRef])

  return mounted
}

function mergeRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node)
      else if (ref) (ref as React.RefObject<T | null>).current = node
    }
  }
}

type CollapsibleProps = Omit<React.ComponentProps<"div">, "defaultValue"> & {
  /** Controlled open state. Pair with onOpenChange. */
  open?: boolean
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean
  /** Called with the next open state when the trigger is activated. */
  onOpenChange?: (open: boolean) => void
  /** Prevents opening or closing the section. */
  disabled?: boolean
}

function Collapsible({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  className,
  children,
  ...props
}: CollapsibleProps) {
  const generatedId = React.useId()
  const [customId, setCustomId] = React.useState<string | undefined>(undefined)
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  })
  const contentId = customId ?? generatedId

  const value = React.useMemo<CollapsibleContextValue>(
    () => ({
      open,
      setOpen,
      disabled,
      contentId,
      registerId: setCustomId,
    }),
    [open, setOpen, disabled, contentId]
  )

  return (
    <CollapsibleContext.Provider value={value}>
      <div
        data-slot="collapsible"
        data-state={open ? "open" : "closed"}
        data-disabled={disabled || undefined}
        className={cn(collapsibleClassName, className)}
        {...props}
      >
        {children}
      </div>
    </CollapsibleContext.Provider>
  )
}

type CollapsibleTriggerProps = React.ComponentProps<"button">

// Registers the section by its trigger: open, and expand, collapse and toggle actions that press the trigger.
function CollapsibleTrigger({
  className,
  disabled: disabledProp,
  type,
  onClick,
  children,
  ref,
  ...props
}: CollapsibleTriggerProps) {
  const { open, setOpen, disabled: contextDisabled, contentId } = useCollapsibleContext()
  const disabled = Boolean(disabledProp || contextDisabled)
  const triggerRef = React.useRef<HTMLButtonElement | null>(null)
  const press = () => {
    if (triggerRef.current) pressElement(triggerRef.current)
  }
  useAgentControl({
    kind: "collapsible",
    element: () => triggerRef.current,
    state: () => ({ open }),
    actions: {
      expand: () => {
        if (!open) press()
      },
      collapse: () => {
        if (open) press()
      },
      toggle: press,
    },
  })

  return (
    <button
      ref={mergeRefs(triggerRef, ref)}
      // Default to type="button" so a trigger inside a form never submits it by accident.
      type={type ?? "button"}
      data-slot="collapsible-trigger"
      data-state={open ? "open" : "closed"}
      data-disabled={disabled || undefined}
      aria-expanded={open}
      aria-controls={contentId}
      disabled={disabled}
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented || disabled) return
        setOpen(!open)
      }}
      className={cn(collapsibleTriggerClassName, className)}
      {...props}
    >
      {children}
    </button>
  )
}

type CollapsibleContentProps = React.ComponentProps<"div"> & {
  /** Keep the content mounted in the DOM when closed. */
  forceMount?: boolean
}

function CollapsibleContent({
  id,
  forceMount = false,
  className,
  children,
  ref,
  ...props
}: CollapsibleContentProps) {
  const { open, disabled, contentId, registerId } = useCollapsibleContext()
  const innerRef = React.useRef<HTMLDivElement | null>(null)
  const mounted = usePresence(open, innerRef)

  React.useLayoutEffect(() => {
    if (id === undefined) return
    registerId(id)
    return () => registerId(undefined)
  }, [id, registerId])

  if (!mounted && !forceMount) return null

  return (
    <div
      ref={mergeRefs(innerRef, ref)}
      id={id ?? contentId}
      data-slot="collapsible-content"
      data-state={open ? "open" : "closed"}
      data-disabled={disabled || undefined}
      hidden={!mounted && forceMount ? true : undefined}
      className={collapsibleContentClassName}
      {...props}
    >
      <div data-slot="collapsible-body" className={cn(collapsibleBodyClassName, className)}>
        {children}
      </div>
    </div>
  )
}

export {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  collapsibleBodyClassName,
  collapsibleClassName,
  collapsibleContentClassName,
  collapsibleTriggerClassName,
  type CollapsibleContentProps,
  type CollapsibleProps,
  type CollapsibleTriggerProps,
}
