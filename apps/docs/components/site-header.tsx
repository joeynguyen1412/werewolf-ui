import Link from "next/link"

import { Button } from "@/registry/werewolf/ui/button"
import { getDictionary } from "@/lib/dictionaries"
import { localePath, type Lang } from "@/lib/i18n"
import { AccentPicker } from "./accent-picker"
import { LanguageSwitch } from "./language-switch"
import { MobileMenu } from "./mobile-menu"
import { SiteNav } from "./site-nav"
import { ThemeSwitch } from "./theme-switch"

/** Wordmark, the sections, then the site controls: accent, mode, language and Get started. */
export function SiteHeader({ lang }: { lang: Lang }) {
  const dict = getDictionary(lang)
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background-page">
      <div className="flex min-h-14 flex-wrap items-center gap-x-md gap-y-sm px-md py-sm md:px-xl">
        <MobileMenu lang={lang} dict={dict} />
        <Link
          href={localePath(lang, "/")}
          className="rounded-element font-mono text-md text-text-primary outline-hidden focus-visible:focus-ring"
        >
          {dict.site.name}
        </Link>
        <SiteNav lang={lang} dict={dict.header} label={dict.site.mainNavigation} className="hidden lg:block" />
        <div className="ms-auto flex flex-wrap items-center gap-md">
          <AccentPicker dict={dict.accent} />
          <ThemeSwitch dict={dict.header} />
          <LanguageSwitch lang={lang} dict={dict.header} />
          <Button asChild size="sm">
            <Link href={localePath(lang, "/docs/installation")}>{dict.header.getStarted}</Link>
          </Button>
        </div>
      </div>
    </header>
  )
}
