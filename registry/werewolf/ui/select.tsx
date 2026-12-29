"use client"

import * as React from "react"
import * as SelectPrimitive from "@radix-ui/react-select"
import { IconChevronDown, IconChevronUp, IconCheck, IconSelector } from "@tabler/icons-react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  composeRefs,
  textContentOf,
  useAgentSelect,
  type AgentSelectBridge,
} from "@/registry/werewolf/lib/agent-control"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldFocusClassName,
  fieldDisabledClassName,
} from "@/registry/werewolf/lib/field-surface"

// Token bindings mirror components/select.spec.json. The trigger shares Input's fill, border and sizes.
const selectTriggerVariants = cva(
  [
    "relative flex w-full min-w-0 items-center justify-between gap-sm",
    "rounded-element",
    fieldSurfaceClassName,
    "font-sans text-input text-text-primary",
    // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    "outline-hidden",
    fieldHoverClassName,
    fieldFocusClassName,
    "data-placeholder:text-text-secondary",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary",
    // sm is 28px; the hit area keeps it a 44px target on touch without changing its look.
    "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
    fieldDisabledClassName,
    "disabled:[&_svg]:text-icon-disabled",
    "aria-invalid:border-border-danger",
  ],
  {
    variants: {
      size: {
        sm: "h-element-sm px-md",
        md: "h-element-md px-md",
        lg: "h-element-lg px-md",
        xl: "h-element-xl px-lg",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
)

const selectContentClassName = [
  "relative z-popover overflow-hidden",
  "rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xs font-sans text-text-primary shadow-med",
  // Fades and scales in on open, only when the user allows motion; otherwise it fades in. The Select list closes at
  // once: its primitive removes it without waiting for an animation. Combobox reuses these classes in a popover,
  // which does wait, so there it leaves the same way it came, faster, and grows from the edge facing the field.
  "transition-[scale,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:scale-95",
  "data-[state=closed]:animate-exit-scale",
  "data-[side=bottom]:origin-top data-[side=top]:origin-bottom data-[side=left]:origin-right data-[side=right]:origin-left",
].join(" ")

const selectItemClassName = [
  "flex h-element-md w-full cursor-default items-center justify-between gap-sm select-none",
  "rounded-item px-sm text-sm text-text-primary",
  "outline-hidden data-highlighted:overlay-hover",
].join(" ")

const selectIndicatorClassName = "flex items-center text-icon-primary"

// The heading of a group of options: one step smaller than an option, secondary text, the same inline padding so the
// two line up. Not focusable; the group is labelled by it.
const selectLabelClassName = "flex h-element-sm items-center px-sm text-xs font-medium text-text-secondary"

// A line between groups, across the full list: -mx-xs cancels the list padding.
const selectSeparatorClassName = "-mx-xs my-xs border-t border-border"

// Only rendered while options are out of view above or below.
const selectScrollButtonClassName = "flex cursor-default items-center justify-center py-xs text-icon-secondary"

const SelectAgentContext = React.createContext<{
  agent: AgentSelectBridge
  triggerRef: React.RefObject<HTMLButtonElement | null>
  close: () => void
} | null>(null)

// A finger's click comes after it lifts, so keep the page blocked until click, pointercancel or 400ms after pointerup.
function closeAfterTouch(close: () => void) {
  const types = ["click", "pointerup", "pointercancel", "pointerdown", "keydown"]
  let timer: ReturnType<typeof setTimeout> | undefined
  const cancel = () => {
    clearTimeout(timer)
    for (const type of types) window.removeEventListener(type, done, true)
  }
  const done = (event?: Event) => {
    if (event?.type === "pointerup") return void (timer = setTimeout(done, 400))
    if (event?.type === "pointerdown" && (event as PointerEvent).isPrimary === false) return
    cancel()
    if (event?.type !== "pointerdown" && event?.type !== "keydown") close()
  }
  for (const type of types) window.addEventListener(type, done, true)
  return cancel
}

function Select(selectProps: React.ComponentProps<typeof SelectPrimitive.Root>) {
  const {
    value: valueProp,
    defaultValue,
    onValueChange,
    open: openProp,
    defaultOpen,
    onOpenChange,
    required,
    children,
    ...props
  } = selectProps
  const controlled =
    valueProp !== undefined ||
    (Object.prototype.hasOwnProperty.call(selectProps, "value") && defaultValue === undefined)
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue)
  const currentValue = controlled ? valueProp : uncontrolled

  const openControlled = openProp !== undefined
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen ?? false)
  const currentOpen = openControlled ? openProp : uncontrolledOpen

  const triggerRef = React.useRef<HTMLButtonElement>(null)

  const commitValue = (next: string) => {
    if (!controlled) setUncontrolled(next)
    if (next !== currentValue) onValueChange?.(next)
  }

  const handleOpenChange = (next: boolean) => {
    if (!openControlled) setUncontrolledOpen(next)
    onOpenChange?.(next)
  }

  const agent = useAgentSelect({
    triggerRef,
    value: currentValue,
    required,
    onSelect: (next) => {
      commitValue(next)
      if (currentOpen) handleOpenChange(false)
    },
  })

  const context = React.useMemo(() => ({ agent, triggerRef, close: () => handleOpenChange(false) }), [agent])

  return (
    <SelectAgentContext.Provider value={context}>
      <SelectPrimitive.Root
        data-slot="select"
        {...props}
        required={required}
        value={currentValue ?? ""}
        onValueChange={commitValue}
        open={currentOpen}
        onOpenChange={handleOpenChange}
      >
        {children}
      </SelectPrimitive.Root>
    </SelectAgentContext.Provider>
  )
}

// The primitive drops className, so the classes go on a wrapper: a long value ends in an ellipsis on one line instead
// of wrapping inside a narrow trigger.
function SelectValue({ className, placeholder, ...props }: React.ComponentProps<typeof SelectPrimitive.Value>) {
  const agentContext = React.useContext(SelectAgentContext)
  const placeholderText = textContentOf(placeholder).replace(/\s+/g, " ").trim()
  React.useLayoutEffect(() => {
    if (!agentContext || !placeholderText) return
    return agentContext.agent.registerPlaceholder(placeholderText)
  }, [agentContext, placeholderText])
  return (
    <span data-slot="select-value" className={cn("min-w-0 truncate", className)}>
      <SelectPrimitive.Value placeholder={placeholder} {...props} />
    </span>
  )
}

// The leading icon sits with the value on the start side: 16px in sm, md and lg, 20px in xl, like Input.
// gap-xs between icon and value in sm, gap-sm from md up (DESIGN.md icon gaps).
const selectLeadingClassName = "flex min-w-0 flex-1 items-center"
const selectLeadingGaps = { sm: "gap-xs", md: "gap-sm", lg: "gap-sm", xl: "gap-sm" } as const
const selectLeadingIconSizes = {
  sm: "[&_svg:not([class*='size-'])]:size-icon-md",
  md: "[&_svg:not([class*='size-'])]:size-icon-md",
  lg: "[&_svg:not([class*='size-'])]:size-icon-md",
  xl: "[&_svg:not([class*='size-'])]:size-icon-lg",
} as const

type SelectTriggerProps = React.ComponentProps<typeof SelectPrimitive.Trigger> &
  VariantProps<typeof selectTriggerVariants> & {
    /** A decorative icon before the value (a globe for language). Hidden from screen readers. */
    leadingIcon?: React.ReactNode
    /** Marks the value as wrong: sets aria-invalid, which draws the danger border. Pair it with an error message. */
    invalid?: boolean
  }

function SelectTrigger({
  className,
  size = "md",
  leadingIcon,
  invalid,
  "aria-invalid": ariaInvalid,
  children,
  ref,
  ...props
}: SelectTriggerProps) {
  const agentContext = React.useContext(SelectAgentContext)
  const setRefs = React.useMemo(() => composeRefs(agentContext?.triggerRef, ref), [agentContext?.triggerRef, ref])
  return (
    <SelectPrimitive.Trigger
      ref={setRefs}
      data-slot="select-trigger"
      data-size={size}
      className={cn(selectTriggerVariants({ size }), className)}
      {...props}
      aria-invalid={invalid ? true : ariaInvalid}
    >
      {leadingIcon ? (
        <span className={cn(selectLeadingClassName, selectLeadingGaps[size ?? "md"])}>
          <span
            data-slot="select-leading-icon"
            aria-hidden="true"
            className={cn("flex shrink-0", selectLeadingIconSizes[size ?? "md"])}
          >
            {leadingIcon}
          </span>
          {children}
        </span>
      ) : (
        children
      )}
      <SelectPrimitive.Icon asChild>
        {/* DESIGN.md 9.1: 16px in sm, md and lg controls, 20px in xl. */}
        <IconSelector size={size === "xl" ? 20 : 16} />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
}

// The list opens over the trigger with the current option aligned to it, at least as wide as the trigger.
function SelectContent({
  className,
  children,
  onPointerDownOutside,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  const agentContext = React.useContext(SelectAgentContext)
  const cancelTouchRef = React.useRef<(() => void) | null>(null)

  React.useEffect(() => () => cancelTouchRef.current?.(), [])

  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        className={cn(selectContentClassName, className)}
        {...props}
        onPointerDownOutside={(event) => {
          onPointerDownOutside?.(event)
          if (event.defaultPrevented || (event.detail.originalEvent as PointerEvent).pointerType !== "touch") return
          // Modal blocks body pointers, so defer closing until touch ends; otherwise long-press clicks leak through.
          event.preventDefault()
          cancelTouchRef.current?.()
          cancelTouchRef.current = closeAfterTouch(() => agentContext?.close())
        }}
      >
        <SelectPrimitive.ScrollUpButton data-slot="select-scroll-up" className={selectScrollButtonClassName}>
          <IconChevronUp size={16} />
        </SelectPrimitive.ScrollUpButton>
        <SelectPrimitive.Viewport>{children}</SelectPrimitive.Viewport>
        <SelectPrimitive.ScrollDownButton data-slot="select-scroll-down" className={selectScrollButtonClassName}>
          <IconChevronDown size={16} />
        </SelectPrimitive.ScrollDownButton>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
}

// Options under one heading. role="group", labelled by the SelectLabel inside it.
function SelectGroup({ ...props }: React.ComponentProps<typeof SelectPrimitive.Group>) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />
}

function SelectLabel({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Label>) {
  return <SelectPrimitive.Label data-slot="select-label" className={cn(selectLabelClassName, className)} {...props} />
}

// Decorative (aria-hidden): the groups already tell assistive tech where one set of options ends.
function SelectSeparator({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return <SelectPrimitive.Separator data-slot="select-separator" className={cn(selectSeparatorClassName, className)} {...props} />
}

function SelectItem({ className, children, ref, ...props }: React.ComponentProps<typeof SelectPrimitive.Item>) {
  const itemRef = React.useRef<HTMLDivElement>(null)
  const setRefs = React.useMemo(() => composeRefs(itemRef, ref), [ref])
  const agentContext = React.useContext(SelectAgentContext)
  React.useLayoutEffect(() => {
    if (!agentContext) return
    return agentContext.agent.registerItem({
      value: props.value,
      disabled: Boolean(props.disabled),
      element: () => itemRef.current,
      label: () => (props.textValue ?? itemRef.current?.textContent ?? "").replace(/\s+/g, " ").trim(),
    })
  }, [agentContext, props.value, props.disabled, props.textValue])
  return (
    <SelectPrimitive.Item ref={setRefs} data-slot="select-item" className={cn(selectItemClassName, className)} {...props}>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator data-slot="select-indicator" className={selectIndicatorClassName}>
        <IconCheck size={16} />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  )
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  selectContentClassName,
  selectIndicatorClassName,
  selectItemClassName,
  selectLabelClassName,
  selectLeadingIconSizes,
  selectScrollButtonClassName,
  selectSeparatorClassName,
  selectTriggerVariants,
  type SelectTriggerProps,
}
