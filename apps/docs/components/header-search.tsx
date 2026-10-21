"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { IconSearch } from "@tabler/icons-react"

import { Button } from "@/registry/werewolf/ui/button"
import { Kbd } from "@/registry/werewolf/ui/kbd"
import type { Dictionary } from "@/lib/dictionaries"
import type { Lang } from "@/lib/i18n"
import { navFor } from "@/lib/nav"
import { SearchPalette, type SearchPaletteGroup } from "@/components/search-palette"

export function searchGroups(lang: Lang, dict: Dictionary): SearchPaletteGroup[] {
  return [...navFor(lang, dict), ...navFor(lang, dict, "components")].map((group) => ({
    label: group.label,
    items: group.items.map((item) => ({ title: item.title, href: item.href })),
  }))
}

export function HeaderSearch({ groups, labels }: { groups: SearchPaletteGroup[]; labels: Dictionary["search"] }) {
  const [open, setOpen] = React.useState(false)
  const router = useRouter()

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return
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
        variant="secondary"
        size="md"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={labels.title}
        className="justify-between gap-sm font-normal text-text-secondary max-md:size-element-md max-md:px-0 md:w-56"
      >
        <span className="flex min-w-0 items-center gap-sm">
          <IconSearch size={16} aria-hidden />
          <span className="hidden md:inline">{labels.trigger}</span>
        </span>
        <Kbd size="sm" className="hidden lg:inline-flex">⌘K</Kbd>
      </Button>
      <SearchPalette
        open={open}
        onOpenChange={setOpen}
        groups={groups}
        labels={labels}
        onSelect={(href) => {
          setOpen(false)
          router.push(href)
        }}
      />
    </>
  )
}
