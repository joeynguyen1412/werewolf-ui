import type * as React from "react"
import Link from "next/link"

import { Button } from "@/registry/werewolf/ui/button"
import { getDictionary } from "@/lib/dictionaries"
import { localePath, type Lang } from "@/lib/i18n"
import { AccountSlot } from "./account-slot"
import { GithubLink } from "./github-link"
import { HeaderSearch } from "./header-search"
import { LogoMark } from "./logo-mark"
import { MobileMenu } from "./mobile-menu"
import { PresaleBar } from "./presale-bar"
import type { SearchPaletteGroup } from "./search-palette"
import { SiteHeaderFrame } from "./site-header-frame"
import { SiteNav } from "./site-nav"

export type SiteHeaderProps = {
  lang: Lang
  searchGroups: SearchPaletteGroup[]
  proAccounts?: boolean
  stars?: number | null
  account?: React.ReactNode
  cta?: React.ReactNode
}

export function SiteHeader({ lang, searchGroups, proAccounts = false, stars = null, account, cta }: SiteHeaderProps) {
  const dict = getDictionary(lang)
  return (
    <>
      <PresaleBar lang={lang} dict={dict.presale} />
      <SiteHeaderFrame>
        <div className="flex min-h-14 items-center gap-md px-md py-sm md:px-xl">
          <MobileMenu lang={lang} dict={dict} />
          <Link
            href={localePath(lang, "/")}
            className="flex items-center gap-sm rounded-element font-mono text-sm text-text-primary outline-hidden focus-visible:focus-ring"
          >
            <LogoMark />
            {dict.site.name}
          </Link>
          <SiteNav lang={lang} dict={dict.header} label={dict.site.mainNavigation} className="hidden md:block" />
          <div className="ms-auto flex items-center gap-sm">
            <HeaderSearch groups={searchGroups} labels={dict.search} />
            <GithubLink lang={lang} stars={stars} dict={dict.header} />
            {account ?? <AccountSlot lang={lang} enabled={proAccounts} dict={dict.account} />}
            {cta ?? (
              <Button asChild size="md" variant="glossy" className="hidden sm:inline-flex">
                <Link href={localePath(lang, "/docs/installation")}>{dict.header.getStarted}</Link>
              </Button>
            )}
          </div>
        </div>
      </SiteHeaderFrame>
    </>
  )
}
