import Link from "next/link"

import { Button } from "@/registry/werewolf/ui/button"
import { getDictionary } from "@/lib/dictionaries"
import { localePath, type Lang } from "@/lib/i18n"
import { AccentPicker } from "./accent-picker"
import { LanguageSwitch } from "./language-switch"
import { LogoMark } from "./logo-mark"
import { MobileMenu } from "./mobile-menu"
import { SiteNav } from "./site-nav"
import { ThemeSwitch } from "./theme-switch"
import { SiteHeaderFrame } from "./site-header-frame"

/** Appearance controls stay beside language and the install CTA in the navigation row. */
export function SiteHeader({ lang }: { lang: Lang }) {
  const dict = getDictionary(lang)
  return (
    <SiteHeaderFrame>
      <div className="flex min-h-14 flex-wrap items-center gap-x-md gap-y-sm px-md py-sm md:px-xl">
        <MobileMenu lang={lang} dict={dict} />
        <Link
          href={localePath(lang, "/")}
          className="flex items-center gap-sm rounded-element font-mono text-md text-text-primary outline-hidden focus-visible:focus-ring"
        >
          <LogoMark />
          {dict.site.name}
        </Link>
        <SiteNav lang={lang} dict={dict.header} label={dict.site.mainNavigation} className="hidden xl:block" />
        <div className="ms-auto flex flex-wrap items-center gap-md">
          <AccentPicker dict={dict.accent} />
          <ThemeSwitch dict={dict.header} />
          <LanguageSwitch lang={lang} dict={dict.header} />
          <Button asChild size="sm" variant="glossy" className="hidden sm:inline-flex">
            <Link href={localePath(lang, "/docs/installation")}>{dict.header.getStarted}</Link>
          </Button>
        </div>
      </div>
    </SiteHeaderFrame>
  )
}
