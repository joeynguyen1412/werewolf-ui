"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { IconChevronRight, IconList, IconPalette } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import { Sheet, SheetDescription, SheetTrigger } from "@/registry/werewolf/ui/sheet"
import { LinkPending } from "@/components/nav-pending"
import type { Dictionary } from "@/lib/dictionaries"
import { localePath, parsePathname, writeLangCookie, type Lang } from "@/lib/i18n"
import { publicPath } from "@/lib/site-zone"
import { LanguageSwitch } from "./language-switch"
import { LogoMark } from "./logo-mark"
import { MobileSheetContent } from "./mobile-sheet"
import { siteLinks } from "./site-nav"
import { ThemePanel } from "./theme-panel"
import { ThemeSwitch } from "./theme-switch"

const rowClassName = [
  "flex h-element-lg w-full items-center gap-sm rounded-element px-md font-sans text-md text-text-primary",
  "transition-control duration-fast ease-standard",
  "outline-hidden hover:overlay-hover focus-visible:focus-ring",
].join(" ")

/**
 * The site menu below md: a bottom sheet with the main links, the mode, the theme and the language, and Get started
 * pinned at the bottom. Theme closes the menu and opens the theme sheet in its place, so two sheets never stack.
 */
export function MobileMenu({ lang, dict }: { lang: Lang; dict: Dictionary }) {
  const [open, setOpen] = React.useState(false)
  const [themeOpen, setThemeOpen] = React.useState(false)
  // The theme sheet mounts on first use, then stays so it can animate out.
  const [themeUsed, setThemeUsed] = React.useState(false)
  const pathname = usePathname()
  const { path } = parsePathname(publicPath(pathname ?? "/"))
  const trigger = React.useRef<HTMLButtonElement>(null)

  React.useEffect(() => setOpen(false), [pathname])

  const openTheme = () => {
    setOpen(false)
    setThemeUsed(true)
    setThemeOpen(true)
  }

  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button ref={trigger} variant="ghost" iconOnly aria-label={dict.site.openNavigation} className="md:hidden">
            <IconList size={16} />
          </Button>
        </SheetTrigger>
        <MobileSheetContent
          data-slot="mobile-menu"
          title={dict.site.name}
          titleStart={<LogoMark />}
          closeLabel={dict.site.closeNavigation}
          className="font-sans [&_[data-slot=sheet-title]]:font-mono [&_[data-slot=sheet-title]]:text-sm"
          onCloseAutoFocus={(event) => {
            // Handing over to the theme sheet: that sheet takes focus, not the menu button.
            if (themeOpen) event.preventDefault()
          }}
          footer={
            <Button asChild variant="glossy" size="lg" className="w-full" onClick={() => setOpen(false)}>
              <Link href={localePath(lang, "/docs/installation")}>{dict.header.getStarted}</Link>
            </Button>
          }
        >
          <SheetDescription className="sr-only">{dict.site.mainNavigation}</SheetDescription>
          <nav aria-label={dict.site.mainNavigation}>
            <ul className="flex flex-col gap-xs">
              {siteLinks(lang, dict.header).map((link) => {
                const current = path === link.match || path.startsWith(`${link.match}/`)
                const content = (
                  <>
                    <span className="flex-1">{link.label}</span>
                    <IconChevronRight size={16} aria-hidden className="text-icon-secondary rtl:rotate-180" />
                  </>
                )
                return (
                  <li key={link.path}>
                    {link.zone ? (
                      <a
                        href={link.path}
                        className={rowClassName}
                        onClick={() => {
                          writeLangCookie(lang)
                          setOpen(false)
                        }}
                      >
                        {content}
                      </a>
                    ) : (
                      <Link
                        href={localePath(lang, link.path)}
                        aria-current={current ? "page" : undefined}
                        className={cn(rowClassName, "relative aria-[current=page]:bg-background-sunken aria-[current=page]:font-medium")}
                        onClick={() => setOpen(false)}
                      >
                        {content}
                        <LinkPending href={localePath(lang, link.path)} />
                      </Link>
                    )}
                  </li>
                )
              })}
            </ul>
          </nav>

          <div data-slot="mobile-menu-prefs" className="flex flex-col gap-xs border-t border-border pt-lg">
            <div className="flex min-h-element-lg items-center justify-between gap-md ps-md">
              <span className="text-sm text-text-secondary">{dict.header.mode}</span>
              <ThemeSwitch dict={dict.header} />
            </div>
            <div className="flex min-h-element-lg items-center justify-between gap-md ps-md">
              <span className="text-sm text-text-secondary">{dict.header.language}</span>
              <LanguageSwitch lang={lang} dict={dict.header} />
            </div>
            <button type="button" data-slot="mobile-menu-theme" className={rowClassName} onClick={openTheme}>
              <IconPalette size={16} aria-hidden className="text-icon-secondary" />
              <span className="flex-1 text-start">{dict.theme.trigger}</span>
              <span className="text-sm text-text-secondary">{dict.theme.customize}</span>
              <IconChevronRight size={16} aria-hidden className="text-icon-secondary rtl:rotate-180" />
            </button>
          </div>
        </MobileSheetContent>
      </Sheet>
      {themeUsed && <ThemePanel dict={dict} trigger="none" open={themeOpen} onOpenChange={setThemeOpen} />}
    </>
  )
}
