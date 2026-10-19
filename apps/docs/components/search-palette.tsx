"use client"

import * as React from "react"

import { Command, CommandGroup, CommandItem, CommandSeparator } from "@/registry/werewolf/ui/command"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/registry/werewolf/ui/dialog"
import { Kbd, KbdGroup } from "@/registry/werewolf/ui/kbd"

/** keywords: more words that find an item, besides its title. */
export type SearchPaletteGroup = { label: string; items: { title: string; href: string; keywords?: string[] }[] }

export type SearchPaletteLabels = {
  title: string
  description: string
  placeholder: string
  empty: string
  /** Footer hints, each read after its keys: "↑ ↓ to navigate", "↵ to open", "Esc to close". */
  navigate: string
  select: string
  close: string
  /** Names for the arrow and Enter keys, so screen readers do not read the symbols. */
  up: string
  down: string
  enter: string
}

// The palette is the inline Command itself (bordered field, group labels, a line between groups) centered as a
// dialog, with a footer that names the keys. The title and description stay for screen readers only: the field and
// the footer say the same on screen. Mirrored in werewolf-pro (apps/preview/components/search-palette.tsx); change
// both together.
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
  onSelect: (href: string) => void
}) {
  const contentRef = React.useRef<HTMLDivElement>(null)
  const returnFocus = React.useRef<HTMLElement | null>(null)
  const composing = React.useRef(false)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Opened from the keyboard many times a day, so it opens and closes at once, with no animation. The field's
        focus ring reaches the panel edge, so the panel does not clip it; the list scrolls on its own. */}
      <DialogContent
        ref={contentRef}
        size="lg"
        showCloseButton={false}
        className="gap-0 overflow-visible rounded-container p-0 transition-none data-[state=closed]:animate-none"
        overlayClassName="transition-none data-[state=closed]:animate-none"
        onCompositionStartCapture={() => { composing.current = true }}
        onCompositionEndCapture={() => { composing.current = false }}
        onEscapeKeyDown={(event) => {
          // Escape ends an input method composition first; only the next one closes the palette.
          if (composing.current || event.isComposing || event.keyCode === 229) event.preventDefault()
        }}
        onOpenAutoFocus={(event) => {
          composing.current = false
          returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
          contentRef.current?.querySelector<HTMLInputElement>('[data-slot="command-input"]')?.focus()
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
        <Command
          label={labels.title}
          placeholder={labels.placeholder}
          emptyText={labels.empty}
          className="rounded-none border-0 bg-transparent"
        >
          {groups.flatMap((group, index) => [
            index > 0 && <CommandSeparator key={`separator-${group.label}`} />,
            <CommandGroup key={group.label} heading={group.label}>
              {group.items.map((item) => (
                <CommandItem key={item.href} value={item.href} keywords={[item.title, ...(item.keywords ?? [])]} onSelect={() => onSelect(item.href)}>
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
      className="flex flex-wrap items-center gap-x-lg gap-y-xs border-t border-border px-md py-sm text-xs text-text-secondary"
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
