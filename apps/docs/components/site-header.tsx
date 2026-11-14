import type * as React from "react"
import Link from "next/link"

import { Button } from "@/registry/werewolf/ui/button"
import { getDictionary } from "@/lib/dictionaries"
import { localePath, type Lang } from "@/lib/i18n"
import { AccountSlot } from "./account-slot"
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
  account?: React.ReactNode
  cta?: React.ReactNode
}

export function SiteHeader({ lang, searchGroups, proAccounts = false, account, cta }: SiteHeaderProps) {
  const dict = getDictionary(lang)
  return (
    <SiteHeaderFrame>
      <PresaleBar lang={lang} dict={dict.presale} />
      <div
        data-slot="site-header-row"
        className="flex min-h-14 min-w-0 flex-wrap items-center gap-x-md gap-y-sm px-md py-sm md:grid md:grid-cols-[minmax(min-content,1fr)_auto_minmax(max-content,1fr)] md:flex-nowrap md:px-xl"
      >
        <MobileMenu lang={lang} dict={dict} />
        <Link
          href={localePath(lang, "/")}
          // 32px tall: the ::before reaches size-target-min on touch (44px), like Button.
          className="relative flex items-center gap-sm justify-self-start rounded-element font-mono text-sm text-text-primary outline-hidden focus-visible:focus-ring before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2"
        >
          <LogoMark className="size-8" />
          {dict.site.name}
        </Link>
        <SiteNav lang={lang} dict={dict.header} label={dict.site.mainNavigation} className="hidden md:block" />
        <div className="ms-auto flex min-w-0 flex-wrap items-center justify-end gap-sm md:flex-nowrap md:justify-self-end">
          <HeaderSearch groups={searchGroups} labels={dict.search} />
          {account === undefined ? <AccountSlot lang={lang} enabled={proAccounts} dict={dict.account} /> : account}
          {cta === undefined ? (
            <Button asChild size="md" variant="glossy" className="hidden sm:inline-flex">
              <Link href={localePath(lang, "/docs/installation")}>{dict.header.getStarted}</Link>
            </Button>
          ) : (
            cta
          )}
        </div>
      </div>
    </SiteHeaderFrame>
  )
}
