"use client"

import * as React from "react"
import { IconX } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import { SheetClose, SheetContent, SheetTitle, type SheetContentProps } from "@/registry/werewolf/ui/sheet"

// Release closes past this many pixels, past a quarter of the sheet, or on a quick downward flick (sheet.spec.json,
// swipeToDismiss).
const CLOSE_DISTANCE = 80
const CLOSE_SPEED = 0.5

/**
 * The docs site's bottom sheet below md: a handle, a header with the title and a close button that stays put while
 * the body scrolls, and drag down on the handle or header to close. Opens as tall as its content, up to the screen
 * less the header gap. One sheet is open at a time: a sheet that opens another closes itself first.
 */
export function MobileSheetContent({
  title,
  titleStart,
  closeLabel,
  footer,
  footerClassName,
  className,
  bodyClassName,
  children,
  ...props
}: Omit<SheetContentProps, "side" | "size" | "showCloseButton" | "swipeToDismiss" | "title"> & {
  title: React.ReactNode
  /** Shown before the title, such as the logo. */
  titleStart?: React.ReactNode
  closeLabel: string
  /** Pinned under the body, such as the main action. */
  footer?: React.ReactNode
  /** Classes for the footer row, such as one that hides it with its only action. */
  footerClassName?: string
  bodyClassName?: string
}) {
  const sheet = React.useRef<HTMLDivElement>(null)
  const close = React.useRef<HTMLButtonElement>(null)
  const drag = React.useRef<{ id: number; y: number; t: number; dy: number; speed: number } | null>(null)

  const setOffset = (dy: number, animate: boolean) => {
    const el = sheet.current
    if (!el) return
    el.style.transition = animate ? "" : "none"
    el.style.translate = dy ? `0 ${dy}px` : ""
  }

  const onPointerDown = (event: React.PointerEvent) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest("button, a, input, [role=tab]")) return
    drag.current = { id: event.pointerId, y: event.clientY, t: event.timeStamp, dy: 0, speed: 0 }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const onPointerMove = (event: React.PointerEvent) => {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    const raw = event.clientY - d.y
    // Upward drags meet resistance and never grow the sheet.
    const dy = raw < 0 ? -Math.sqrt(-raw) : raw
    const dt = Math.max(1, event.timeStamp - d.t)
    d.speed = (dy - d.dy) / dt
    d.dy = dy
    d.t = event.timeStamp
    setOffset(Math.max(dy, -8), false)
  }
  const onPointerEnd = (event: React.PointerEvent) => {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    drag.current = null
    const height = sheet.current?.offsetHeight ?? 0
    if (event.type === "pointerup" && (d.dy > CLOSE_DISTANCE || d.dy > height / 4 || d.speed >= CLOSE_SPEED)) {
      // The exit animation slides on from where the finger left the sheet.
      if (sheet.current) sheet.current.style.transition = ""
      close.current?.click()
    } else {
      setOffset(0, true)
    }
  }

  return (
    <SheetContent
      ref={sheet}
      side="bottom"
      size="lg"
      showCloseButton={false}
      // This sheet draws its own handle and drag in the header, next to its close button.
      swipeToDismiss={false}
      className={cn(
        "max-h-[calc(100dvh-var(--spacing-3xl))] gap-0 overflow-hidden p-0 ease-standard",
        className
      )}
      {...props}
    >
      <div
        data-slot="mobile-sheet-header"
        className="shrink-0 cursor-grab touch-none select-none pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] pr-[calc(var(--spacing-md)+var(--spacing-safe-right))] pt-xs pb-md active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <div className="pt-2xs">
          <div aria-hidden data-slot="mobile-sheet-handle" className="mx-auto mb-sm h-(--spacing-xs) w-11 rounded-full bg-(--color-border-strong)" />
        </div>
        <div className="flex min-h-element-md items-center gap-sm">
          {titleStart}
          <SheetTitle className="min-w-0 flex-1 truncate">{title}</SheetTitle>
          <SheetClose asChild>
            <Button ref={close} variant="ghost" size="md" iconOnly aria-label={closeLabel} data-slot="mobile-sheet-close">
              <IconX size={16} aria-hidden />
            </Button>
          </SheetClose>
        </div>
      </div>
      <div
        data-slot="mobile-sheet-body"
        className={cn(
          "flex min-h-0 flex-1 flex-col gap-lg overflow-y-auto overscroll-contain",
          "pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] pr-[calc(var(--spacing-xl)+var(--spacing-safe-right))]",
          footer ? "pb-lg" : "pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))]",
          bodyClassName
        )}
      >
        {children}
      </div>
      {footer && (
        <div
          data-slot="mobile-sheet-footer"
          className={cn(
            "shrink-0 border-t border-border pt-md pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] pr-[calc(var(--spacing-xl)+var(--spacing-safe-right))] pb-[calc(var(--spacing-md)+var(--spacing-safe-bottom))]",
            footerClassName
          )}
        >
          {footer}
        </div>
      )}
    </SheetContent>
  )
}
