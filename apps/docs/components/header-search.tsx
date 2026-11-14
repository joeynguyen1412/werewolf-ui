"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { IconSearch } from "@tabler/icons-react"

import { Button } from "@/registry/werewolf/ui/button"
import type { Dictionary } from "@/lib/dictionaries"
import { SearchPalette, type SearchPaletteGroup } from "@/components/search-palette"

export function HeaderSearch({ groups, labels }: { groups: SearchPaletteGroup[]; labels: Dictionary["search"] }) {
  const [open, setOpen] = React.useState(false)
  const router = useRouter()

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key?.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey)
        return
      const target = event.target
      if (target instanceof HTMLElement || target instanceof SVGElement) {
        const field = target.closest("input, textarea, select, [contenteditable]")
        if (field && !(field.getAttribute("role") === "combobox" && field.closest('[data-slot="command"]'))) return
      }
      event.preventDefault()
      setOpen(true)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  return (
    <>
      <Button
        data-slot="header-search"
        variant="ghost"
        size="md"
        iconOnly
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={labels.title}
      >
        <IconSearch size={16} aria-hidden />
      </Button>
      <SearchPalette
        open={open}
        onOpenChange={setOpen}
        groups={groups}
        labels={labels}
        onSelect={(item) => {
          setOpen(false)
          if (item.external) window.location.assign(item.href)
          else router.push(item.href)
        }}
      />
    </>
  )
}
