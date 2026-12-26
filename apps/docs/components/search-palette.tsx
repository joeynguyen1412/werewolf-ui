"use client"

import * as React from "react"
import { IconArrowLeft } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import { Command, CommandGroup, CommandItem, CommandSeparator } from "@/registry/werewolf/ui/command"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/registry/werewolf/ui/dialog"
import { Kbd, KbdGroup } from "@/registry/werewolf/ui/kbd"

/** keywords: more words that find an item, besides its title. */
export type SearchPaletteItem = {
  title: string
  href: string
  keywords?: string[]
  /** A page of the other site (docs or Pro are separate apps behind one domain): opened with a full page load. */
  external?: boolean
}
export type SearchPaletteGroup = { label: string; items: SearchPaletteItem[] }

export type SearchPaletteLabels = {
  title: string
  description: string
  placeholder: string
  empty: string
  /** Footer hints, each read after its keys: "↑ ↓ to navigate", "↵ to open", "Esc to close". */
  navigate: string
  select: string
  close: string
  /** Names the back button of the full-screen search on a phone. */
  back: string
  /** Names for the arrow and Enter keys, so screen readers do not read the symbols. */
  up: string
  down: string
  enter: string
}

// From md the palette is the inline Command itself (bordered field, group labels, a line between groups) centered as a
// dialog, with a footer that names the keys. Below md it is a full-screen page instead: a bar with a back button, the
// field, and a list that takes all the room above the keyboard. The panel follows the visual viewport, because a phone
// keyboard covers the layout viewport without resizing it, and the key hints are hidden, since there is no keyboard
// to press. The title and description stay for screen readers only on desktop: the field and the footer say the same
// on screen. Mirrored in werewolf-pro (apps/preview/components/search-palette.tsx); change both together.
/**
 * The visible part of the screen, as CSS variables for the full-screen layout. A phone keyboard overlays the page and
 * shrinks only the visual viewport, so a panel sized by 100dvh would reach under the keys.
 */
function useVisualViewportBox(active: boolean): React.CSSProperties | undefined {
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      const viewport = active && typeof window !== "undefined" ? window.visualViewport : null
      if (!viewport) return () => {}
      viewport.addEventListener("resize", onChange)
      viewport.addEventListener("scroll", onChange)
      return () => {
        viewport.removeEventListener("resize", onChange)
        viewport.removeEventListener("scroll", onChange)
      }
    },
    [active],
  )
  // One string, so the snapshot is stable between renders while the viewport stays the same.
  const box = React.useSyncExternalStore(subscribe, visualViewportBox, () => "")
  if (!active || !box) return undefined
  const [height, top] = box.split(",")
  return { "--search-height": `${height}px`, "--search-top": `${top}px` } as React.CSSProperties
}

function visualViewportBox() {
  const viewport = window.visualViewport
  return viewport ? `${Math.round(viewport.height)},${Math.round(viewport.offsetTop)}` : ""
}

// Below md: the whole visible screen, no corners or border, a column of bar, field and list.
const fullScreenClassName = [
  "max-md:top-(--search-top,0px) max-md:left-0 max-md:flex max-md:h-(--search-height,100dvh) max-md:max-h-none max-md:w-full max-md:max-w-none",
  "max-md:translate-0 max-md:flex-col max-md:overflow-hidden max-md:rounded-none max-md:border-0 max-md:shadow-none",
  "max-md:pt-safe-top max-md:pl-safe-left max-md:pr-safe-right max-md:pb-safe-bottom",
].join(" ")

// Behind it the scrim is the same solid surface. While the keyboard moves, and in browsers with a bottom toolbar, the
// panel ends a little above the keys, and the page must not flash through that strip.
const fullScreenOverlayClassName = "max-md:bg-background-raised"

// The list fills what the bar and field leave, scrolls inside it, and each row is at least a finger tall.
const fullScreenCommandClassName = [
  // Air between the bar's line and the field, whose focus halo reaches past its edge.
  "max-md:min-h-0 max-md:flex-1 max-md:px-sm max-md:pt-md",
  "max-md:[&_[data-slot=command-list]]:max-h-none max-md:[&_[data-slot=command-list]]:min-h-0 max-md:[&_[data-slot=command-list]]:flex-1",
  "max-md:[&_[data-slot=command-item]]:min-h-(--size-element-lg)",
].join(" ")

export function SearchPalette({
  open,
  onOpenChange,
  groups,
  labels,
  onSelect,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  groups: SearchPaletteGroup[]
  labels: SearchPaletteLabels
  onSelect: (item: SearchPaletteItem) => void
}) {
  const contentRef = React.useRef<HTMLDivElement>(null)
  const returnFocus = React.useRef<HTMLElement | null>(null)
  const composing = React.useRef(false)
  const viewportBox = useVisualViewportBox(open)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Opened from the keyboard many times a day, so it opens and closes at once, with no animation. The field's
        focus ring reaches the panel edge, so the panel does not clip it; the list scrolls on its own. */}
      <DialogContent
        ref={contentRef}
        size="lg"
        showCloseButton={false}
        className={cn("gap-0 overflow-visible rounded-container p-0 transition-none data-[state=closed]:animate-none", fullScreenClassName)}
        style={viewportBox}
        overlayClassName={cn("transition-none data-[state=closed]:animate-none", fullScreenOverlayClassName)}
        onCompositionStartCapture={() => { composing.current = true }}
        onCompositionEndCapture={() => { composing.current = false }}
        onEscapeKeyDown={(event) => {
          // Escape ends an input method composition first; only the next one closes the palette.
          if (composing.current || event.isComposing || event.keyCode === 229) event.preventDefault()
        }}
        onOpenAutoFocus={(event) => {
          composing.current = false
          returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
          contentRef.current?.querySelector<HTMLInputElement>('[data-slot="command-input"]')?.focus({ preventScroll: true })
          event.preventDefault()
        }}
        onCloseAutoFocus={(event) => {
          // Back to the sidebar field, or wherever Cmd/Ctrl+K was pressed.
          if (returnFocus.current?.isConnected) {
            event.preventDefault()
            returnFocus.current.focus()
          }
        }}
      >
        <DialogTitle className="sr-only">{labels.title}</DialogTitle>
        <DialogDescription className="sr-only">{labels.description}</DialogDescription>
        <div data-slot="search-palette-bar" className="flex items-center gap-xs border-b border-border p-xs md:hidden">
          <DialogClose asChild>
            <Button variant="ghost" size="lg" iconOnly aria-label={labels.back}>
              <IconArrowLeft size={16} aria-hidden className="rtl:rotate-180" />
            </Button>
          </DialogClose>
          <span aria-hidden className="text-md font-medium text-text-primary">
            {labels.title}
          </span>
        </div>
        <Command
          label={labels.title}
          placeholder={labels.placeholder}
          emptyText={labels.empty}
          className={cn("rounded-none border-0 bg-transparent", fullScreenCommandClassName)}
        >
          {groups.flatMap((group, index) => [
            index > 0 && <CommandSeparator key={`separator-${group.label}`} />,
            <CommandGroup key={group.label} heading={group.label}>
              {group.items.map((item) => (
                <CommandItem key={item.href} value={item.href} keywords={[item.title, ...(item.keywords ?? [])]} onSelect={() => onSelect(item)}>
                  {item.title}
                </CommandItem>
              ))}
            </CommandGroup>,
          ])}
        </Command>
        <SearchPaletteFooter labels={labels} />
      </DialogContent>
    </Dialog>
  )
}

function SearchPaletteFooter({ labels }: { labels: SearchPaletteLabels }) {
  return (
    <div
      data-slot="search-palette-footer"
      className="flex flex-wrap items-center gap-x-lg gap-y-xs max-md:hidden border-t border-border px-md py-sm text-xs text-text-secondary"
    >
      <span className="inline-flex items-center gap-sm">
        <KbdGroup>
          <Kbd aria-label={labels.up}>↑</Kbd>
          <Kbd aria-label={labels.down}>↓</Kbd>
        </KbdGroup>
        {labels.navigate}
      </span>
      <span className="inline-flex items-center gap-sm">
        <Kbd aria-label={labels.enter}>↵</Kbd>
        {labels.select}
      </span>
      <span className="inline-flex items-center gap-sm">
        <Kbd>Esc</Kbd>
        {labels.close}
      </span>
    </div>
  )
}
