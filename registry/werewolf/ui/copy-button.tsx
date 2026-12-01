"use client"

import * as React from "react"
import { IconCheck, IconCopy } from "@tabler/icons-react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/copy-button.spec.json. Ghost, secondary or soft button that copies a string to the
// clipboard, fades and shrinks IconCopy while IconCheck draws its stroke in place, and announces the copied state politely.
const copyButtonVariants = cva(
  [
    "relative inline-flex shrink-0 items-center justify-center whitespace-nowrap select-none",
    "rounded-element border border-transparent font-sans font-medium",
    // Transparent ::before keeps compact controls at least size-target-min (44px on touch) without inflating visual size.
    "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
    // transition-control fades hover/pressed overlays and scale without fading the focus ring.
    "transition-control duration-fast ease-standard",
    "motion-safe:active:scale-pressed",
    "outline-hidden focus-visible:focus-ring",
    "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:shadow-none disabled:text-text-disabled disabled:[&_svg]:text-icon-disabled",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
    "data-copied:[&_[data-slot=copy-button-check]]:text-text-success data-copied:hover:[&_[data-slot=copy-button-check]]:text-text-success",
  ],
  {
    variants: {
      variant: {
        ghost:
          "bg-transparent text-text-secondary [&_svg]:text-icon-secondary hover:overlay-hover hover:text-text-primary hover:[&_svg]:text-icon-primary active:overlay-pressed",
        secondary:
          "border-border bg-background-raised shadow-low text-text-primary [&_svg]:text-icon-secondary hover:overlay-hover active:overlay-pressed",
        soft: "bg-accent-muted text-text-on-muted [&_svg]:text-text-on-muted hover:overlay-hover active:overlay-pressed",
      },
      size: {
        sm: "h-element-sm gap-xs px-md text-sm [&_svg:not([class*='size-'])]:size-icon-md",
        md: "h-element-md gap-sm px-md text-sm [&_svg:not([class*='size-'])]:size-icon-md",
        lg: "h-element-lg gap-sm px-lg text-sm [&_svg:not([class*='size-'])]:size-icon-md",
        xl: "h-element-xl gap-sm px-xl text-md [&_svg:not([class*='size-'])]:size-icon-lg",
      },
      iconOnly: {
        true: "aspect-square px-0",
        false: "",
      },
    },
    defaultVariants: {
      variant: "ghost",
      size: "md",
      iconOnly: true,
    },
  }
)

const ICON_SIZE = { sm: 16, md: 16, lg: 16, xl: 20 } as const

type CopyButtonProps = Omit<React.ComponentProps<"button">, "value" | "onCopy" | "children"> &
  Omit<VariantProps<typeof copyButtonVariants>, "iconOnly"> & {
    /** Plain text written to the clipboard when pressed. */
    value: string
    /** Idle label: used as aria-label when iconOnly, or shown beside the icon otherwise. Default "Copy". */
    label?: string
    /** Label shown and announced politely after copying. Default "Copied". */
    copiedLabel?: string
    /** Visual style of the button. Default "ghost". */
    variant?: "ghost" | "secondary" | "soft"
    /** Button size step. Default "md". */
    size?: "sm" | "md" | "lg" | "xl"
    /** Square icon-only button by default; pass false to show the text label beside the icon. */
    iconOnly?: boolean
    /** Duration in ms before returning from copied to idle. Default 2000. */
    timeout?: number
    /** Called with the copied value after clipboard write succeeds. */
    onCopy?: (value: string) => void
  }

function CopyButton({
  value,
  label = "Copy",
  copiedLabel = "Copied",
  size = "md",
  variant = "ghost",
  iconOnly = true,
  timeout = 2000,
  disabled = false,
  onCopy,
  type,
  onClick,
  className,
  "aria-label": ariaLabelProp,
  ...props
}: CopyButtonProps) {
  const s = size ?? "md"
  const iconSize = ICON_SIZE[s]
  const [copied, setCopied] = React.useState(false)
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  React.useEffect(() => () => clearTimeout(timer.current), [])

  const handleClick = async (event: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(event)
    if (event.defaultPrevented || disabled) return
    const write = navigator.clipboard?.writeText
    if (!write) return
    try {
      await write.call(navigator.clipboard, value)
      setCopied(true)
      onCopy?.(value)
      clearTimeout(timer.current)
      if (timeout > 0) {
        timer.current = setTimeout(() => setCopied(false), timeout)
      }
    } catch {
      // Blocked clipboard permissions must not report a false copied state.
    }
  }

  const idleName = ariaLabelProp ?? label
  const accessibleName = copied ? copiedLabel : idleName

  return (
    <button
      // Default to type="button" so a copy button inside a form never submits it by accident.
      type={type ?? "button"}
      data-slot="copy-button"
      data-variant={variant}
      data-size={s}
      data-icon-only={iconOnly || undefined}
      data-copied={copied || undefined}
      aria-label={accessibleName}
      disabled={disabled}
      onClick={handleClick}
      className={cn(copyButtonVariants({ variant, size: s, iconOnly }), className)}
      {...props}
    >
      {/* Both marks stay mounted in one cell so the copy icon can shrink and fade while the check draws, and a reverse
          does not remount a half-drawn stroke. */}
      <span data-slot="copy-button-icon" aria-hidden="true" className="grid *:col-start-1 *:row-start-1">
        <IconCopy
          data-slot="copy-button-copy"
          size={iconSize}
          className={cn(
            "origin-center transition-opacity duration-fast ease-standard motion-safe:transition-[opacity,scale]",
            copied && "opacity-0 motion-safe:icon-leave-scale"
          )}
        />
        <IconCheck
          data-slot="copy-button-check"
          data-copied={copied || undefined}
          size={iconSize}
          className={cn("icon-check-draw transition-opacity duration-fast ease-standard", !copied && "opacity-0")}
        />
      </span>
      {!iconOnly && (
        <span
          data-slot="copy-button-label"
          aria-hidden="true"
          className="grid *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard"
        >
          <span className={cn(copied && "opacity-0")}>{label}</span>
          <span className={cn(!copied && "opacity-0")}>{copiedLabel}</span>
        </span>
      )}
      <span data-slot="copy-button-status" role="status" className="sr-only">
        {copied ? copiedLabel : ""}
      </span>
    </button>
  )
}

export { CopyButton, copyButtonVariants, type CopyButtonProps }
