"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { IconList } from "@tabler/icons-react"

import { Button } from "@/registry/werewolf/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/registry/werewolf/ui/sheet"
import type { Dictionary } from "@/lib/dictionaries"
import { localePath, type Lang } from "@/lib/i18n"
import { PrefsRow } from "./prefs-row"
import { SiteNav } from "./site-nav"

export function MobileMenu({ lang, dict }: { lang: Lang; dict: Dictionary }) {
  const [open, setOpen] = React.useState(false)
  const pathname = usePathname()

  React.useEffect(() => setOpen(false), [pathname])

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" iconOnly aria-label={dict.site.openNavigation} className="md:hidden">
          <IconList size={16} />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" size="sm" className="z-popover w-panel-popover">
        <SheetTitle>{dict.site.name}</SheetTitle>
        <SheetDescription className="sr-only">{dict.site.mainNavigation}</SheetDescription>
        <SiteNav lang={lang} dict={dict.header} label={dict.site.mainNavigation} onNavigate={() => setOpen(false)} />
        <PrefsRow lang={lang} dict={dict} />
        <Button asChild variant="glossy" onClick={() => setOpen(false)}>
          <Link href={localePath(lang, "/docs/installation")}>{dict.header.getStarted}</Link>
        </Button>
      </SheetContent>
    </Sheet>
  )
}
