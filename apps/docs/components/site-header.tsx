import Link from "next/link"

import { Button } from "@/registry/werewolf/ui/button"
import { getDictionary } from "@/lib/dictionaries"
import { localePath, type Lang } from "@/lib/i18n"
import { AccentPicker } from "./accent-picker"
import { LanguageSwitch } from "./language-switch"
import { MobileMenu } from "./mobile-menu"
import { SiteNav } from "./site-nav"
import { ThemeSwitch } from "./theme-switch"
import { SiteHeaderFrame } from "./site-header-frame"

/** Navigation and labelled appearance controls share the page frame. */
export function SiteHeader({ lang }: { lang: Lang }) {
  const dict = getDictionary(lang)
  return (
    <SiteHeaderFrame>
      <div className="flex min-h-14 items-center gap-md px-md py-sm md:px-xl">
        <MobileMenu lang={lang} dict={dict} />
        <Link
          href={localePath(lang, "/")}
          className="rounded-element font-mono text-md text-text-primary outline-hidden focus-visible:focus-ring"
        >
          {dict.site.name}
        </Link>
        <SiteNav lang={lang} dict={dict.header} label={dict.site.mainNavigation} className="hidden xl:block" />
        <div className="ms-auto flex items-center gap-md">
          <LanguageSwitch lang={lang} dict={dict.header} />
          <Button asChild size="sm" variant="glossy" className="hidden sm:inline-flex">
            <Link href={localePath(lang, "/docs/installation")}>{dict.header.getStarted}</Link>
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-md border-t border-border px-md py-sm sm:flex sm:justify-end md:px-xl">
        <AccentPicker dict={dict.accent} />
        <ThemeSwitch dict={dict.header} />
      </div>
    </SiteHeaderFrame>
  )
}
